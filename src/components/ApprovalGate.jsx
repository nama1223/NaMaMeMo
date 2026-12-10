import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function ApprovalGate({ status, onRetry }) {
  const [checking, setChecking] = useState(false)
  const signOut = async () => { await supabase.auth.signOut() }
  const retry = async () => {
    setChecking(true)
    await onRetry()
    setChecking(false)
  }
  const error = status === 'error'
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>NaMaMeMo</h1>
        <h2 style={styles.heading}>{status === 'rejected' ? '利用は承認されませんでした' : error ? '状態を確認できませんでした' : status === 'checking' ? '確認中です' : '承認待ちです'}</h2>
        {status === 'pending' && <p style={styles.description}>管理者の承認後に使えるようになります。</p>}
        {error && <p style={styles.description}>通信を確認して、もう一度お試しください。</p>}
        <div style={styles.buttons}>
          {(status === 'pending' || error) && <button style={styles.primary} onClick={retry} disabled={checking}>{checking ? '確認中…' : '再確認'}</button>}
          <button style={styles.secondary} onClick={signOut}>ログアウト</button>
        </div>
      </div>
    </div>
  )
}

const styles = {
  container: { display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100dvh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: 16 },
  card: { background: 'white', borderRadius: 16, padding: '36px 30px', textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', width: '100%', maxWidth: 380 },
  title: { color: '#1a1a2e', fontSize: 25, marginBottom: 24 },
  heading: { color: '#222', fontSize: 20, marginBottom: 12 },
  description: { color: '#555', fontSize: 14, lineHeight: 1.7, marginBottom: 20 },
  buttons: { display: 'flex', flexDirection: 'column', gap: 10 },
  primary: { padding: 12, background: '#667eea', color: 'white', border: 0, borderRadius: 8, fontSize: 15, cursor: 'pointer' },
  secondary: { padding: 10, background: 'transparent', color: '#666', border: '1px solid #ddd', borderRadius: 8, fontSize: 13, cursor: 'pointer' },
}
