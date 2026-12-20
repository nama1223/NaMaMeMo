-- =====================================================================
-- NaMaMeMo 公開ページ未読バッジ（v1.32）DBセットアップ
-- 実行場所: Supabase ダッシュボード > SQL Editor に全文を貼って Run
-- 何度実行しても壊れない（if not exists / or replace で冪等）ように書いてある
-- =====================================================================

-- ── 1. nodes に未読バッジ設定の列を追加 ───────────────────────────
-- unread_badge: 公開ページで、閲覧者が前回見た時から内容が変わった
--               ノードに未読バッジを表示するか（初期値は表示しない）
alter table public.nodes
  add column if not exists unread_badge boolean not null default false;

-- ── 2. 公開ページ向けに設定だけを返す RPC ─────────────────────────
-- ルートが公開中でない場合は false（バッジ非表示）を返す
create or replace function public.get_public_unread_info(p_root_id uuid)
returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  r public.nodes;
begin
  select * into r from public.nodes where id = p_root_id;
  if r.id is null or r.is_public is not true then
    return false;
  end if;
  return coalesce(r.unread_badge, false);
end;
$$;

grant execute on function public.get_public_unread_info(uuid) to anon, authenticated;
