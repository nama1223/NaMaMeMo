export const VERSION = '1.29'

export const CHANGELOG = [
  {
    version: '1.29',
    date: '2026-12-11',
    items: [
      '添付画像のサムネイルがWebPになり、同じ容量で画質が上がりました',
      'ごみ箱ボタンのフリック左右でキャンセルできるようになりました',
      'オフラインでも起動できるよう、承認確認で画面が止まらなくなりました',
      '設定画面の一覧が広く表示されるようになりました',
    ],
  },
  {
    version: '1.28',
    date: '2026-12-11',
    items: [
      '検索がカテゴリをまたいで使えるようになりました。別カテゴリの結果にはカテゴリ名が表示されます',
      '新しいバージョンが届いたらお知らせバナーが出るようになりました',
      '公開ページでコメント欄が本文のすぐ下に表示されるようになりました',
      'ヘルプからマニュアルを開けるようになりました',
    ],
  },
  {
    version: '1.27',
    date: '2026-12-11',
    items: [
      'アカウント情報や使い方を、画面上部から確認できるようになりました',
      '公開ページでメモのタイトルや本文を検索できるようになりました',
      '設定画面を広くし、Google Driveの接続状態を分かりやすくしました',
    ],
  },
  {
    version: '1.26',
    date: '2026-12-11',
    items: [
      'テーブルのセル結合を「右のセルと結合」「下のセルと結合」のボタンでできるようになりました',
    ],
  },
  {
    version: '1.25',
    date: '2026-12-11',
    items: [
      'テーブル挿入で、行数と列数をマス目から選べるようになりました（最大8×8）',
    ],
  },
  {
    version: '1.24',
    date: '2026-12-11',
    items: [
      '体験用サンドボックスに、触って分かるサンプルメモと落書き帳を用意しました',
      'サンドボックスの内容は毎週月曜の深夜3時に最初の状態へ戻るようになりました。荒らされてしまった時は、管理者がその場で戻すこともできます',
    ],
  },
  {
    version: '1.23',
    date: '2026-12-11',
    items: [
      '耳ボタンがマウスでもドラッグでサイズ調整できるようになりました',
      'ツリーの設置方向を変えたときに画面をはみ出さないよう修正しました',
    ],
  },
  {
    version: '1.22',
    date: '2026-12-11',
    items: [
      'ツリーの耳ボタンに「回」を追加し、押すたびに設置方向が回るようになりました',
      '耳ボタンの「閉」「開」を方向の矢印に、「中」を「移」に変更しました',
    ],
  },
  {
    version: '1.21',
    date: '2026-12-11',
    items: [
      'アニメーション画像の拡大表示が開くたびに最初から再生されるよう、もう一度修正しました',
    ],
  },
  {
    version: '1.20',
    date: '2026-12-11',
    items: [
      'サンドボックスの添付が専用スペースに保存されるよう修正しました',
    ],
  },
  {
    version: '1.19',
    date: '2026-12-11',
    items: [
      'アニメーション画像を拡大表示するたびに最初から再生されるようにしました',
      '透過画像のサムネイルで背景が潰れないようにしました',
    ],
  },
  {
    version: '1.18',
    date: '2026-12-10',
    items: [
      'ログインなしで体験できるサンドボックスを追加しました',
    ],
  },
  {
    version: '1.17',
    date: '2026-12-10',
    items: [
      '利用登録が管理者承認制になりました',
    ],
  },
  {
    version: '1.16',
    date: '2026-12-03',
    items: [
      'X（旧Twitter）リンクのプレビューを ✕ で隠すと、二度と表示できなくなっていた問題を直しました。隠れるのはそのメモの中だけになり、別のメモでは同じポストでも表示されます。設定の「外部リンク」から、隠したプレビューをすべて表示に戻すこともできます',
    ],
  },
  {
    version: '1.15',
    date: '2026-12-03',
    items: [
      'X（旧Twitter）リンクのプレビューが大きいため、メモの編集エリアを圧迫してしまう問題を直しました。プレビューは最初は小さな表示になり、タップすると大きく広がります',
    ],
  },
  {
    version: '1.14',
    date: '2026-12-03',
    items: [
      'メモに X（旧Twitter）のポストへのリンクを書くと、本文の下に投稿内容の簡易プレビュー（投稿者・本文・画像）が表示されるようにしました。表示は設定の「外部リンク」でオフにでき、各プレビューの ✕ でも個別に隠せます',
    ],
  },
  {
    version: '1.13',
    date: '2026-11-22',
    items: [
      '公開ページのツリーは、最初から全部開いた状態で表示するようにしました。折りたたまれている事に気づかず、中のメモを見落とすことがないようにするためです（自分で閉じた状態は今まで通り覚えます）',
    ],
  },
  {
    version: '1.12',
    date: '2026-11-22',
    items: [
      '公開ツリーの中のメモは、本文エリアの一番下にコメントの件数が付いたボタンを置きました。子メモのコメントもそこから開けますし、既読にした後でもコメントへ辿り着けます',
      '「他の端末で更新があります」のお知らせが、自分の変更でも出てしまうことがあったのを直しました',
    ],
  },
  {
    version: '1.11',
    date: '2026-11-22',
    items: [
      '公開ページにコメント機能を追加しました（公開中のメモの公開メニューから「オフ／承認制／即時公開」を選べます。初期設定はオフで、オフの間は閲覧者にコメント欄自体が表示されません）',
      'コメントへの返信は管理者名で表示されます（公開メニューで名前を設定できます）。新着コメントがあると、メモ一覧とカテゴリに数字のバッジが出ます',
      'コメントを投稿した人は、投稿した時と同じブラウザから自分のコメントを直せます（直すと「編集済み」と時刻が付きます）',
    ],
  },
  {
    version: '1.10',
    date: '2026-11-21',
    items: [
      '公開ページ：本文エリアの高さの決め方を変え、埋め込み表示などでできていた下のほうの謎の余白をなくしました',
      '公開ページ：階層の開閉ボタンをさらに押しやすくしました（開いているときは青く色が付き、左側の余白部分を押しても反応します）',
    ],
  },
  {
    version: '1.09',
    date: '2026-11-21',
    items: [
      '公開ページ：本文エリアの高さの計算を直し、画面の下のほうにできていた謎の余白をなくしました（スマホで開いたときに最後のほうの文章が隠れにくくなります）',
      '公開ページ：階層の開閉ボタンを大きくして、押しやすくしました',
      '公開ページ：メニューの幅を変える場所に、ドラッグできる目印（小さなツマミ）を付けました',
    ],
  },
  {
    version: '1.08',
    date: '2026-11-21',
    items: [
      '公開ページのメニューを改善しました：階層をたたんだり開いたりできるようにしました（開閉の状態は端末に保存されます）。階層が深くてもタイトルが切れにくくなっています',
      '公開ページのメニューの幅を、右端をドラッグして変えられるようにしました（幅は端末に保存されます）',
    ],
  },
  {
    version: '1.07',
    date: '2026-11-20',
    items: [
      'Google Drive連携：添付ファイルの保存先フォルダを、NamaStudio フォルダの中に作るようにしました（すでにあるフォルダはそのまま使います。保存先が変わっても、今までの添付ファイルはそのまま開けます）',
    ],
  },
  {
    version: '1.06',
    date: '2026-11-18',
    items: [
      '管理者パネル：メモから消えたのに Google Drive に残ってしまった添付ファイルを探して片付ける機能を追加しました',
      'メモを完全に削除したときや、ごみ箱を空にしたときに、そのメモだけの添付ファイルは Google Drive からも一緒に片付けるようにしました',
    ],
  },
  {
    version: '1.05',
    date: '2026-11-18',
    items: [
      'エディタ：画像やファイルの長押し・右クリックで出るメニューが、画面の下や右にはみ出して下の項目が見えないことがある問題を修正しました（入力候補のリストも、画面内に収まるよう表示位置を改善）',
    ],
  },
  {
    version: '1.04',
    date: '2026-11-18',
    items: [
      'ログイン：ニックネームの入力欄をログイン画面からなくし、初めてログインしたときだけ、使い始める前に設定する形に変更しました（登録済みの方は今までどおりそのまま使えます）',
    ],
  },
  {
    version: '1.03',
    date: '2026-11-10',
    items: [
      '起動：電波の弱い場所で通信が宙吊りになるとメモが表示されなかった問題を修正（認証・カテゴリ・メモ取得にタイムアウトを追加し、端末内キャッシュで表示を続行するよう改善）',
    ],
  },
  {
    version: '1.02',
    date: '2026-05-14',
    items: [
      'Google Drive連携：Supabase Edge Functionによりトークンを完全自動更新。24時間放置後でも再ログイン不要',
      'Google Drive連携：ログイン時にリフレッシュトークンを保存し、Edge Functionのフォールバックとして活用',
      'Google Drive連携：全Drive操作（画像・音声・動画・PDF・インポート移設）に再接続チェックを統合',
      '管理者パネル：Drive連携診断ツールを追加（全チェック項目を現在のメモに書き出す）',
      'ログイン：リフレッシュトークン取得済みの場合は通常ログイン画面に戻す（毎回の同意画面を廃止）',
    ],
  },
  {
    version: '1.01',
    date: '2026-05-09',
    items: [
      '管理者パネル：全ユーザーのデータを表示できるよう修正（RLS バイパス用 RPC 追加）',
      '管理者パネル：ユーザー数カウントを修正（ログイン画面と一致するように）',
      '設定モーダル：「編集機能」項目の先頭についていた ≡ マークを削除',
      'PWA：サービスワーカー更新時の無限リロードループを修正',
      'Supabase 認証：onAuthStateChange コールバック内での非同期処理によるデッドロック（5000ms ロック）を修正',
      'エディタ：Tiptap v3 で Link 拡張が重複登録される警告を修正',
    ],
  },
  {
    version: '0.98',
    date: '2026-04-25',
    items: [
      '動画添付対応：サムネイル自動抽出・Google Drive保存・プログレスバー付きアップロード',
      'フォント選択機能：ツールバーにFontポップオーバーを追加（7書体対応）',
      '文字色・ハイライト・文字揃えをポップオーバー式に圧縮、色の選択肢を3倍に増加（淡色系追加）',
      '公開機能のUIを改善：🔒/🌐タップで操作メニューが展開する形式に変更',
      'ノード行間スライダーを設定に追加（プレビュー付き）',
      'ツールバーに🏠ショートカット・⏰リマインダーボタンを追加',
      '添付ファイル「別ノードに移動」モーダルをツリー順・階層インデント付き表示に改善、移動先の先頭に挿入',
      '動画のコンテキストメニューに「このノード内で移動」を追加',
      'リマインダー：通知本文にノードタイトルを表示、タップでそのノードを直接開く',
      'Google Drive連携を即時保存に変更（保存ボタン不要、事故防止）',
    ],
  },
  {
    version: '0.90-0.95',
    date: '2026-04-18',
    items: [
      '複数のバグが全然直らなかったのでGeminiさんに相談して大量の手動修正(ここも手動で書いている)',
      '機能追加：Google Drive連携、音声添付、検索、ノード装飾、ノードWeb共有',
    ],
  },
  {
    version: '0.89',
    date: '2026-04-10',
    items: [
      '選択維持: chain().focus()を呼ばずにコマンド実行→選択が消える根本原因を修正',
      '選択維持: sl()関数をfocusなしのsetTextSelection復元方式に変更',
      'フォントサイズ入力: 開く前に選択範囲をRefに保存、適用時に復元する方式に変更',
      'チェックボックス: font-size:inherit!important でem基準をliのフォントサイズに強制連動',
      'チェックボックス: セレクタを > で厳密にし、ネスト構造に確実に当たるよう修正',
      '折りたたみ: dom.open=!!attrs.open で初期値を確実に設定（closedの修正）',
      'スマホD&D: ref を毎レンダリング更新方式に変更（useEffect遅延を排除）',
      'スマホD&D: onTouchEnd/onPointerUp が常に最新のendDragを呼ぶことを保証',
      '容量削減: 元画像をStorage.remove()で削除（URL→pathの抽出ロジックを修正）',
      '画像移動メニュー「未対応」表示を削除し、移動メニューはファイルのみに明確化',
    ],
  },
  {
    version: '0.88',
    date: '2026-04-10',
    items: [
      '選択維持・フォントサイズ入力・折りたたみ・カーソルワープ修正（途中版）',
      '容量削減で元画像削除を追加（パス抽出に問題あり→0.89で修正）',
    ],
  },
  {
    version: '0.87',
    date: '2026-04-10',
    items: [
      'チェックボックスCSS・D&Dstale closure修正・折りたたみネイティブ方式',
    ],
  },
  {
    version: '0.84',
    date: '2026-04-10',
    items: [
      '100dvh統一・折りたたみ・画像容量削減・ごみ箱機能',
    ],
  },
  {
    version: '0.80',
    date: '2026-04-08',
    items: [
      'カテゴリ・リアルタイム同期・ファイルD&D追加',
    ],
  },
]

