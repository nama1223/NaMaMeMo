import { useEffect, useMemo, useState } from 'react'

// メモ本文に含まれる X（旧Twitter）ポストURLの簡易プレビュー。
// 取得は FxTwitter の公開API（CORS可）を使い、失敗したURLはカードを出さない
// （元のリンク表示がそのまま残る）。カードの非表示は端末ごとに覚える。
const DISMISS_KEY = 'namamemo_xpreview_dismissed'
const MAX_CARDS = 6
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

function PreviewCard({ tw, url, onDismiss }) {
  const photo = tw.media?.photos?.[0]?.url
  const date = formatDate(tw)
  return (
    <div style={styles.card}>
      <button type="button" style={styles.close} onClick={onDismiss} title="このプレビューを隠す">✕</button>
      <a href={url} target="_blank" rel="noopener noreferrer" style={styles.link}>
        <div style={styles.head}>
          {tw.author?.avatar_url ? <img src={tw.author.avatar_url} alt="" style={styles.avatar} loading="lazy" /> : null}
          <div style={{ minWidth: 0 }}>
            <div style={styles.name}>{tw.author?.name || ''}</div>
            <div style={styles.sub}>@{tw.author?.screen_name || ''}{date ? ` ・ ${date}` : ''}</div>
          </div>
        </div>
        {tw.text ? <div style={styles.text}>{tw.text}</div> : null}
        {photo ? <img src={photo} alt="" style={styles.photo} loading="lazy" /> : null}
      </a>
    </div>
  )
}

export default function LinkPreviews({ html, enabled = true }) {
  const links = useMemo(() => extractXLinks(html), [html])
  const [dismissed, setDismissed] = useState(loadDismissed)
  const [tweets, setTweets] = useState({})

  const visible = enabled ? links.filter(l => !dismissed.has(l.url)) : []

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
    next.add(url)
    setDismissed(next)
    try { localStorage.setItem(DISMISS_KEY, JSON.stringify([...next])) } catch { /* 保存できなくても隠す動作は続ける */ }
  }

  return (
    <div style={styles.wrap}>
      {ready.map(({ url }) => (
        <PreviewCard key={url} tw={tweets[url]} url={url} onDismiss={() => dismiss(url)} />
      ))}
    </div>
  )
}

const styles = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px 14px' },
  card: {
    position: 'relative', border: '1px solid rgba(128,128,128,0.4)', borderRadius: 12,
    padding: '10px 12px', background: 'rgba(128,128,128,0.06)',
  },
  close: {
    position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: '50%',
    border: 'none', background: 'rgba(128,128,128,0.18)', color: 'inherit',
    fontSize: 11, lineHeight: 1, cursor: 'pointer', zIndex: 1,
  },
  link: { display: 'block', textDecoration: 'none', color: 'inherit' },
  head: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, paddingRight: 24 },
  avatar: { width: 36, height: 36, borderRadius: '50%', flexShrink: 0 },
  name: { fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  sub: { fontSize: 12, opacity: 0.65, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  text: { fontSize: 13.5, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word' },
  photo: { display: 'block', maxWidth: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: 8, marginTop: 8 },
}
