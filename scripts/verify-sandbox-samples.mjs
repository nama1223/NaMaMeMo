// サンドボックス初期サンプルの整合検査（DBには触らない）
// 使い方: node scripts/verify-sandbox-samples.mjs
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'supabase/functions/sandbox-reset/index.ts'), 'utf8')

// TypeScript として構文が通るか（@babel/parser があれば使う）
try {
  const parser = await import('@babel/parser')
  parser.parse(src, { sourceType: 'module', plugins: ['typescript'] })
  console.log('syntax: index.ts parse OK')
} catch (e) {
  if (e.code === 'ERR_MODULE_NOT_FOUND') console.log('syntax: @babel/parser なし、スキップ')
  else { console.error('syntax: NG', e.message); process.exit(1) }
}

const m = src.match(/\/\/ __SAMPLE_DATA_START__\nconst SAMPLE_DATA = ([\s\S]*?)\n\/\/ __SAMPLE_DATA_END__/)
if (!m) { console.error('SAMPLE_DATA が見つからない'); process.exit(1) }
const data = Function(`"use strict"; return (${m[1]})`)()

const errors = []
const check = (cond, msg) => { if (!cond) errors.push(msg) }

check(data.categories.length === 4, `カテゴリは4件のはず: ${data.categories.length}`)
const catKeys = new Set(data.categories.map(c => c.key))
check(catKeys.size === data.categories.length, 'カテゴリ key 重複')
data.categories.forEach(c => check(c.name && c.name.length <= 50, `カテゴリ名不正: ${c.key}`))

const nodeKeys = new Set()
const byKey = new Map()
for (const n of data.nodes) {
  check(!nodeKeys.has(n.key), `ノード key 重複: ${n.key}`)
  nodeKeys.add(n.key)
  byKey.set(n.key, n)
  check(catKeys.has(n.categoryKey), `${n.key}: カテゴリ不明 ${n.categoryKey}`)
  check(n.title && n.title.length <= 100, `${n.key}: タイトル不正`)
  check(typeof n.content === 'string' && n.content.length > 0, `${n.key}: content 空`)
  check(!n.content.includes('data-drive-id'), `${n.key}: Drive添付参照が混入（サンプル画像は未添付のはず）`)
  check(!n.content.includes('毎日深夜'), `${n.key}: 旧文面「毎日深夜」が残っている`)
}
// 親子: 親は先に定義され、同じカテゴリで、循環しない
const seen = new Set()
for (const n of data.nodes) {
  if (n.parentKey) {
    check(seen.has(n.parentKey), `${n.key}: 親 ${n.parentKey} が先に定義されていない`)
    check(byKey.get(n.parentKey)?.categoryKey === n.categoryKey, `${n.key}: 親とカテゴリが違う`)
  }
  seen.add(n.key)
  let cur = n, depth = 0
  while (cur.parentKey) { cur = byKey.get(cur.parentKey); if (++depth > 10) { errors.push(`${n.key}: 深すぎ/循環`); break } }
}
// position シミュレーション: 兄弟ごとに 0,1,2... が一意に付く
const siblingCounts = new Map()
for (const n of data.nodes) {
  const k = `${n.categoryKey}:${n.parentKey ?? 'root'}`
  siblingCounts.set(k, (siblingCounts.get(k) || 0) + 1)
}
const rootsPerCat = data.categories.map(c =>
  data.nodes.filter(n => n.categoryKey === c.key && !n.parentKey).length)
data.categories.forEach((c, i) => check(rootsPerCat[i] > 0, `${c.key}: ルートノードなし`))

const all = data.nodes.map(n => n.content).join('\n')
const features = {
  'コードブロック': '<pre><code>',
  '折りたたみ': '<details',
  '折りたたみ見出し': '<summary',
  'テーブル': '<table',
  'YouTube埋め込み': 'data-youtube-video',
  '子孫まとめ': 'data-children-summary-block',
  '目次': 'data-toc-block',
  'チェックボックス': 'data-type="taskList"',
  '蛍光ペン': '<mark data-color=',
  '文字色': 'style="color:',
  '文字サイズ': 'font-size:',
  'リンク': '<a target="_blank"',
  '見出し': '<h1>',
  '引用': '<blockquote>',
}
for (const [name, needle] of Object.entries(features)) {
  check(all.includes(needle), `機能サンプル不足: ${name}`)
}
check(all.includes('毎週月曜の深夜3時に初期状態へリセットされます'), '週1リセット告知なし')
check(all.includes('お子さんとか恋人とか'), 'ジョーク文面（お子さんとか恋人とか）なし')
check(all.includes('新築一戸建て'), '買い物リスト（新築一戸建て）なし')
check(all.includes('手頃な惑星(ワープゲートから15分以内)'), '買い物リスト（手頃な惑星）なし')
check(all.includes('なまめも'), 'しりとり開始語なし')

const publicNodes = data.nodes.filter(n => n.isPublic)
check(publicNodes.length === 1, `公開ノードは1件のはず: ${publicNodes.length}`)
check(publicNodes[0]?.commentMode === 'approval', '公開ノードのコメントは承認制のはず')

console.log(`categories: ${data.categories.length} (${data.categories.map(c => c.name).join(' / ')})`)
console.log(`nodes: ${data.nodes.length} (roots per category: ${rootsPerCat.join(', ')})`)
console.log(`sibling groups: ${siblingCounts.size}, max siblings: ${Math.max(...siblingCounts.values())}`)
console.log(`public nodes: ${publicNodes.length}, content total chars: ${all.length}`)
if (errors.length) {
  console.error(`NG ${errors.length}件:\n- ` + errors.join('\n- '))
  process.exit(1)
}
console.log('OK: 全検査通過')
