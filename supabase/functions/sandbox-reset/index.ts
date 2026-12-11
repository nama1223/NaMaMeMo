// NaMaMeMo サンドボックス初期化（Phase 3）
// Deploy: Supabase ダッシュボード > Edge Functions に sandbox-reset として
// このファイル全文を貼り付ける。Verify JWT は ON（既定）のままにすること。
//   - 週1の定期実行は service role の鍵で呼ばれる（role=service_role を確認）
//   - 管理者パネルの手動実行は管理者本人のログインで呼ばれる
//     （admin_emails テーブルに載っているメールかを確認。approval_v1.sql 参照）
//   - Verify JWT を OFF にすると、署名されていない role 申告を信用してしまうため厳禁
// 事前に supabase/sandbox_reset_v1.sql を SQL Editor で実行しておくこと
// （二重実行防止のロック行を作る。未実行だとこの関数はエラーを返す）。
//
// 処理: サンドボックス専用アカウントのコメント・バックアップ・ノード・
// カテゴリを全消しし、下のサンプル一式を再投入する。添付ファイルは
// 保存済み Drive トークン（drive_tokens）で専用アカウントの Drive を掃除する。
// 名前が sandbox-sample- で始まるファイルだけは将来のサンプル画像用に残す。
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

// ── 初期サンプル定義 ──────────────────────────────────────────────
// content は RichEditor（TipTap）が保存する HTML そのままの形式。
// 親子は key / parentKey で表し、position は同じ親の中の並び順で決まる。
// scripts/verify-sandbox-samples.mjs がこの範囲を読み取って機械検査する。
// __SAMPLE_DATA_START__
const SAMPLE_DATA = {
  categories: [
    { key: 'intro', name: 'はじめに' },
    { key: 'samples', name: '触って分かるサンプル' },
    { key: 'board', name: 'みんなの落書き帳（カオス歓迎）' },
    { key: 'practical', name: '実用サンプル（本登録したらこう使う）' },
  ],
  nodes: [
    // ── 1. はじめに ──
    {
      key: 'welcome', categoryKey: 'intro', parentKey: null,
      title: 'ようこそ、お試し部屋へ',
      content: `<h1>ようこそ、お試し部屋へ</h1><p>ここはログインなしで自由に編集できる共有の部屋です。NaMaMeMoというメモアプリの体験用に用意しました。</p><h2>この部屋のルール</h2><ul><li><p>誰かが書いたメモに、別の誰かが書き足すこともできます。遠慮はいりません。</p></li><li><p>ただし<strong>毎週月曜の深夜3時に初期状態へリセットされます</strong>。大事なものは置いていかないでください。お子さんとか恋人とか。</p></li><li><p><span style="color: #e53e3e"><strong>個人情報（本名・住所・連絡先など）は書かないでください。</strong></span>みんなに見えます。</p></li><li><p>荒らされてしまった時は、管理者がその場で初期状態に戻すこともあります。</p></li></ul><h2>見て回り方</h2><p>サンプルはカテゴリ4つに分かれています。<strong>カテゴリの切り替えは、ツリー上部の「カテゴリ」ドロップダウンから</strong>どうぞ（スマホでは耳ボタンの▶でツリーを開くと上部にあります）。</p><ol><li><p><strong>はじめに</strong>（今ここ）― この案内と、まず触ってみる3つ</p></li><li><p><strong>触って分かるサンプル</strong> ― 装飾・コード・表・動画埋め込みなど機能の見本12件</p></li><li><p><strong>みんなの落書き帳</strong> ― 自由帳・しりとりなど、書き足す場所</p></li><li><p><strong>実用サンプル</strong> ― 買い物リストなど、本登録後の使い方の例</p></li></ol><p>まずはドロップダウンで「触って分かるサンプル」へ切り替えてみてください。</p><p>気に入ったら、ログイン画面からGoogleアカウントで登録できます。登録は承認制で、管理者が確認してから使えるようになります。</p>`,
    },
    {
      key: 'try3', categoryKey: 'intro', parentKey: null,
      title: 'まず触ってみる3つ',
      content: `<p>まずはこの3つをどうぞ。壊しても月曜深夜3時に元へ戻ります。</p><ol><li><p><strong>メモを1つ作ってみる</strong> ― ツリーの上の「並列ノード」ボタンか、メモを選んだ状態で「子を追加」。タイトルと本文を書けば保存は自動です。</p></li><li><p><strong>このメモに1行書き足してみる</strong> ― 下の空行にどうぞ。保存ボタンはありません。書いたそばから保存されています。</p></li><li><p><strong>カテゴリをドラッグして並び替えてみる</strong> ― カテゴリ名の横のつまみを掴んで上下に動かします。メモ自体もドラッグで親子関係や順番を変えられます。</p></li></ol><p>終わったら、ツリー上部の「カテゴリ」ドロップダウンで「触って分かるサンプル」へ切り替えてみてください。サンプルはカテゴリ4つ分あります。</p><p>ここから下は自由帳です：</p><p></p><p></p>`,
    },

    // ── 2. 触って分かるサンプル ──
    {
      key: 'tree', categoryKey: 'samples', parentKey: null,
      title: 'ツリーの入れ子',
      content: `<p>メモは親子にできます。左のツリーで「親メモ」の下に「子メモ」「孫メモ」がぶら下がっているのが見えますか。</p><p>ツリーの▶を押すと開閉します。折りたたんで眺めるのも、開いて全部見るのも自由です。階層の深さに制限はありませんが、深すぎると自分でも迷子になります。</p><p>メモはドラッグで移動できます。別のメモの下へ落とせば子になり、同じ階層で上下に動かせば順番が変わります。</p><p>下のボタンは「子孫まとめ」。このメモの下にあるメモ全部を、1つの読み物としてまとめて開けます。</p><div data-children-summary-block="" data-label="📋 子孫まとめ（ツリーの入れ子）"></div>`,
    },
    {
      key: 'tree-parent', categoryKey: 'samples', parentKey: 'tree',
      title: '親メモ',
      content: `<p>親メモです。子メモを2つ持っています。</p>`,
    },
    {
      key: 'tree-child1', categoryKey: 'samples', parentKey: 'tree-parent',
      title: '子メモ',
      content: `<p>子メモです。さらに孫メモを持っています。</p>`,
    },
    {
      key: 'tree-grandchild', categoryKey: 'samples', parentKey: 'tree-child1',
      title: '孫メモ',
      content: `<p>孫メモです。ここまで深くしても大丈夫。</p><p>深すぎると自分でも迷子になりますが、それはそれで味です。</p>`,
    },
    {
      key: 'tree-child2', categoryKey: 'samples', parentKey: 'tree-parent',
      title: '子メモ2',
      content: `<p>子メモ2です。兄弟も作れます。</p>`,
    },
    {
      key: 'decoration', categoryKey: 'samples', parentKey: null,
      title: '文字の装飾',
      content: `<p>文字の装飾はツールバーから付けられます。見本を並べます。</p><p><strong>太字</strong>、<em>斜体</em>、<u>下線</u>、<s>取り消し線</s>、<code>コード風</code>。</p><p><span style="color: #e53e3e">赤い文字</span>、<span style="color: #2563eb">青い文字</span>、<span style="color: #38a169">緑の文字</span>、<mark data-color="#fff3a3" style="background-color: #fff3a3; color: inherit">蛍光ペン</mark>も使えます。</p><p><span style="font-size: 22px">大きく</span>したり<span style="font-size: 11px">小さく</span>したり。</p><h1>見出し1</h1><h2>見出し2</h2><h3>見出し3</h3><p>見出しを付けると、目次ブロック（別のサンプル参照）が自動で拾ってくれます。</p><blockquote><p>引用はこんな見た目になります。誰かの言葉を引く時や、注意書きにどうぞ。</p></blockquote><p style="text-align: center">真ん中寄せもできます。</p><p style="text-align: right">右寄せもできます。</p><hr><p>上の線は区切り線です。話題が変わる時に挟むと読みやすくなります。</p>`,
    },
    {
      key: 'lists', categoryKey: 'samples', parentKey: null,
      title: 'リストとチェックボックス',
      content: `<p>箇条書き：</p><ul><li><p>りんご</p></li><li><p>みかん</p></li><li><p>惑星（手頃なやつ）</p></li></ul><p>番号付き：</p><ol><li><p>起きる</p></li><li><p>メモを書く</p></li><li><p>寝る</p></li></ol><p>チェックボックス（押して切り替えられます）：</p><ul data-type="taskList"><li data-checked="true" data-type="taskItem"><label><input type="checkbox" checked="checked"><span></span></label><div><p>済んだこと</p></div></li><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>これからやること</p></div></li></ul>`,
    },
    {
      key: 'code', categoryKey: 'samples', parentKey: null,
      title: 'コードブロック',
      content: `<p>プログラムや設定の断片は、コードブロックに貼ると崩れません。</p><pre><code>function greet(name) {
  // あいさつを返すだけの関数
  return "こんにちは、" + name + "さん";
}

console.log(greet("お試し部屋"));</code></pre><p>等幅フォントで表示され、改行もそのまま残ります。</p>`,
    },
    {
      key: 'details', categoryKey: 'samples', parentKey: null,
      title: '折りたたみ',
      content: `<p>長い補足は折りたたんで隠せます。タイトル行を押すと開閉します。</p><details open=""><summary style="display: block !important; cursor: pointer; padding-right: 32px;">開いている折りたたみ（押すと閉じます）</summary><p>中身です。手順の詳細や、ネタバレ注意の文章を入れるのに向いています。</p></details><details><summary style="display: block !important; cursor: pointer; padding-right: 32px;">閉じている折りたたみ（押すと開きます）</summary><p>開けましたね。おめでとうございます。中身はこれだけです。</p></details>`,
    },
    {
      key: 'table', categoryKey: 'samples', parentKey: null,
      title: 'テーブル',
      content: `<p>表も作れます。セルを押して書き換えてみてください。</p><table style="min-width: 75px"><colgroup><col><col><col></colgroup><tbody><tr><th colspan="1" rowspan="1"><p>項目</p></th><th colspan="1" rowspan="1"><p>月曜</p></th><th colspan="1" rowspan="1"><p>火曜</p></th></tr><tr><td colspan="1" rowspan="1"><p>朝ごはん</p></td><td colspan="1" rowspan="1"><p>トースト</p></td><td colspan="1" rowspan="1"><p>おにぎり</p></td></tr><tr><td colspan="1" rowspan="1"><p>晩ごはん</p></td><td colspan="1" rowspan="1"><p>カレー</p></td><td colspan="1" rowspan="1"><p>未定（落書き帳で相談中）</p></td></tr></tbody></table>`,
    },
    {
      key: 'youtube', categoryKey: 'samples', parentKey: null,
      title: 'YouTube埋め込み',
      content: `<p>YouTubeの動画をメモの中に埋め込めます。下は短編アニメ「Big Buck Bunny」の例です。</p><div data-youtube-video=""><iframe width="640" height="360" allowfullscreen="true" src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=1"></iframe></div><p>動画のURLを貼るだけで、こんなふうに再生できる形になります。</p>`,
    },
    {
      key: 'toc', categoryKey: 'samples', parentKey: null,
      title: '目次',
      content: `<p>見出しのあるメモには、目次を置けます。見出しを書き換えると目次もその場で追随します。</p><div data-toc-block=""></div><h1>第一章 はじまり</h1><p>章の本文です。</p><h2>第一章の一節</h2><p>節の本文です。</p><h1>第二章 おわり</h1><p>最後の本文です。目次の項目を押すと、その見出しへ飛びます。</p>`,
    },
    {
      key: 'children-summary', categoryKey: 'samples', parentKey: null,
      title: '子孫まとめ',
      content: `<p>このメモの下には子メモと孫メモがあります。下のボタンを押すと、全部を1つの読み物としてまとめて開けます。</p><p>ツリーを行き来せずに通読したい時に便利です。</p><div data-children-summary-block="" data-label="📋 子孫まとめ（子孫まとめ）"></div>`,
    },
    {
      key: 'summary-child1', categoryKey: 'samples', parentKey: 'children-summary',
      title: 'まとめ対象の子メモ1',
      content: `<p>子メモ1の本文です。子孫まとめを開くと、ここも一緒に表示されます。</p>`,
    },
    {
      key: 'summary-grandchild', categoryKey: 'samples', parentKey: 'summary-child1',
      title: 'まとめ対象の孫メモ',
      content: `<p>孫メモの本文です。深い階層までまとめて読めます。</p>`,
    },
    {
      key: 'summary-child2', categoryKey: 'samples', parentKey: 'children-summary',
      title: 'まとめ対象の子メモ2',
      content: `<p>子メモ2の本文です。</p>`,
    },
    {
      key: 'links', categoryKey: 'samples', parentKey: null,
      title: 'リンク集の例',
      content: `<p>よく見るサイトを1つのメモにまとめる例です。リンクはツールバーのリンクボタンか、URLを貼るだけで作れます。</p><ul><li><p><a target="_blank" rel="noopener noreferrer nofollow" href="https://nama1223.com/">作者のアプリ置き場</a> ― このメモアプリの作者のサイト</p></li><li><p><a target="_blank" rel="noopener noreferrer nofollow" href="https://ja.wikipedia.org/">Wikipedia</a> ― 調べもの用</p></li><li><p><a target="_blank" rel="noopener noreferrer nofollow" href="https://www.youtube.com/">YouTube</a> ― 動画用（埋め込みは別のサンプル参照）</p></li></ul><h2>リンク集の作り方のコツ</h2><ul><li><p>カテゴリごとに子メモへ分ける（仕事用・趣味用・買い物用など）</p></li><li><p>リンクの横に「なぜ保存したか」を一言添える。後で見た時に思い出せます</p></li><li><p>X（旧Twitter）の投稿へのリンクを貼ると、本文の下に投稿のプレビューも出ます</p></li></ul><p>試しに好きなサイトのURLを下に貼ってみてください。</p><p></p>`,
    },
    {
      key: 'image', categoryKey: 'samples', parentKey: null,
      title: '画像添付の例',
      content: `<p>画像や音声、動画、PDFをメモに添付できます。ツールバーの添付ボタンから選ぶか、ファイルをドラッグ＆ドロップしてください。スマホでは写真を選ぶだけです。</p><ul><li><p>画像はサムネイル表示され、押すと拡大します。アニメーションWebPやGIFも動きます</p></li><li><p>音声・動画はその場で再生できます</p></li><li><p>添付ファイルは自分のGoogle Driveに保存されます（この体験部屋では専用スペースに保存されます）</p></li></ul><p>（ここには本来サンプル画像が入る予定です。チュートリアルのキャラクターを置く計画ですが、リセット時の掃除と絡むため、まずは文字だけの案内になっています）</p><p>この部屋の添付はみんなで合計100MBまでです。大きなファイルは控えめにどうぞ。試しに何か1枚貼ってみてください。</p>`,
    },
    {
      key: 'public', categoryKey: 'samples', parentKey: null,
      title: '公開ページの例',
      isPublic: true, commentMode: 'approval', adminName: 'お試し部屋の管理人',
      content: `<h1>公開ページの例</h1><p>このメモは「公開」設定になっています。公開用リンクを知っている人は、ログインしなくてもこのメモと、その下の子メモを読めます。</p><h2>公開の仕組み</h2><ul><li><p>公開できるのはメモ単位。公開したメモの子孫も一緒に公開されます</p></li><li><p>目次代わりの親メモに子メモをぶら下げる使い方ができます</p></li><li><p>公開を止めればリンクは即座に無効になります</p></li></ul><h2>コメント</h2><p>このメモはコメント承認制にしてあります。公開ページからコメントを送ると、管理者が承認するまで表示されません。コメントを完全に閉じることも、自由に書けるようにすることもできます。</p><p>自分の部屋でメモを公開すると、こんな見た目のページになります。ブログ代わりや、イベントのお知らせ置き場にどうぞ。</p>`,
    },
    {
      key: 'public-child', categoryKey: 'samples', parentKey: 'public',
      title: '公開ページの子メモ',
      content: `<p>公開中の親メモの下にある子メモです。公開ページの左のツリーから、こちらも読めます。</p>`,
    },

    // ── 3. みんなの落書き帳 ──
    {
      key: 'free', categoryKey: 'board', parentKey: null,
      title: '自由帳',
      content: `<p>何を書いてもいい場所。月曜深夜3時のリセットで消えるので、気楽にどうぞ。</p><p>落書き、独り言、今日の出来事、なんでも。誰かが読んで返事を書き足してくれるかもしれません。</p><hr><p>（ここから下にどうぞ）</p><p></p><p></p>`,
    },
    {
      key: 'shiritori', categoryKey: 'board', parentKey: null,
      title: 'しりとり',
      content: `<p>しりとりの続きを書き足してください。最後の言葉の末尾から始まる言葉を、矢印の後ろに足していく形です。</p><p>ルールはゆるめで。「ん」で終わったら負けですが、リセットで全部消えるので勝ち負けは来週へ持ち越し不可です。</p><hr><p>なまめも →</p>`,
    },
    {
      key: 'song', categoryKey: 'board', parentKey: null,
      title: 'おすすめの一曲',
      content: `<p>おすすめの一曲を、曲名とひとこと理由でどうぞ。YouTubeのURLを貼ると埋め込み再生もできます。</p><ul><li><p>（例）曲名 ― 理由はここに</p></li><li><p></p></li></ul>`,
    },
    {
      key: 'dinner', categoryKey: 'board', parentKey: null,
      title: '今日の晩ごはん',
      content: `<p>献立に困っている人のための置き場。今日の晩ごはんを書いていってください。</p><p>誰かの献立が、別の誰かの明日の献立になるかもしれません。</p><ul><li><p>（例）カレー</p></li><li><p></p></li></ul>`,
    },

    // ── 4. 実用サンプル ──
    {
      key: 'shopping', categoryKey: 'practical', parentKey: null,
      title: '買い物リスト',
      content: `<p>チェックボックスで買い物リストにする例です。買ったらチェック。スマホで開きながら店を回る想定です。</p><ul data-type="taskList"><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>牛乳</p></div></li><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>卵</p></div></li><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>おからパウダー</p></div></li><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>新築一戸建て</p></div></li><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>手頃な惑星(ワープゲートから15分以内)</p></div></li></ul><p>買い終わったらチェックを外して来週も使い回せます。惑星は在庫次第です。</p>`,
    },
    {
      key: 'travel', categoryKey: 'practical', parentKey: null,
      title: '旅行の計画メモ',
      content: `<h2>行き先</h2><p>（行き先と日程をここに。例：来月の連休に温泉地へ2泊）</p><h2>持ち物</h2><ul data-type="taskList"><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>充電器</p></div></li><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>着替え</p></div></li><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>おやつ（上限なし）</p></div></li><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>常備薬</p></div></li></ul><h2>調べたこと</h2><p>電車の時刻やお店の営業時間など、調べたことをここに貯めます。リンクを貼っておくと現地で開くだけで済みます。</p><h2>行程</h2><ol><li><p>1日目：移動と宿入り</p></li><li><p>2日目：観光</p></li><li><p>3日目：帰路</p></li></ol><p>子メモに日ごとの詳細を分けるのもおすすめです。</p>`,
    },
    {
      key: 'ai-dev', categoryKey: 'practical', parentKey: null,
      title: 'AIアプリ開発メモ',
      content: `<p>追加修正する項目とかプロンプト案とかを貯める例です。</p><h2>追加修正する項目</h2><ul data-type="taskList"><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>ボタンの位置を直す</p></div></li><li data-checked="true" data-type="taskItem"><label><input type="checkbox" checked="checked"><span></span></label><div><p>色を変えた（済）</p></div></li></ul><h2>プロンプト案</h2><pre><code>次の仕様で小さなWebアプリを作ってください。
- 画面は1つだけ
- ボタンを押すと結果が出る
- スマホでも押しやすい大きさに</code></pre><details><summary style="display: block !important; cursor: pointer; padding-right: 32px;">試して駄目だった案（折りたたみ）</summary><p>没案も消さずに畳んで残しておくと、後で「なぜやめたか」が分かります。</p></details>`,
    },
  ],
}
// __SAMPLE_DATA_END__

