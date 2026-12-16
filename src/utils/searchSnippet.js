// 検索結果プレビュー（スニペット）用の純粋関数。
// 本文HTMLをプレーンテキスト化し、一致箇所の前後を切り取る。

const ENTITIES = {
  '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>',
  '&quot;': '"', '&#39;': "'", '&apos;': "'",
}

export function htmlToPlainText(html) {
  if (!html) return ''
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:nbsp|amp|lt|gt|quot|#39|apos);/g, m => ENTITIES[m] || m)
    .replace(/\s+/g, ' ')
    .trim()
}

// node: { title, content } / query: 検索語
// 戻り値: { before, match, after, source } または null（表示するものが無い）
// - 本文に一致: 一致箇所を中心に前後を切り取り、match に一致語が入る
// - タイトルだけ一致: 本文の冒頭をプレビューとして出す（match は空）
// - 本文が空でタイトルだけ一致: null（タイトル自体が結果行に出ている）
export function makeSearchSnippet(node, query, { beforeLen = 28, afterLen = 42 } = {}) {
  const q = (query || '').trim()
  if (!q || !node) return null
  const plain = htmlToPlainText(node.content || '')
  const idx = plain.toLowerCase().indexOf(q.toLowerCase())
  if (idx >= 0) {
    const start = Math.max(0, idx - beforeLen)
    const end = Math.min(plain.length, idx + q.length + afterLen)
    return {
      before: (start > 0 ? '…' : '') + plain.slice(start, idx),
      match: plain.slice(idx, idx + q.length),
      after: plain.slice(idx + q.length, end) + (end < plain.length ? '…' : ''),
      source: 'content',
    }
  }
  if (plain) {
    const headLen = beforeLen + afterLen
    return {
      before: plain.slice(0, headLen) + (plain.length > headLen ? '…' : ''),
      match: '',
      after: '',
      source: 'head',
    }
  }
  return null
}
