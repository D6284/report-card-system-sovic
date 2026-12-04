-- Add the principal role without changing existing memberships or data.
alter type public.app_role add value if not exists 'principal';

-- Principals receive the same school-scoped administration permissions as school admins.
create or replace function public.is_school_admin(sid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.is_super_admin() or exists (
    select 1
    from public.school_memberships m
    join public.profiles p on p.id = m.user_id
    where m.user_id = auth.uid()
      and m.school_id = sid
      and m.role::text in ('school_admin', 'principal')
      and m.is_active
      and p.is_active
  )
$$;
