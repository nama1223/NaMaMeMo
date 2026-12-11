-- =====================================================================
-- NaMaMeMo サンドボックス週1リセット（Phase 3）DBセットアップ
-- 実行場所: Supabase ダッシュボード > SQL Editor に全文を貼って Run
-- 何度実行しても壊れない（if not exists / 同名ジョブの置き換えで冪等）
-- 置き換えが必要なプレースホルダは無い。そのまま貼って実行できる。
--
-- やること:
--   1. 二重実行防止のロック行（sandbox_reset_state）を作る
--   2. pg_cron / pg_net を有効化する
--   3. Vault に project_url と service_role_key が入っていれば、
--      毎週月曜 深夜3時 JST（= 日曜 18:00 UTC）に sandbox-reset
--      Edge Function を呼ぶジョブを登録する
--
-- 3 について: 鍵をこのファイルに書かせないための仕掛け。
-- Vault の2件が無い場合はジョブ登録だけを飛ばし、代わりに
-- ダッシュボードの画面操作で同じジョブを作る（推奨。鍵の手入力不要）:
--   Integrations > Cron > Create job
--     Name: sandbox-reset-weekly
--     Schedule: 0 18 * * 0        （日曜18:00 UTC = 月曜03:00 JST）
--     種類: Supabase Edge Function
--     Function: sandbox-reset
--     Body: {"trigger":"cron"}
-- 画面で作った場合も、この SQL の 1 と 2 は必要なので先に実行すること。
-- 画面と SQL の両方でジョブを作らないこと（同名なら置き換わるが、
-- 別名で2つあると週に2回リセットが走る）。
-- =====================================================================

-- ── 1. ロック／実行記録 ──────────────────────────────────────────
create table if not exists public.sandbox_reset_state (
  id            int primary key check (id = 1),
  locked_until  timestamptz,
  last_reset_at timestamptz,
  last_result   jsonb
);

alter table public.sandbox_reset_state enable row level security;
-- ポリシーは作らない（Edge Function の service role 経由のみ）

insert into public.sandbox_reset_state (id) values (1)
on conflict (id) do nothing;

-- ── 2. 拡張の有効化 ──────────────────────────────────────────────
-- pg_cron は Supabase の Cron モジュール（Integrations > Cron）から
-- 有効化するのが公式手順。ここでも試みるが、権限で失敗する場合は
-- ダッシュボード側で有効化してからこの SQL を再実行すること。
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net;

-- ── 3. 週1ジョブ登録（Vault に鍵がある時だけ）───────────────────
do $$
declare
  has_url boolean;
  has_key boolean;
begin
  select exists (select 1 from vault.decrypted_secrets where name = 'project_url')
    into has_url;
  select exists (select 1 from vault.decrypted_secrets where name = 'service_role_key')
    into has_key;

  if has_url and has_key then
    perform cron.schedule(
      'sandbox-reset-weekly',
      '0 18 * * 0',  -- 日曜 18:00 UTC = 月曜 03:00 JST
      $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
               || '/functions/v1/sandbox-reset',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
        ),
        body := '{"trigger":"cron"}'::jsonb,
        timeout_milliseconds := 120000
      );
      $job$
    );
    raise notice 'sandbox-reset-weekly ジョブを登録しました（月曜03:00 JST）';
  else
    raise notice 'Vault に project_url / service_role_key が無いためジョブ登録は飛ばしました。Integrations > Cron の画面から sandbox-reset-weekly を作ってください（手順はこのファイル冒頭）';
  end if;
end $$;

-- ── 確認用（必要な時に1行ずつ実行）──────────────────────────────
-- 登録済みジョブ:        select jobname, schedule, active from cron.job;
-- 直近の実行結果:        select * from cron.job_run_details order by start_time desc limit 5;
-- 最後のリセット記録:    select last_reset_at, last_result from public.sandbox_reset_state;
-- ジョブを止める:        select cron.unschedule('sandbox-reset-weekly');
