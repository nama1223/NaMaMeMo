// Google Driveへの全データバックアップ（Supabase側バックアップとは別置き場の二枚体制）
import { supabase } from '../supabaseClient'
import { getValidDriveToken } from './driveToken'
import { getOrCreateAppFolder } from './driveFolder'

const BACKUP_PREFIX = 'namamemo-backup-'

function backupFilename(now = new Date()) {
  const p = n => String(n).padStart(2, '0')
  return `${BACKUP_PREFIX}${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.nmmmf`
}

export async function saveBackupToDrive(settings, userId) {
  const token = await getValidDriveToken(settings)
  if (!token) throw new Error('Google Driveに接続できません。再ログインしてください')
  const [{ data: categories, error: catErr }, { data: nodes, error: nodeErr }] = await Promise.all([
    supabase.from('categories').select('id, name, position').eq('user_id', userId).order('position'),
    supabase.from('nodes').select('id, category_id, parent_id, title, content, position, is_expanded, title_style, is_public, comment_mode, admin_name').eq('user_id', userId),
  ])
  if (catErr) throw new Error(catErr.message)
  if (nodeErr) throw new Error(nodeErr.message)
  const payload = {
    format: 'nmmmf', version: 2, exportedAt: new Date().toISOString(),
    categories: categories || [], nodes: nodes || [],
  }
  const folderId = await getOrCreateAppFolder(token)
  const boundary = 'namamemo-backup-boundary'
  const metadata = { name: backupFilename(), parents: folderId ? [folderId] : undefined, mimeType: 'application/json' }
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(payload)}\r\n--${boundary}--`
  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  })
  if (!res.ok) throw new Error('Driveへの保存に失敗しました（' + res.status + '）')
  return { name: metadata.name, nodeCount: payload.nodes.length, categoryCount: payload.categories.length }
}

export async function listDriveBackups(settings) {
  const token = await getValidDriveToken(settings)
  if (!token) throw new Error('Google Driveに接続できません。再ログインしてください')
  const q = encodeURIComponent(`name contains '${BACKUP_PREFIX}' and trashed = false`)
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,createdTime,size)&orderBy=createdTime desc&pageSize=50`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Driveの一覧取得に失敗しました（' + res.status + '）')
  const data = await res.json()
  return data.files || []
}

export async function restoreBackupFromDrive(settings, userId, fileId) {
  const token = await getValidDriveToken(settings)
  if (!token) throw new Error('Google Driveに接続できません。再ログインしてください')
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Driveからの取得に失敗しました（' + res.status + '）')
  const data = await res.json()
  if (data.format !== 'nmmmf' || !Array.isArray(data.nodes)) throw new Error('バックアップファイルの形式が違います')

  // 既存データを全て置き換える
  const { error: delNodeErr } = await supabase.from('nodes').delete().eq('user_id', userId)
  if (delNodeErr) throw new Error(delNodeErr.message)
  const { error: delCatErr } = await supabase.from('categories').delete().eq('user_id', userId)
  if (delCatErr) throw new Error(delCatErr.message)

  const catMap = {}
  for (const cat of (data.categories || []).sort((a, b) => (a.position || 0) - (b.position || 0))) {
    const { data: inserted, error } = await supabase.from('categories')
      .insert({ user_id: userId, name: cat.name, position: cat.position || 0 }).select().single()
    if (error) throw new Error(error.message)
    catMap[cat.id] = inserted.id
  }
  // 親が先になるよう深さ順に挿入
  const idMap = {}
  const remaining = [...data.nodes]
  let guard = remaining.length + 5
  while (remaining.length > 0 && guard-- > 0) {
    const idx = remaining.findIndex(n => !n.parent_id || idMap[n.parent_id])
    if (idx === -1) break
    const n = remaining.splice(idx, 1)[0]
    const { data: inserted, error } = await supabase.from('nodes').insert({
      user_id: userId,
      category_id: catMap[n.category_id] || Object.values(catMap)[0] || null,
      parent_id: n.parent_id ? idMap[n.parent_id] : null,
      title: n.title || '無題', content: n.content || '',
      position: n.position || 0, is_expanded: n.is_expanded ?? false,
      title_style: n.title_style || null,
      is_public: false, // 公開設定は復元時に引き継がない（URLが変わるため）
    }).select().single()
    if (error) throw new Error(error.message)
    idMap[n.id] = inserted.id
  }
  return { nodeCount: Object.keys(idMap).length, categoryCount: Object.keys(catMap).length }
}

