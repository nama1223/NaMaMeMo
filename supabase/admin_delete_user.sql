-- =====================================================================
-- NaMaMeMo 管理者によるユーザー完全削除
-- 実行場所: Supabase ダッシュボード > SQL Editor に全文を貼って Run
-- 前提: approval_v1.sql 実行済み（is_admin_user / user_approvals があること）
-- 何度実行しても壊れない（or replace で冪等）
--
-- 背景: 従来の管理画面「削除」は nodes / categories / node_backups を
-- クライアントから消すだけで、アカウント本体（auth.users）と承認行が
-- 残っていたため、管理画面を開き直すとユーザーが復活していた。
-- この関数はデータ＋承認行＋アカウント本体まで消し、枠を空ける。
-- =====================================================================

create or replace function public.admin_delete_user(p_user_id uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  -- 管理者以外は不可。自分自身も消せない
  if not public.is_admin_user() then return false; end if;
  if p_user_id is null or p_user_id = auth.uid() then return false; end if;

  -- アプリデータ（comments は nodes 削除で cascade される）
  delete from public.node_backups  where user_id = p_user_id;
  delete from public.nodes         where user_id = p_user_id;
  delete from public.categories    where user_id = p_user_id;
  delete from public.user_approvals where user_id = p_user_id;

  -- アカウント本体（identities / sessions 等は cascade）
  delete from auth.users where id = p_user_id;

  return true;
end $$;

revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;
