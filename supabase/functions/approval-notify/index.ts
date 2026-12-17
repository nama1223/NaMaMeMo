// NaMaMeMo 承認申請通知（Discord + MuseKnock）
// Deploy: Supabase ダッシュボード > Edge Functions に approval-notify として
// このファイル全文を貼り付ける。Verify JWT は OFF にすること
// （Database Webhook からの呼び出しには JWT が無いため）。
// 代わりに x-approval-webhook-secret ヘッダーで認証する。
//
// 事前に Edge Functions の Secrets へ以下を設定すること:
//   APPROVAL_WEBHOOK_SECRET  … Database Webhook 側にも同じ値を入れる共有秘密
//   DISCORD_WEBHOOK_URL      … 通知先 Discord チャンネルの Webhook URL
//   MUSEKNOCK_HOOK_TOKEN     … MuseKnock Worker の HOOK_TOKEN と同じ値
//
// 呼び出し元: Database > Webhooks で user_approvals テーブルの
// INSERT イベントをこの関数へ送る設定にする。
// 通知本文にメールアドレス等の個人情報は載せない（ニックネームのみ）。

const MUSEKNOCK_URL = 'https://museknock.nama1223.workers.dev/v1/hooks/custom'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  const secret = Deno.env.get('APPROVAL_WEBHOOK_SECRET')
  if (!secret || req.headers.get('x-approval-webhook-secret') !== secret) {
    return json({ error: 'unauthorized' }, 401)
  }

  let payload: Record<string, unknown>
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'invalid json' }, 400)
  }

  // Database Webhook の形式: { type: 'INSERT', table, record: {...} }
  const record = (payload.record ?? {}) as Record<string, unknown>
  if (payload.type !== 'INSERT' || payload.table !== 'user_approvals' || record.status !== 'pending') {
    return json({ skipped: true })
  }

  const nickname = typeof record.nickname === 'string' && record.nickname.trim()
    ? record.nickname.trim()
    : '（ニックネーム未設定）'
  const message = `NaMaMeMoに承認申請が来たよ。ニックネーム: ${nickname}。管理画面で確認してね。`

  const results: Record<string, string> = {}

  const discordUrl = Deno.env.get('DISCORD_WEBHOOK_URL')
  if (discordUrl) {
    try {
      const res = await fetch(discordUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'NaMaMeMo-ApprovalNotify/1.0' },
        body: JSON.stringify({ content: message }),
      })
      results.discord = res.ok ? 'sent' : `http ${res.status}`
    } catch {
      results.discord = 'error'
    }
  } else {
    results.discord = 'not configured'
  }

  const hookToken = Deno.env.get('MUSEKNOCK_HOOK_TOKEN')
  if (hookToken) {
    try {
      const res = await fetch(MUSEKNOCK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'NaMaMeMo-ApprovalNotify/1.0',
          Authorization: `Bearer ${hookToken}`,
        },
        body: JSON.stringify({ message }),
      })
      results.museknock = res.ok ? 'sent' : `http ${res.status}`
    } catch {
      results.museknock = 'error'
    }
  } else {
    results.museknock = 'not configured'
  }

  return json({ ok: true, results })
})
