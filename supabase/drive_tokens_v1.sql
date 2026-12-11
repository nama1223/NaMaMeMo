-- =====================================================================
-- NaMaMeMo Drive リフレッシュトークンのサーバー保管
-- 実行場所: Supabase ダッシュボード > SQL Editor に全文を貼って Run
-- 何度実行しても壊れない（if not exists / or replace で冪等）
--
-- 背景: Google の provider_refresh_token は OAuth 直後のセッションにしか
-- 含まれず、従来はブラウザの settings に保存していた。サンドボックス
-- （体験）入室者は専用アカウントのトークンをブラウザに持っていないため、
-- 添付先が体験者側アカウントの Drive になってしまう問題があった。
-- ログイン時にサーバーへ保存し、refresh-drive-token 関数がここから読む。
-- 直接の読み書きは全面禁止。保存は下の RPC（自分の行のみ）、
-- 読み取りは Edge Function の service role のみ。
-- =====================================================================

create table if not exists public.drive_tokens (
  user_id       uuid primary key,
  refresh_token text not null,
  updated_at    timestamptz not null default now()
);

alter table public.drive_tokens enable row level security;
-- ポリシーは作らない（RPC / service role 経由のみ）

create or replace function public.save_my_drive_refresh_token(p_token text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_token is null or length(p_token) = 0 then
    return;
  end if;
  insert into public.drive_tokens (user_id, refresh_token, updated_at)
  values (auth.uid(), p_token, now())
  on conflict (user_id) do update
    set refresh_token = excluded.refresh_token,
        updated_at = now();
end $$;

revoke all on function public.save_my_drive_refresh_token(text) from public, anon;
grant execute on function public.save_my_drive_refresh_token(text) to authenticated;
