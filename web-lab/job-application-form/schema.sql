-- Run this in Supabase > SQL Editor (only needed if you want applications saved to a database).
create table if not exists public.job_applications (
  id               bigint generated always as identity primary key,
  reference        text not null unique,
  created_at       timestamptz not null default now(),
  first_name       text not null,
  last_name        text not null,
  email            text not null,
  phone            text not null,
  dob              date not null,
  city             text not null,
  gender           text,
  position         text not null,
  start_date       date not null,
  experience_years numeric(4,1) not null,
  expected_salary  numeric,
  employment_type  text not null,
  work_mode        text not null,
  education        text not null,
  institution      text not null,
  skills           text[] not null default '{}',
  resume_url       text not null,
  portfolio_url    text,
  cover_letter     text not null,
  source           text,
  status           text not null default 'new'
);

-- Lock the table down: only the server (service role key) can read or write it.
alter table public.job_applications enable row level security;