type SampleNode = {
  key: string
  categoryKey: string
  parentKey: string | null
  title: string
  content: string
  isPublic?: boolean
  commentMode?: string
  adminName?: string
}

const DRIVE_API = 'https://www.googleapis.com/drive/v3'
const FOLDER_MIME = 'application/vnd.google-apps.folder'
const KEEP_FILE_PREFIX = 'sandbox-sample-'
const MAX_DRIVE_DELETIONS = 1000

// JWT の中身（role 申告）を読む。署名の検証はゲートウェイの Verify JWT が行う前提。
function jwtRole(token: string): string | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
    return typeof decoded.role === 'string' ? decoded.role : null
  } catch {
    return null
  }
}

// 保存済み refresh token で Drive のアクセストークンを取り直す
// （refresh-drive-token 関数と同じ経路。失敗してもリセット自体は続ける）
async function getDriveAccessToken(admin: any, sandboxUserId: string): Promise<string | null> {
  const { data: tokenRow } = await admin
    .from('drive_tokens')
    .select('refresh_token')
    .eq('user_id', sandboxUserId)
    .single()
  if (!tokenRow?.refresh_token) return null
  const clientId = Deno.env.get('GOOGLE_CLIENT_ID')
  const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET')
  if (!clientId || !clientSecret) return null
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: tokenRow.refresh_token,
      grant_type: 'refresh_token',
    }),
  })
  const data = await res.json().catch(() => null)
  return data?.access_token ?? null
}