export default function ChangelogModal({ onClose }) {
  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <div style={styles.header}>
          <h2 style={styles.title}>📝 NaMaMeMo 更新履歴</h2>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div style={styles.body}>
          {CHANGELOG.map(release => (
            <div key={release.version} style={styles.release}>
              <div style={styles.releaseHeader}>
                <span style={styles.versionBadge}>v{release.version}</span>
                <span style={styles.releaseDate}>{release.date}</span>
              </div>
              <ul style={styles.itemList}>
                {release.items.map((item, i) => (
                  <li key={i} style={styles.item}>
                    <span style={styles.bullet}>•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const styles = {
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:300, display:'flex', alignItems:'center', justifyContent:'center' },
  modal: { background:'var(--bg)', borderRadius:16, width:440, maxWidth:'92vw', maxHeight:'80vh', display:'flex', flexDirection:'column', boxShadow:'0 20px 60px rgba(0,0,0,0.25)' },
  header: { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 20px 14px', borderBottom:'1px solid var(--border)' },
  title: { fontSize:16, fontWeight:700, color:'var(--text)' },
  closeBtn: { background:'none', border:'none', fontSize:16, cursor:'pointer', color:'var(--text-muted)', width:28, height:28, borderRadius:6 },
  body: { flex:1, overflowY:'auto', padding:'16px 20px' },
  release: { marginBottom:24 },
  releaseHeader: { display:'flex', alignItems:'center', gap:10, marginBottom:10 },
  versionBadge: { background:'var(--accent)', color:'white', fontSize:12, fontWeight:700, padding:'3px 10px', borderRadius:20 },
  releaseDate: { fontSize:12, color:'var(--text-muted)' },
  itemList: { listStyle:'none', padding:0, margin:0, display:'flex', flexDirection:'column', gap:5 },
  item: { display:'flex', gap:8, fontSize:13, color:'var(--text)', lineHeight:1.5 },
  bullet: { color:'var(--accent)', flexShrink:0, fontWeight:700 },
}
