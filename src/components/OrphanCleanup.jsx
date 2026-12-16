import { useState, useRef } from 'react'
import { useDialog } from './DialogProvider'
import { scanDriveOrphans, deleteDriveFile, getDriveTokenWithTimeout } from '../utils/driveOrphans'

// 添付ファイルの掃除。対象はログイン中の自分の Google Drive と自分のメモだけ。
// 添付は各ユーザーの Drive にあるため、他のユーザーの分は各自で掃除してもらう。
// 設定画面（全ユーザー）に置く。旧・管理者パネルからは移設した。

function fmtDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('ja-JP')
}

function fmtMB(bytes) {
  if (bytes == null) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function fileIcon(mimeType) {
  if (mimeType?.startsWith('image/')) return '🖼'
  if (mimeType?.startsWith('audio/')) return '🎵'
  if (mimeType?.startsWith('video/')) return '🎬'
  if (mimeType === 'application/pdf') return '📑'
  return '📄'
}

export default function OrphanCleanup({ currentUserId, settings }) {
  const { confirm, toast, banner } = useDialog()
  const [scanStatus, setScanStatus] = useState('idle') // idle | scanning | done | error
  const [orphans, setOrphans] = useState([])
  const [orphanTotalFiles, setOrphanTotalFiles] = useState(0)
  const [selectedOrphans, setSelectedOrphans] = useState(new Set())
  const [deletingOrphans, setDeletingOrphans] = useState(false)
  const scanTokenRef = useRef(null)

  const handleScanOrphans = async () => {
    setScanStatus('scanning')
    setOrphans([])
    setSelectedOrphans(new Set())
    try {
      const token = await getDriveTokenWithTimeout(settings, 20000)
      if (!token) {
        setScanStatus('error')
        banner('Google Driveと連携できていないため、探せませんでした。Drive連携の状態を確認してください。')
        return
      }
      scanTokenRef.current = token
      const result = await scanDriveOrphans(currentUserId, token)
      setOrphans(result.orphans)
      setOrphanTotalFiles(result.totalFiles)
      // バックアップの中にだけ残っているものは、最初は選択から外す
      setSelectedOrphans(new Set(result.orphans.filter(o => !o.inBackupOnly).map(o => o.id)))
      setScanStatus('done')
    } catch (e) {
      setScanStatus('error')
      banner('探している途中でエラーが発生しました: ' + e.message)
    }
  }

  const toggleOrphan = (id) => {
    setSelectedOrphans(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const selectedOrphanFiles = orphans.filter(o => selectedOrphans.has(o.id))
  const selectedOrphanBytes = selectedOrphanFiles.reduce((sum, o) => sum + (o.size || 0), 0)
  const backupOnlyCount = orphans.filter(o => o.inBackupOnly).length

  const handleDeleteOrphans = async () => {
    const targets = selectedOrphanFiles
    if (targets.length === 0 || deletingOrphans) return
    if (!await confirm(`選択した ${targets.length} 件のファイル（合計 ${fmtMB(selectedOrphanBytes)}）を、あなたの Google Drive から完全に削除します。\nこの操作は元に戻せません。よろしいですか？`)) return
    setDeletingOrphans(true)
    try {
      let token = scanTokenRef.current
      if (!token) token = await getDriveTokenWithTimeout(settings, 20000)
      if (!token) {
        banner('Google Driveと連携できていないため、削除できませんでした。')
        return
      }
      scanTokenRef.current = token
      const failed = []
      let okCount = 0
      for (const f of targets) {
        try {
          if (await deleteDriveFile(token, f.id)) okCount++
          else failed.push(f)
        } catch { failed.push(f) }
      }
      setOrphans(failed)
      setSelectedOrphans(new Set())
      if (failed.length === 0) toast(`${okCount} 件のファイルを削除しました`)
      else banner(`${okCount} 件を削除しましたが、${failed.length} 件は削除できませんでした`)
    } finally {
      setDeletingOrphans(false)
    }
  }

  return (
    <div data-orphan-cleanup>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>🧹 添付ファイルの掃除（自分の Google Drive）</span>
        <button
          style={styles.scanBtn}
          onClick={handleScanOrphans}
          disabled={scanStatus === 'scanning' || deletingOrphans}
        >
          {scanStatus === 'scanning' ? '探しています…' : '残っているファイルを探す'}
        </button>
      </div>
      <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.5 }}>
        メモから消えたのに、あなたの Google Drive に残っている添付ファイル（画像・音声・動画・PDF）を探します。対象は自分の Google Drive だけです。他のユーザーの添付は、その人の Drive にあるため、各自で掃除してください。探すだけでは何も変わりません。
      </p>
      {scanStatus === 'done' && (
        orphans.length === 0 ? (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            残っているファイルはありませんでした（Drive 内のファイル全 {orphanTotalFiles} 件を確認しました）。
          </p>
        ) : (
          <div style={{ marginTop: 8 }}>
            <p style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.5 }}>
              <strong>{orphans.length} 件</strong>のファイルが残っています（合計 {fmtMB(orphans.reduce((s, o) => s + (o.size || 0), 0))}）。Drive 内のファイル全 {orphanTotalFiles} 件を確認しました。
            </p>
            {backupOnlyCount > 0 && (
              <p style={{ fontSize: 11, color: '#b45309', marginTop: 4, lineHeight: 1.5 }}>
                うち {backupOnlyCount} 件はバックアップの中にだけ残っているファイルです。バックアップを復元したときに必要になるため、最初は選択から外しています。
              </p>
            )}
            <div style={styles.orphanList}>
              {orphans.map(o => (
                <label key={o.id} style={styles.orphanRow}>
                  <input
                    type="checkbox"
                    checked={selectedOrphans.has(o.id)}
                    onChange={() => toggleOrphan(o.id)}
                    disabled={deletingOrphans}
                    style={{ width: 15, height: 15, flexShrink: 0 }}
                  />
                  <span style={{ fontSize: 15, flexShrink: 0 }}>{fileIcon(o.mimeType)}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 12, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.name}</span>
                    <span style={{ display: 'block', fontSize: 10, color: 'var(--text-muted)' }}>
                      {o.size == null ? 'サイズ不明' : fmtMB(o.size)} / {fmtDate(o.createdTime)}
                      {o.inBackupOnly && <span style={{ color: '#b45309' }}> / バックアップ内にのみ残っています</span>}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <button
                style={styles.orphanSubBtn}
                onClick={() => setSelectedOrphans(new Set(orphans.filter(o => !o.inBackupOnly).map(o => o.id)))}
                disabled={deletingOrphans}
              >
                全て選択（バックアップ分は除く）
              </button>
              <button
                style={styles.orphanSubBtn}
                onClick={() => setSelectedOrphans(new Set())}
                disabled={deletingOrphans}
              >
                選択を解除
              </button>
              <button
                style={{ ...styles.deleteBtn, marginLeft: 'auto' }}
                onClick={handleDeleteOrphans}
                disabled={selectedOrphanFiles.length === 0 || deletingOrphans}
              >
                {deletingOrphans ? '削除中…' : `選択した ${selectedOrphanFiles.length} 件（${fmtMB(selectedOrphanBytes)}）を削除`}
              </button>
            </div>
          </div>
        )
      )}
    </div>
  )
}

const styles = {
  scanBtn: { padding: '4px 12px', background: 'var(--accent-bg)', border: '1px solid var(--accent)', borderRadius: 6, color: 'var(--accent)', fontSize: 12, cursor: 'pointer', fontWeight: 600, flexShrink: 0 },
  orphanList: { marginTop: 8, maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 },
  orphanRow: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' },
  orphanSubBtn: { padding: '4px 10px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 11, cursor: 'pointer', color: 'var(--text)' },
  deleteBtn: { padding: '5px 12px', background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 6, fontSize: 12, color: '#dc2626', fontWeight: 600, flexShrink: 0 },
}
