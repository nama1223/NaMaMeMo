import { useEffect, useMemo, useState } from 'react'

// メモ本文に含まれる X（旧Twitter）ポストURLの簡易プレビュー。
// 取得は FxTwitter の公開API（CORS可）を使い、失敗したURLはカードを出さない
// （元のリンク表示がそのまま残る）。
// ✕での非表示は「そのメモの中でだけ」端末に覚える（同じポストでも別のメモでは出る）。
// 設定の「外部リンク」から、隠した分を全部戻すこともできる。
// 既定はコンパクト表示（編集エリアを圧迫しないため）。カードのタップで展開する。
const DISMISS_KEY = 'namamemo_xpreview_dismissed'
const MAX_CARDS = 10
const cache = new Map() // url -> tweet | null（取得失敗）

export function extractXLinks(html) {
  if (!html) return []
  const out = []
  const seen = new Set()
  const re = /https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)/g
  let m
  while ((m = re.exec(html)) !== null) {
    const url = `https://x.com/${m[1]}/status/${m[2]}`
    if (seen.has(url)) continue
    seen.add(url)
    out.push({ url, user: m[1], id: m[2] })
    if (out.length >= MAX_CARDS) break
  }
  return out
}

function loadDismissed() {
  try { return new Set(JSON.parse(localStorage.getItem(DISMISS_KEY) || '[]')) } catch { return new Set() }
}

function formatDate(tw) {
  const ts = tw.created_timestamp ? tw.created_timestamp * 1000 : Date.parse(tw.created_at || '')
  if (!ts || Number.isNaN(ts)) return ''
  try {
    return new Date(ts).toLocaleString('ja-JP', { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  } catch { return '' }
}

function PreviewCard({ tw, url, expanded, onToggle, onDismiss }) {
  const photo = tw.media?.photos?.[0]?.url
  const date = formatDate(tw)
  const oneLine = (tw.text || '').replace(/\s*\n+\s*/g, ' ')
  return (
    <div style={styles.card}>
      <div style={styles.head} onClick={onToggle} title={expanded ? '小さく表示' : '大きく表示'}>
        {tw.author?.avatar_url ? <img src={tw.author.avatar_url} alt="" style={expanded ? styles.avatar : styles.avatarSm} loading="lazy" /> : null}
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={styles.nameLine}>
            <span style={styles.name}>{tw.author?.name || ''}</span>
            <span style={styles.sub}> @{tw.author?.screen_name || ''}{date ? ` ・ ${date}` : ''}</span>
          </div>
          {!expanded && oneLine ? <div style={styles.textOneLine}>{oneLine}</div> : null}
        </div>
        <span style={styles.caret}>{expanded ? '▴' : '▾'}</span>
      </div>
      <div style={styles.actions}>
        <a href={url} target="_blank" rel="noopener noreferrer" style={styles.openBtn} title="元のポストを開く">↗</a>
        <button type="button" style={styles.closeBtn} onClick={onDismiss} title="このプレビューを隠す">✕</button>
      </div>
      {expanded ? (
        <div>
          {tw.text ? <div style={styles.text}>{tw.text}</div> : null}
          {photo ? <img src={photo} alt="" style={styles.photo} loading="lazy" /> : null}
        </div>
      ) : null}
    </div>
  )
}

export default function LinkPreviews({ html, enabled = true, memoId }) {
  const links = useMemo(() => extractXLinks(html), [html])
  const [dismissed, setDismissed] = useState(loadDismissed)
  const [tweets, setTweets] = useState({})
  const [expandedUrls, setExpandedUrls] = useState(() => new Set())

  // 設定画面の「隠したプレビューを全部戻す」で即時反映させる
  useEffect(() => {
    const onReset = () => setDismissed(new Set())
    window.addEventListener('namamemo-xpreview-reset', onReset)
    return () => window.removeEventListener('namamemo-xpreview-reset', onReset)
  }, [])

  const keyOf = (url) => `${memoId || 'global'}|${url}`
  const visible = enabled ? links.filter(l => !dismissed.has(keyOf(l.url))) : []

  useEffect(() => {
    let alive = true
    visible.forEach(({ url, user, id }) => {
      if (cache.has(url)) {
        const tw = cache.get(url)
        if (alive) setTweets(prev => (prev[url] === tw ? prev : { ...prev, [url]: tw }))
        return
      }
      fetch(`https://api.fxtwitter.com/${user}/status/${id}`)
        .then(r => (r.ok ? r.json() : null))
        .then(j => {
          const tw = j && j.code === 200 && j.tweet ? j.tweet : null
          cache.set(url, tw)
          if (alive) setTweets(prev => ({ ...prev, [url]: tw }))
        })
        .catch(() => { cache.set(url, null) })
    })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [links, enabled, dismissed])

  if (!enabled || visible.length === 0) return null
  const ready = visible.filter(({ url }) => tweets[url])
  if (ready.length === 0) return null

  const dismiss = (url) => {
    const next = new Set(dismissed)
    next.add(keyOf(url))
    setDismissed(next)
    try { localStorage.setItem(DISMISS_KEY, JSON.stringify([...next])) } catch { /* 保存できなくても隠す動作は続ける */ }
  }
  const toggle = (url) => {
    setExpandedUrls(prev => {
      const next = new Set(prev)
      if (next.has(url)) next.delete(url); else next.add(url)
      return next
    })
  }

  return (
    <div style={styles.wrap}>
      {ready.map(({ url }) => (
        <PreviewCard key={url} tw={tweets[url]} url={url}
          expanded={expandedUrls.has(url)}
          onToggle={() => toggle(url)}
          onDismiss={() => dismiss(url)} />
      ))}
    </div>
  )
}

const styles = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 12px 12px' },
  card: {
    position: 'relative', border: '1px solid rgba(128,128,128,0.4)', borderRadius: 10,
    padding: '7px 10px', background: 'rgba(128,128,128,0.06)',
  },
  head: { display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', paddingRight: 52 },
  avatar: { width: 36, height: 36, borderRadius: '50%', flexShrink: 0 },
  avatarSm: { width: 28, height: 28, borderRadius: '50%', flexShrink: 0 },
  nameLine: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  name: { fontWeight: 700, fontSize: 13 },
  sub: { fontSize: 11.5, opacity: 0.65 },
  caret: { fontSize: 10, opacity: 0.55, flexShrink: 0 },
  textOneLine: { fontSize: 12.5, lineHeight: 1.45, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: 0.9 },
  actions: { position: 'absolute', top: 5, right: 6, display: 'flex', gap: 4 },
  openBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: '50%',
    background: 'rgba(128,128,128,0.18)', color: 'inherit', fontSize: 12, textDecoration: 'none',
  },
  closeBtn: {
    width: 24, height: 24, borderRadius: '50%', border: 'none',
    background: 'rgba(128,128,128,0.18)', color: 'inherit', fontSize: 11, lineHeight: 1, cursor: 'pointer',
  },
  text: { fontSize: 13.5, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word', marginTop: 6 },
  photo: { display: 'block', maxWidth: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: 8, marginTop: 8 },
}
