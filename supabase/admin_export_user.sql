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

-- 隔離保管データを、指定ユーザーのアカウントへ復元する（管理者自身へは取り込まない）
create or replace function public.admin_restore_user_data(p_user_id uuid, p_data jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  cat record;
  node record;
  new_cat_id uuid;
  cat_map jsonb := '{}'::jsonb;
  id_map jsonb := '{}'::jsonb;
  remaining int;
  inserted_nodes int := 0;
  next_pos int;
begin
  if not public.is_admin_user() then return null; end if;
  if p_user_id is null or p_user_id = auth.uid() then return null; end if;
  if not exists (select 1 from auth.users where id = p_user_id) then return null; end if;

  select coalesce(max(position), -1) + 1 into next_pos from public.categories where user_id = p_user_id;
  for cat in select * from jsonb_to_recordset(coalesce(p_data->'categories', '[]'::jsonb))
             as c(id uuid, name text, position int) order by position
  loop
    insert into public.categories (user_id, name, position)
    values (p_user_id, cat.name, next_pos) returning id into new_cat_id;
    next_pos := next_pos + 1;
    cat_map := cat_map || jsonb_build_object(cat.id::text, new_cat_id::text);
  end loop;

  -- 親が先になるよう、挿入できるものから順に入れる
  loop
    remaining := 0;
    for node in select * from jsonb_to_recordset(coalesce(p_data->'nodes', '[]'::jsonb))
                as n(id uuid, category_id uuid, parent_id uuid, title text, content text,
                     position int, is_expanded boolean, title_style jsonb)
    loop
      if id_map ? node.id::text then continue; end if;
      if node.parent_id is not null and not (id_map ? node.parent_id::text) then
        remaining := remaining + 1;
        continue;
      end if;
      insert into public.nodes (user_id, category_id, parent_id, title, content, position, is_expanded, title_style, is_public)
      values (
        p_user_id,
        nullif(cat_map->>(node.category_id::text), '')::uuid,
        nullif(id_map->>(node.parent_id::text), '')::uuid,
        coalesce(node.title, '無題'), coalesce(node.content, ''),
        coalesce(node.position, 0), coalesce(node.is_expanded, false),
        node.title_style, false
      ) returning id into new_cat_id;
      id_map := id_map || jsonb_build_object(node.id::text, new_cat_id::text);
      inserted_nodes := inserted_nodes + 1;
    end loop;
    exit when remaining = 0;
  end loop;

  return jsonb_build_object('nodeCount', inserted_nodes,
                            'categoryCount', (select count(*) from jsonb_object_keys(cat_map)));
end $$;

revoke all on function public.admin_restore_user_data(uuid, jsonb) from public, anon;
grant execute on function public.admin_restore_user_data(uuid, jsonb) to authenticated;
