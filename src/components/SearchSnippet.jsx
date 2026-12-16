import { makeSearchSnippet } from '../utils/searchSnippet'

// 検索結果のプレビュー行。一致語をハイライトして前後の文を見せる。
export default function SearchSnippet({ node, query, style }) {
  const snip = makeSearchSnippet(node, query)
  if (!snip) return null
  return (
    <div
      data-search-snippet
      style={{
        fontSize: 11, lineHeight: 1.5, color: 'var(--text-muted, #8e8e93)',
        padding: '1px 10px 5px 26px', wordBreak: 'break-word',
        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        ...style,
      }}
    >
      {snip.before}
      {snip.match && (
        <mark style={{ background: '#fde68a', color: 'inherit', borderRadius: 2, padding: '0 1px' }}>
          {snip.match}
        </mark>
      )}
      {snip.after}
    </div>
  )
}
