-- Nrithya Dhama database schema
-- Run this whole file in Supabase > SQL Editor. It is safe to run again.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Enquiries (public website form)
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  phone text,
  programme text not null,
  message text,
  status text not null default 'New',
  created_at timestamptz not null default now()
);
alter table public.enquiries add column if not exists notes text;
alter table public.enquiries add column if not exists updated_at timestamptz;

-- ---------------------------------------------------------------------------
-- Students, classes, enrolments, attendance, announcements
-- ---------------------------------------------------------------------------
create table if not exists public.student_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  programme text not null,
  joined_on date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.student_classes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  programme text not null,
  instructor text,
  schedule text,
  location text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.student_class_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  class_id uuid not null references public.student_classes(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, class_id)
);

create table if not exists public.student_attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  class_id uuid not null references public.student_classes(id) on delete cascade,
  class_date date not null,
  status text not null check (status in ('Present', 'Absent', 'Late', 'Excused')),
  notes text,
  created_at timestamptz not null default now(),
  unique (student_id, class_id, class_date)
);

create table if not exists public.student_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.enquiries enable row level security;
alter table public.student_profiles enable row level security;
alter table public.student_classes enable row level security;
alter table public.student_class_enrollments enable row level security;
alter table public.student_attendance enable row level security;
alter table public.student_announcements enable row level security;

-- Remove policies from older versions of this file (including the MVP policy
-- that let ANY signed-in user, e.g. a student, manage enquiries).
do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('admin_users','enquiries','student_profiles','student_classes',
                        'student_class_enrollments','student_attendance','student_announcements')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- admin_users: admins can see the list; changes only via SQL / service role.
create policy "admins read admin list" on public.admin_users
  for select to authenticated using (public.is_admin());

-- enquiries: anyone may submit a new enquiry; only admins can read or manage them.
create policy "public submit enquiry" on public.enquiries
  for insert to anon, authenticated with check (status = 'New' and notes is null);
create policy "admins manage enquiries" on public.enquiries
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- student_profiles: a student reads their own; admins manage all.
create policy "student reads own profile" on public.student_profiles
  for select to authenticated using (id = auth.uid());
create policy "admins manage profiles" on public.student_profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- student_classes: enrolled students read their classes; admins manage all.
create policy "student reads enrolled classes" on public.student_classes
  for select to authenticated using (
    exists (select 1 from public.student_class_enrollments e
            where e.class_id = student_classes.id and e.student_id = auth.uid())
  );
create policy "admins manage classes" on public.student_classes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- enrolments
create policy "student reads own enrolments" on public.student_class_enrollments
  for select to authenticated using (student_id = auth.uid());
create policy "admins manage enrolments" on public.student_class_enrollments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- attendance
create policy "student reads own attendance" on public.student_attendance
  for select to authenticated using (student_id = auth.uid());
create policy "admins manage attendance" on public.student_attendance
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- announcements: signed-in students see published ones; admins manage all.
create policy "students read published announcements" on public.student_announcements
  for select to authenticated using (published);
create policy "admins manage announcements" on public.student_announcements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Make your first admin (run once, with the staff member's login email):
--
--   insert into public.admin_users (user_id)
--   select id from auth.users where email = 'staff@example.com'
--   on conflict do nothing;
-- ---------------------------------------------------------------------------
