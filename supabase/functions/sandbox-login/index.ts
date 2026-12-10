// Deploy: Supabase ダッシュボード > Edge Functions に sandbox-login として貼り付け、Verify JWT は OFF にする。
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const attemptsByIp = new Map<string, number[]>()
const WINDOW_MS = 60_000
const MAX_ATTEMPTS = 10

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'method not allowed' }), {
    status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

  const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim()
  const now = Date.now()
  const recent = (attemptsByIp.get(ip) || []).filter(time => now - time < WINDOW_MS)
  if (recent.length >= MAX_ATTEMPTS) return new Response(JSON.stringify({ error: 'too many requests' }), {
    status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
  // インスタンス内メモリによるベストエフォートの制限。再起動や複数インスタンス間では共有されない。
  recent.push(now)
  attemptsByIp.set(ip, recent)

  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const email = Deno.env.get('SANDBOX_EMAIL') || 'toteino11@gmail.com'
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: 'magiclink', email })
    if (linkError || !link?.properties?.hashed_token) throw new Error('link generation failed')

    // OTP検証は anon クライアントで行い、管理者権限をセッション生成に使わない。
    const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await anon.auth.verifyOtp({ type: 'magiclink', token_hash: link.properties.hashed_token })
    if (error || !data.session) throw new Error('verification failed')
    return new Response(JSON.stringify({ access_token: data.session.access_token, refresh_token: data.session.refresh_token }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('[sandbox-login] failed:', error)
    return new Response(JSON.stringify({ error: 'sandbox login failed' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
