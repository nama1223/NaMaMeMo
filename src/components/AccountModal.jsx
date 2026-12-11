import { useEffect, useState } from 'react'
import { MAX_DB_MB, MAX_STORAGE_MB } from '../hooks/useSettings'
import { supabase } from '../supabaseClient'
import PrivacyPolicyModal from './PrivacyPolicyModal'

export default function AccountModal({ user, settings, onUpdate, isSandbox, onClose }) {
  const [nickname, setNickname] = useState(user?.user_metadata?.nickname || settings.nickname || '')
  const [dbUsed, setDbUsed] = useState(null)
  const [storageUsed, setStorageUsed] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const { data } = await supabase.from('nodes').select('content, title').eq('user_id', user.id)
      if (cancelled) return
      setDbUsed((data || []).reduce((sum, n) => sum + (n.content?.length || 0) + (n.title?.length || 0), 0) / 1024 / 1024)
      try {
        const { data: files } = await supabase.storage.from('images').list(user.id)
        if (!cancelled && files) setStorageUsed(files.reduce((sum, f) => sum + (f.metadata?.size || 0), 0) / 1024 / 1024)
      } catch { if (!cancelled) setStorageUsed(null) }
    }
    load()
    return () => { cancelled = true }
  }, [user.id, isSandbox])

  const save = async () => {
    if (!nickname.trim() || saving) return
    setSaving(true)
    try {
      await supabase.auth.updateUser({ data: { nickname: nickname.trim() } })
      onUpdate({ ...settings, nickname: nickname.trim() })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally { setSaving(false) }
  }
  const bar = (label, used, max, color) => (
    <div style={{ marginBottom: 14 }}>
      <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>{label}</p>
      {used === null ? <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>計算中…</p> : <>
        <div style={{ height: 10, background: 'var(--border)', borderRadius: 5, overflow: 'hidden', marginBottom: 6 }}><div style={{ height: '100%', width: `${Math.min(100, used / max * 100)}%`, background: used / max > .8 ? '#e53e3e' : color, borderRadius: 5 }} /></div>
        <div style={{ display: 'flex', gap: 8, fontSize: 12, color: 'var(--text)' }}><span>{used.toFixed(2)} MB / {max} MB</span><span style={{ color: 'var(--text-muted)' }}>({(used / max * 100).toFixed(1)}%)</span></div>
      </>}
    </div>
  )
  return <div style={s.overlay} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div style={s.modal}>
      <header style={s.header}><h2 style={{ fontSize: 17, color: 'var(--text)' }}>アカウント</h2><button style={s.close} onClick={onClose}>✕</button></header>
      <div style={s.body}>
        <section style={s.section}><p style={s.label}>メールアドレス</p><div style={{ fontSize: 14, color: 'var(--text)', wordBreak: 'break-word' }}>{isSandbox ? '体験用アカウント' : user.email}</div></section>
        <section style={s.section}><p style={s.label}>ニックネーム</p>{isSandbox ? <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>体験用アカウントでは変更できません</p> : <><div style={{ display: 'flex', gap: 8 }}><input value={nickname} maxLength={20} placeholder="ニックネームを入力" onChange={e => { setNickname(e.target.value); setSaved(false) }} style={s.input}/><button onClick={save} disabled={saving || !nickname.trim()} style={s.save}>{saving ? '…' : saved ? '✅ 保存済' : '保存'}</button></div><p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>最大20文字</p></>}</section>
        <section style={s.section}><p style={s.label}>容量使用状況</p>{bar('データベース（テキスト）', dbUsed, MAX_DB_MB, 'var(--accent)')}{bar('ストレージ（画像）', storageUsed, MAX_STORAGE_MB, '#38a169')}</section>
        <section style={s.section}><button style={s.link} onClick={() => setShowPrivacy(true)}>プライバシーポリシー</button></section>
      </div>
      {showPrivacy && <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />}
    </div>
  </div>
}
const s = {
 overlay: { position: 'fixed', inset: 0, zIndex: 220, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 },
 modal: { background: 'var(--bg)', borderRadius: 16, width: 480, maxWidth: '96vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,.25)' },
 header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)' }, close: { background: 'none', border: 0, cursor: 'pointer', color: 'var(--text-muted)', fontSize: 16 },
 body: { overflowY: 'auto', padding: 20 }, section: { marginBottom: 24 }, label: { fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 10 }, input: { flex: 1, minWidth: 0, padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6, background: 'var(--bg)', color: 'var(--text)', fontSize: 14 }, save: { padding: '8px 14px', background: 'var(--accent)', color: 'white', border: 0, borderRadius: 6, cursor: 'pointer' }, link: { background: 'none', border: 0, padding: 0, color: 'var(--accent)', textDecoration: 'underline', cursor: 'pointer', fontSize: 13 },
}
