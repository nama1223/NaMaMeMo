-- =====================================================================
-- NaMaMeMo 管理者承認制（v1）DBセットアップ
-- 実行場所: Supabase ダッシュボード > SQL Editor に全文を貼って Run
-- 何度実行しても壊れないように書いてある
-- =====================================================================

create table if not exists public.user_approvals (
  user_id uuid primary key,
  email text,
  nickname text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz default now(),
  decided_at timestamptz
);
alter table public.user_approvals enable row level security;

create table if not exists public.admin_emails (
  email text primary key
);
alter table public.admin_emails enable row level security;

-- ★ここに管理者のメールアドレスを書いてから実行
insert into public.admin_emails (email) values ('admin@example.com') on conflict do nothing;

create or replace function public.is_admin_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_emails where email = auth.jwt() ->> 'email')
$$;

create or replace function public.get_my_approval()
returns text language sql stable security definer set search_path = public as $$
  select status from public.user_approvals where user_id = auth.uid()
$$;

create or replace function public.request_approval(p_nickname text)
returns text language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
  if auth.uid() is null then return null; end if;
  insert into public.user_approvals (user_id, email, nickname, status)
  values (auth.uid(), auth.jwt() ->> 'email', nullif(trim(p_nickname), ''), 'pending')
  on conflict (user_id) do nothing;
  update public.user_approvals
    set nickname = nullif(trim(p_nickname), '')
    where user_id = auth.uid() and (nickname is null or trim(nickname) = '')
      and nullif(trim(p_nickname), '') is not null;
  select status into v_status from public.user_approvals where user_id = auth.uid();
  return v_status;
end $$;

create or replace function public.admin_list_approvals()
returns table(user_id uuid, email text, nickname text, status text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin_user() then return; end if;
  return query select a.user_id, a.email, a.nickname, a.status, a.created_at
    from public.user_approvals a where a.status = 'pending'
    order by a.created_at asc;
end $$;

create or replace function public.admin_decide_approval(p_user_id uuid, p_status text)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin_user() or p_status not in ('approved', 'rejected') then return null; end if;
  update public.user_approvals set status = p_status, decided_at = now()
    where user_id = p_user_id and status = 'pending';
  if not found then return null; end if;
  return p_status;
end $$;

create or replace function public.admin_pending_count()
returns int language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin_user() then return 0; end if;
  return (select count(*)::int from public.user_approvals where status = 'pending');
end $$;

-- 既存ユーザーは移行時点で承認済みにする
insert into public.user_approvals (user_id, email, nickname, status)
select id, email, raw_user_meta_data->>'nickname', 'approved' from auth.users
on conflict (user_id) do nothing;

-- 承認待ちは利用枠を消費しないため、承認済みの人数だけを数える
create or replace function public.get_user_count()
returns int language sql security definer set search_path = public as $$
  select count(*)::int from public.user_approvals where status = 'approved'
$$;

revoke all on function public.is_admin_user() from public, anon, authenticated;
revoke all on function public.get_my_approval() from public, anon;
revoke all on function public.request_approval(text) from public, anon;
revoke all on function public.admin_list_approvals() from public, anon;
revoke all on function public.admin_decide_approval(uuid, text) from public, anon;
revoke all on function public.admin_pending_count() from public, anon;
revoke all on function public.get_user_count() from public;
grant execute on function public.get_my_approval() to authenticated;
grant execute on function public.request_approval(text) to authenticated;
grant execute on function public.admin_list_approvals() to authenticated;
grant execute on function public.admin_decide_approval(uuid, text) to authenticated;
grant execute on function public.admin_pending_count() to authenticated;
grant execute on function public.get_user_count() to anon, authenticated;