// 専用アカウントの Drive にある添付を掃除する（drive.file で見える分だけ）。
// サンプル用ファイル（sandbox-sample- で始まる名前）とフォルダは残す。
async function cleanupDrive(admin: any, sandboxUserId: string) {
  const result = { skipped: false, reason: '', listed: 0, deleted: 0, kept: 0, failed: 0, truncated: false }
  let token: string | null = null
  try {
    token = await getDriveAccessToken(admin, sandboxUserId)
  } catch (e) {
    console.warn('[sandbox-reset] Drive トークン取得に失敗:', e)
  }
  if (!token) {
    result.skipped = true
    result.reason = 'drive token unavailable'
    return result
  }
  const files: Array<{ id: string; name: string; mimeType: string }> = []
  let pageToken: string | null = null
  do {
    const params = new URLSearchParams({
      q: 'trashed = false',
      fields: 'nextPageToken,files(id,name,mimeType)',
      pageSize: '1000',
    })
    if (pageToken) params.set('pageToken', pageToken)
    const res = await fetch(`${DRIVE_API}/files?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) {
      result.skipped = true
      result.reason = `drive list failed (${res.status})`
      return result
    }
    const data = await res.json()
    for (const f of data.files || []) {
      if (f.mimeType !== FOLDER_MIME) files.push(f)
    }
    pageToken = data.nextPageToken || null
  } while (pageToken)
  result.listed = files.length
  for (const f of files) {
    if ((f.name || '').startsWith(KEEP_FILE_PREFIX)) { result.kept++; continue }
    if (result.deleted + result.failed >= MAX_DRIVE_DELETIONS) { result.truncated = true; break }
    try {
      const res = await fetch(`${DRIVE_API}/files/${f.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok || res.status === 404) result.deleted++
      else result.failed++
    } catch {
      result.failed++
    }
  }
  return result
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  const startedAt = Date.now()
  let trigger = 'manual'
  try {
    const body = await req.json().catch(() => null)
    if (body?.trigger === 'cron') trigger = 'cron'
  } catch { /* body なしは手動扱い */ }

  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const sandboxEmail = Deno.env.get('SANDBOX_EMAIL') || 'toteino11@gmail.com'
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

  // ── 認証 ──
  // 定期実行: service role の鍵そのもの、または role=service_role の JWT
  // 手動実行: 管理者本人の JWT（admin_emails に載っていること）
  const authHeader = req.headers.get('Authorization') || ''
  const token = authHeader.replace(/^Bearer\s+/i, '')
  let authorizedBy = ''
  if (token && (token === serviceKey || jwtRole(token) === 'service_role')) {
    authorizedBy = 'service_role'
  } else if (token) {
    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authHeader } },
    })
    const { data: { user }, error } = await userClient.auth.getUser()
    if (!error && user?.email && user.email !== sandboxEmail) {
      const { data: adminRow } = await admin
        .from('admin_emails')
        .select('email')
        .eq('email', user.email)
        .single()
      if (adminRow) authorizedBy = `admin:${user.email}`
    }
  }
  if (!authorizedBy) {
    console.warn('[sandbox-reset] 認証失敗 trigger=', trigger)
    return json({ error: 'unauthorized' }, 401)
  }
  console.log('[sandbox-reset] 開始 trigger=', trigger, 'authorizedBy=', authorizedBy)

  // ── サンドボックス専用アカウントの特定 ──
  let sandboxUserId: string | null = null
  for (let page = 1; page <= 20 && !sandboxUserId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
    if (error) return json({ error: 'failed to list users', detail: String(error) }, 500)
    const found = (data?.users || []).find((u: any) => u.email === sandboxEmail)
    if (found) sandboxUserId = found.id
    if (!data?.users || data.users.length < 200) break
  }
  if (!sandboxUserId) return json({ error: 'sandbox user not found' }, 500)

  // ── 二重実行防止ロック（sandbox_reset_v1.sql で作る行を使う）──
  const lockUntil = new Date(Date.now() + 5 * 60 * 1000).toISOString()
  const { data: lockRows, error: lockError } = await admin
    .from('sandbox_reset_state')
    .update({ locked_until: lockUntil })
    .eq('id', 1)
    .or(`locked_until.is.null,locked_until.lt.${new Date().toISOString()}`)
    .select('id')
  if (lockError) {
    return json({
      error: 'lock table unavailable',
      detail: 'supabase/sandbox_reset_v1.sql を先に実行してください: ' + lockError.message,
    }, 500)
  }
  if (!lockRows || lockRows.length === 0) {
    return json({ error: 'reset already running' }, 409)
  }

  try {
    // ── 添付の掃除（失敗しても DB のリセットは続ける）──
    const drive = await cleanupDrive(admin, sandboxUserId)
    console.log('[sandbox-reset] Drive 掃除:', JSON.stringify(drive))

    // ── 全消し（コメント → バックアップ → ノード → カテゴリ）──
    const deletions: Array<[string, PromiseLike<{ error: unknown }>]> = [
      ['comments', admin.from('comments').delete().eq('owner_id', sandboxUserId)],
      ['node_backups', admin.from('node_backups').delete().eq('user_id', sandboxUserId)],
      ['nodes', admin.from('nodes').delete().eq('user_id', sandboxUserId)],
      ['categories', admin.from('categories').delete().eq('user_id', sandboxUserId)],
    ]
    for (const [name, query] of deletions) {
      const { error } = await query
      if (error) throw new Error(`failed to delete ${name}: ${JSON.stringify(error)}`)
    }

    // ── サンプル再投入 ──
    const categoryIds = new Map<string, string>()
    for (const [i, cat] of SAMPLE_DATA.categories.entries()) {
      const { data, error } = await admin
        .from('categories')
        .insert({ user_id: sandboxUserId, name: cat.name, position: i })
        .select('id')
        .single()
      if (error || !data) throw new Error(`failed to insert category ${cat.key}: ${JSON.stringify(error)}`)
      categoryIds.set(cat.key, data.id)
    }

    const nodeIds = new Map<string, string>()
    const siblingCounts = new Map<string, number>()
    for (const node of SAMPLE_DATA.nodes as SampleNode[]) {
      const parentId = node.parentKey ? nodeIds.get(node.parentKey) : null
      if (node.parentKey && !parentId) throw new Error(`parent not inserted yet: ${node.key}`)
      const siblingKey = `${node.categoryKey}:${node.parentKey ?? 'root'}`
      const position = siblingCounts.get(siblingKey) || 0
      siblingCounts.set(siblingKey, position + 1)
      const row: Record<string, unknown> = {
        user_id: sandboxUserId,
        category_id: categoryIds.get(node.categoryKey),
        parent_id: parentId,
        title: node.title,
        content: node.content,
        position,
        is_expanded: true,
        is_public: !!node.isPublic,
      }
      if (node.commentMode) row.comment_mode = node.commentMode
      if (node.adminName) row.admin_name = node.adminName
      const { data, error } = await admin.from('nodes').insert(row).select('id').single()
      if (error || !data) throw new Error(`failed to insert node ${node.key}: ${JSON.stringify(error)}`)
      nodeIds.set(node.key, data.id)
    }

    const result = {
      ok: true,
      trigger,
      authorizedBy,
      categories: SAMPLE_DATA.categories.length,
      nodes: SAMPLE_DATA.nodes.length,
      drive,
      durationMs: Date.now() - startedAt,
    }
    console.log('[sandbox-reset] 完了:', JSON.stringify(result))
    await admin.from('sandbox_reset_state')
      .update({ locked_until: null, last_reset_at: new Date().toISOString(), last_result: result })
      .eq('id', 1)
    return json(result)
  } catch (e) {
    console.error('[sandbox-reset] 失敗:', e)
    // ロックだけ外す。再実行すれば全消しからやり直せる（冪等）。
    await admin.from('sandbox_reset_state').update({ locked_until: null }).eq('id', 1)
    return json({ error: 'sandbox reset failed', detail: String(e) }, 500)
  }
})
