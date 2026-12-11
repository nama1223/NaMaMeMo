-- =====================================================================
-- NaMaMeMo 管理者によるユーザー削除前のデータ書き出し（隔離保管用）
-- 実行場所: Supabase ダッシュボード > SQL Editor に全文を貼って Run
-- 前提: approval_v1.sql 実行済み（is_admin_user があること）
-- 何度実行しても壊れない（or replace で冪等）
-- =====================================================================

create or replace function public.admin_export_user_data(p_user_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  result jsonb;
begin
  if not public.is_admin_user() then return null; end if;
  select jsonb_build_object(
    'format', 'nmmmf',
    'version', 2,
    'exportedAt', now(),
    'deletedUserId', p_user_id,
    'deletedUserEmail', (select email from auth.users where id = p_user_id),
    'categories', coalesce((select jsonb_agg(to_jsonb(c) order by c.position)
      from (select id, name, position from public.categories where user_id = p_user_id) c), '[]'::jsonb),
    'nodes', coalesce((select jsonb_agg(to_jsonb(n))
      from (select id, category_id, parent_id, title, content, position, is_expanded, title_style
            from public.nodes where user_id = p_user_id) n), '[]'::jsonb)
  ) into result;
  return result;
end $$;

revoke all on function public.admin_export_user_data(uuid) from public, anon;
grant execute on function public.admin_export_user_data(uuid) to authenticated;