// ── 削除アカウントの隔離保管（管理者用） ──
const QUARANTINE_FOLDER = '削除アカウントデータ'
const QUARANTINE_PREFIX = 'namamemo-deleted-'
export const QUARANTINE_KEEP_DAYS = 90

async function getOrCreateQuarantineFolder(token) {
  const appFolderId = await getOrCreateAppFolder(token)
  const q = encodeURIComponent(`name = '${QUARANTINE_FOLDER}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false${appFolderId ? ` and '${appFolderId}' in parents` : ''}`)
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json().catch(() => ({}))
  if (data.files?.[0]?.id) return data.files[0].id
  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: QUARANTINE_FOLDER, mimeType: 'application/vnd.google-apps.folder', parents: appFolderId ? [appFolderId] : undefined }),
  })
  if (!createRes.ok) throw new Error('隔離保管フォルダを作成できませんでした')
  return (await createRes.json()).id
}

export async function saveQuarantineToDrive(settings, payload) {
  const token = await getValidDriveToken(settings)
  if (!token) throw new Error('Google Driveに接続できません')
  const folderId = await getOrCreateQuarantineFolder(token)
  const label = (payload.deletedUserEmail || payload.deletedUserId || 'user').replace(/[^\w.@-]/g, '_')
  const name = `${QUARANTINE_PREFIX}${label}-${Date.now()}.nmmmf`
  const boundary = 'namamemo-quarantine-boundary'
  const metadata = { name, parents: [folderId], mimeType: 'application/json' }
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(payload)}\r\n--${boundary}--`
  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  })
  if (!res.ok) throw new Error('隔離保管への保存に失敗しました（' + res.status + '）')
  return name
}

export async function listQuarantine(settings) {
  const token = await getValidDriveToken(settings)
  if (!token) throw new Error('Google Driveに接続できません')
  const folderId = await getOrCreateQuarantineFolder(token)
  const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`)
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,createdTime,size)&orderBy=createdTime desc&pageSize=100`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('隔離保管の一覧取得に失敗しました')
  const files = (await res.json()).files || []
  // 保持期間を過ぎたものは自動で消す
  const cutoff = Date.now() - QUARANTINE_KEEP_DAYS * 24 * 60 * 60 * 1000
  const kept = []
  for (const f of files) {
    if (new Date(f.createdTime).getTime() < cutoff) {
      await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {})
    } else kept.push(f)
  }
  return kept
}

// 隔離保管から管理者自身のアカウントへ復旧カテゴリとして取り込む
export async function restoreQuarantineToSelf(settings, userId, fileId) {
  const token = await getValidDriveToken(settings)
  if (!token) throw new Error('Google Driveに接続できません')
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('隔離保管からの取得に失敗しました')
  const data = await res.json()
  if (!Array.isArray(data.nodes)) throw new Error('ファイルの形式が違います')
  const { data: existing } = await supabase.from('categories').select('position').eq('user_id', userId)
  let nextPos = existing?.length ? Math.max(...existing.map(c => c.position || 0)) + 1 : 0
  const catMap = {}
  for (const cat of (data.categories || [])) {
    const { data: inserted, error } = await supabase.from('categories')
      .insert({ user_id: userId, name: `復旧：${cat.name}`, position: nextPos++ }).select().single()
    if (error) throw new Error(error.message)
    catMap[cat.id] = inserted.id
  }
  const idMap = {}
  const remaining = [...data.nodes]
  let guard = remaining.length + 5
  while (remaining.length > 0 && guard-- > 0) {
    const idx = remaining.findIndex(n => !n.parent_id || idMap[n.parent_id])
    if (idx === -1) break
    const n = remaining.splice(idx, 1)[0]
    const { data: inserted, error } = await supabase.from('nodes').insert({
      user_id: userId,
      category_id: catMap[n.category_id] || Object.values(catMap)[0] || null,
      parent_id: n.parent_id ? idMap[n.parent_id] : null,
      title: n.title || '無題', content: n.content || '',
      position: n.position || 0, is_expanded: n.is_expanded ?? false,
      title_style: n.title_style || null, is_public: false,
    }).select().single()
    if (error) throw new Error(error.message)
    idMap[n.id] = inserted.id
  }
  return { nodeCount: Object.keys(idMap).length, categoryCount: Object.keys(catMap).length }
}
