-- Enable extensions
create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- Users & teams
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  role text not null check (role in ('admin','manager','agent','read_only','automation')),
  status text not null default 'active',
  created_at timestamptz not null default now(),
  last_login_at timestamptz,
  provider_id text
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table if not exists team_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  role text not null default 'member'
);

-- Accounts and companies
create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references accounts(id),
  name text not null,
  domain text,
  territory text,
  created_at timestamptz not null default now()
);

create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  domain text,
  industry text,
  account_id uuid references accounts(id),
  created_at timestamptz not null default now()
);

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  title text,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete set null,
  contact_id uuid references contacts(id) on delete set null,
  owner_id uuid references users(id),
  queue text not null default 'unassigned',
  stage text not null default 'new',
  score int,
  source text,
  do_not_contact boolean not null default false,
  capacity_lock boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_touch_at timestamptz
);

create table if not exists opportunities (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references accounts(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  name text not null,
  stage text not null,
  amount numeric,
  probability numeric,
  close_date date,
  forecast_category text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists policies (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references accounts(id) on delete cascade,
  contact_id uuid references contacts(id) on delete set null,
  carrier text not null,
  product_line text not null,
  policy_number text not null,
  premium numeric,
  commission_pct numeric,
  effective_on date,
  expires_on date,
  status text not null
);

create table if not exists sequences (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  channel_mix jsonb not null default '{}'::jsonb,
  version int not null default 1
);

create table if not exists sequence_enrollments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  sequence_id uuid references sequences(id) on delete cascade,
  status text not null default 'active',
  ghl_campaign_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  author_user_id uuid references users(id),
  author_agent text,
  type text not null check (type in ('manual','auto')),
  visibility text not null check (visibility in ('internal','external')),
  body_md text not null,
  body_json jsonb,
  created_at timestamptz not null default now()
);

create table if not exists activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  actor text not null,
  kind text not null,
  payload_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists attachments (
  id uuid primary key default gen_random_uuid(),
  note_id uuid references notes(id) on delete cascade,
  url text not null,
  mime text,
  size int,
  created_at timestamptz not null default now()
);

create table if not exists lead_views (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  user_id uuid references users(id),
  viewed_at timestamptz not null default now(),
  session_id text,
  ip_hash text
);

create table if not exists lead_assignments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  from_user_id uuid references users(id),
  to_user_id uuid references users(id),
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id bigserial primary key,
  table_name text not null,
  row_id uuid not null,
  action text not null,
  user_id uuid,
  diff_old jsonb,
  diff_new jsonb,
  at timestamptz not null default now()
);

create table if not exists sla_policies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  first_touch_hours int not null,
  touches_per_week int not null,
  recycle_days int not null
);

-- Masking helpers
create or replace function mask_for_non_owner(value text) returns text language plpgsql as $$
declare
  current_user uuid := nullif(current_setting('app.user_id', true), '')::uuid;
begin
  if current_user is null then
    return coalesce(value, '');
  end if;
  return case when value is null then null else
    substring(value from 1 for 2) || repeat('*', greatest(length(value) - 2, 0))
  end;
end;
$$;

declare
  _dummy int;
begin
  perform 1;
end;

-- Audit trigger
create or replace function log_audit() returns trigger language plpgsql as $$
declare
  actor uuid := nullif(current_setting('app.user_id', true), '')::uuid;
  before_record jsonb;
  after_record jsonb;
begin
  if (tg_op = 'DELETE') then
    before_record := to_jsonb(old);
    insert into audit_log(table_name, row_id, action, user_id, diff_old)
    values (tg_table_name, old.id, tg_op, actor, before_record);
    return old;
  elsif (tg_op = 'INSERT') then
    after_record := to_jsonb(new);
    insert into audit_log(table_name, row_id, action, user_id, diff_new)
    values (tg_table_name, new.id, tg_op, actor, after_record);
    return new;
  else
    before_record := to_jsonb(old);
    after_record := to_jsonb(new);
    insert into audit_log(table_name, row_id, action, user_id, diff_old, diff_new)
    values (tg_table_name, new.id, tg_op, actor, before_record, after_record);
    return new;
  end if;
end;
$$;

create trigger audit_users
  after insert or update or delete on users
  for each row execute function log_audit();

create trigger audit_leads
  after insert or update or delete on leads
  for each row execute function log_audit();

create trigger audit_notes
  after insert or update or delete on notes
  for each row execute function log_audit();

create trigger audit_activities
  after insert or update or delete on activities
  for each row execute function log_audit();

-- Lead mechanics
create or replace function touch_lead() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger leads_touch before update on leads
  for each row execute function touch_lead();

create or replace function record_lead_view(p_lead_id uuid, p_user_id uuid) returns void language sql as $$
  insert into lead_views(lead_id, user_id)
  values (p_lead_id, p_user_id);
$$;

create or replace function claim_lead(p_lead_id uuid, p_user_id uuid)
returns leads language plpgsql as $$
declare
  result leads;
begin
  update leads
  set owner_id = p_user_id,
      queue = 'working',
      updated_at = now()
  where id = p_lead_id
    and (owner_id is null or owner_id = p_user_id)
    and queue in ('unassigned','team')
  returning * into result;

  if not found then
    return null;
  end if;

  insert into lead_assignments(lead_id, from_user_id, to_user_id, reason)
  values (p_lead_id, null, p_user_id, 'Claimed by agent');
  insert into notes(lead_id, author_user_id, type, visibility, body_md)
  values (p_lead_id, p_user_id, 'auto', 'internal', 'Lead claimed by agent');
  insert into activities(lead_id, actor, kind, payload_json)
  values (p_lead_id, 'system', 'claimed', jsonb_build_object('agent_id', p_user_id));
  return result;
end;
$$;

create or replace function reassign_lead(p_lead_id uuid, p_to uuid, p_reason text)
returns leads language plpgsql as $$
declare
  result leads;
  prior uuid;
begin
  select owner_id into prior from leads where id = p_lead_id;
  update leads
  set owner_id = p_to,
      queue = 'working'
  where id = p_lead_id
  returning * into result;
  if not found then
    return null;
  end if;

  insert into lead_assignments(lead_id, from_user_id, to_user_id, reason)
  values (p_lead_id, prior, p_to, p_reason);
  insert into notes(lead_id, author_user_id, type, visibility, body_md)
  values (p_lead_id, null, 'auto', 'internal', 'Lead reassigned by manager');
  insert into activities(lead_id, actor, kind, payload_json)
  values (p_lead_id, 'system', 'reassigned', jsonb_build_object('manager_reason', p_reason));
  return result;
end;
$$;

create or replace function recycle_lead(p_lead_id uuid, p_reason text)
returns leads language plpgsql as $$
declare
  result leads;
  prior uuid;
begin
  select owner_id into prior from leads where id = p_lead_id;
  update leads
  set owner_id = null,
      queue = 'recycle'
  where id = p_lead_id
  returning * into result;
  if not found then
    return null;
  end if;
  insert into notes(lead_id, author_user_id, type, visibility, body_md)
  values (p_lead_id, null, 'auto', 'internal', 'Lead recycled: ' || coalesce(p_reason, '')); 
  insert into activities(lead_id, actor, kind, payload_json)
  values (p_lead_id, 'system', 'recycled', jsonb_build_object('reason', p_reason));
  return result;
end;
$$;

create or replace function insert_note(p_lead_id uuid, p_body text, p_visibility text)
returns notes language plpgsql as $$
declare
  note notes;
  actor uuid := nullif(current_setting('app.user_id', true), '')::uuid;
begin
  insert into notes(lead_id, author_user_id, type, visibility, body_md)
  values (p_lead_id, actor, 'manual', p_visibility, p_body)
  returning * into note;
  insert into activities(lead_id, actor, kind, payload_json)
  values (p_lead_id, coalesce(actor::text, 'system'), 'note_added', jsonb_build_object('body', p_body));
  return note;
end;
$$;

create or replace function enroll_lead_in_sequence(p_lead_id uuid, p_sequence uuid)
returns sequence_enrollments language plpgsql as $$
declare
  enrollment sequence_enrollments;
begin
  insert into sequence_enrollments(lead_id, sequence_id)
  values (p_lead_id, p_sequence)
  returning * into enrollment;
  insert into activities(lead_id, actor, kind, payload_json)
  values (p_lead_id, 'automation', 'enrolled', jsonb_build_object('sequence_id', p_sequence));
  return enrollment;
end;
$$;

create or replace function process_ghl_event(p_lead uuid, p_status text, p_payload jsonb) returns void language plpgsql as $$
begin
  if exists(select 1 from leads where id = p_lead and do_not_contact) then
    return;
  end if;
  insert into activities(lead_id, actor, kind, payload_json)
  values (p_lead, 'ghl', p_status, p_payload);
  update leads set last_touch_at = now() where id = p_lead;
end;
$$;

create or replace function import_lead(payload jsonb) returns void language plpgsql as $$
declare
  lead jsonb := payload -> 'lead';
  company jsonb := payload -> 'company';
  contact jsonb := payload -> 'contact';
  company_id uuid;
  contact_id uuid;
begin
  insert into companies(id, name, domain)
  values ((company ->> 'id')::uuid, company ->> 'name', company ->> 'domain')
  on conflict (id) do update set name = excluded.name, domain = excluded.domain;
  company_id := (company ->> 'id')::uuid;

  insert into contacts(id, company_id, name, title, phone, email)
  values ((contact ->> 'id')::uuid, company_id, contact ->> 'name', contact ->> 'title', contact ->> 'phone', lead ->> 'email')
  on conflict (id) do update set name = excluded.name, title = excluded.title, phone = excluded.phone;
  contact_id := (contact ->> 'id')::uuid;

  insert into leads(id, company_id, contact_id, stage, score)
  values ((lead ->> 'id')::uuid, company_id, contact_id, lead ->> 'stage', (lead ->> 'score')::int)
  on conflict (id) do update set stage = excluded.stage, score = excluded.score;
end;
$$;

create or replace function assign_user_to_team(p_team uuid, p_user uuid, p_role text)
returns void language sql as $$
  insert into team_memberships(team_id, user_id, role)
  values (p_team, p_user, p_role)
  on conflict (team_id, user_id) do update set role = excluded.role;
$$;

-- Views
create or replace view leads_overview as
select
  l.id,
  coalesce(c.name, l.id::text) as name,
  c.domain,
  l.stage,
  l.score,
  l.owner_id,
  l.queue,
  l.source,
  l.last_touch_at,
  case
    when l.owner_id = nullif(current_setting('app.user_id', true), '')::uuid
      or current_setting('app.role', true) in ('manager','admin') then ct.email
    else mask_for_non_owner(ct.email)
  end as email_masked
from leads l
left join companies c on c.id = l.company_id
left join contacts ct on ct.id = l.contact_id;

create or replace view lead_detail as
select
  l.id,
  l.stage,
  l.score,
  l.queue,
  l.source,
  l.do_not_contact,
  l.created_at,
  l.updated_at,
  l.last_touch_at,
  a.name as account_name,
  c.name as company_name,
  ct.name as contact_name,
  ct.title,
  case
    when l.owner_id = nullif(current_setting('app.user_id', true), '')::uuid
      or current_setting('app.role', true) in ('manager','admin') then ct.email
    else mask_for_non_owner(ct.email)
  end as email_masked,
  case
    when l.owner_id = nullif(current_setting('app.user_id', true), '')::uuid
      or current_setting('app.role', true) in ('manager','admin') then ct.phone
    else mask_for_non_owner(coalesce(ct.phone,''))
  end as phone_masked,
  l.owner_id,
  u.name as owner_name,
  a.territory,
  l.company_id,
  l.contact_id
from leads l
left join companies c on c.id = l.company_id
left join contacts ct on ct.id = l.contact_id
left join accounts a on a.id = c.account_id
left join users u on u.id = l.owner_id;

create or replace view lead_timeline as
select id, lead_id, 'note'::text as entry_type, created_at, author_user_id::text as actor, visibility, body_md
from notes
union all
select id, lead_id, 'activity'::text, created_at, actor, null::text, payload_json::text as body_md
from activities;

create or replace view user_context as
select u.id, u.role, tm.team_id
from users u
left join team_memberships tm on tm.user_id = u.id;

-- Auth bootstrap helper
create or replace function set_authenticated_role(p_role text) returns void language sql as $$
  perform set_config('app.role', p_role, false);
$$;

-- RLS policies
alter table users enable row level security;
alter table leads enable row level security;
alter table notes enable row level security;
alter table activities enable row level security;
alter table sequence_enrollments enable row level security;

create policy users_read on users for select using (true);
create policy users_modify on users for update using (current_setting('app.role', true) in ('admin'));

create policy leads_select on leads for select using (true);
create policy leads_update on leads for update using (
  current_setting('app.role', true) in ('admin','manager')
  or owner_id = nullif(current_setting('app.user_id', true), '')::uuid
);
create policy leads_insert on leads for insert with check (
  current_setting('app.role', true) in ('admin','manager','automation')
);

create policy notes_select on notes for select using (true);
create policy notes_insert on notes for insert with check (
  current_setting('app.role', true) in ('admin','manager','agent','automation')
);

create policy activities_select on activities for select using (true);
create policy activities_insert on activities for insert with check (
  current_setting('app.role', true) in ('admin','manager','agent','automation')
);

create policy seq_enrollments_select on sequence_enrollments for select using (true);
create policy seq_enrollments_insert on sequence_enrollments for insert with check (
  current_setting('app.role', true) in ('admin','manager','agent','automation')
);

-- Seed data
insert into users (id, email, name, role)
values
  ('00000000-0000-0000-0000-000000000001', 'admin@example.com', 'Ada Admin', 'admin'),
  ('00000000-0000-0000-0000-000000000002', 'manager@example.com', 'Manny Manager', 'manager'),
  ('00000000-0000-0000-0000-000000000003', 'agent1@example.com', 'Alex Agent', 'agent'),
  ('00000000-0000-0000-0000-000000000004', 'agent2@example.com', 'Andy Agent', 'agent'),
  ('00000000-0000-0000-0000-000000000005', 'automation@example.com', 'Auto Bot', 'automation')
on conflict (id) do nothing;

insert into teams (id, name) values
  ('10000000-0000-0000-0000-000000000000', 'National Team')
on conflict (id) do nothing;

insert into team_memberships (team_id, user_id, role)
values
  ('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000002', 'lead'),
  ('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000003', 'member'),
  ('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000004', 'member')
on conflict do nothing;

insert into accounts (id, name, territory)
values ('20000000-0000-0000-0000-000000000000', 'Acme Holdings', 'East')
on conflict do nothing;

insert into companies (id, name, account_id)
values ('30000000-0000-0000-0000-000000000000', 'Acme Subsidiary', '20000000-0000-0000-0000-000000000000')
on conflict do nothing;

insert into contacts (id, company_id, name, email, phone, title)
values (
  '40000000-0000-0000-0000-000000000000',
  '30000000-0000-0000-0000-000000000000',
  'Cory Contact',
  'cory@example.com',
  '+1-555-123-0000',
  'Risk Manager'
)
on conflict do nothing;

insert into leads (id, company_id, contact_id, owner_id, queue, stage, score, source, last_touch_at)
values
  ('50000000-0000-0000-0000-000000000000', '30000000-0000-0000-0000-000000000000', '40000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000003', 'working', 'working', 72, 'apollo', now()),
  ('50000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000000', '40000000-0000-0000-0000-000000000000', null, 'unassigned', 'new', 45, 'marketing', now())
on conflict do nothing;

insert into notes (id, lead_id, author_user_id, type, visibility, body_md)
values
  ('60000000-0000-0000-0000-000000000000', '50000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000003', 'manual', 'internal', 'Intro call completed'),
  ('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000003', 'manual', 'external', 'Sent proposal deck')
on conflict do nothing;

insert into activities (id, lead_id, actor, kind, payload_json)
values
  ('70000000-0000-0000-0000-000000000000', '50000000-0000-0000-0000-000000000000', 'system', 'call', '{"duration": "15m"}'::jsonb),
  ('70000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000000', 'ghl', 'sent', '{"channel": "sms"}'::jsonb)
on conflict do nothing;

insert into sequences (id, name, channel_mix)
values ('80000000-0000-0000-0000-000000000000', 'Renewal Nurture', '{"steps":3}'::jsonb)
on conflict do nothing;

insert into sequence_enrollments (id, lead_id, sequence_id)
values ('90000000-0000-0000-0000-000000000000', '50000000-0000-0000-0000-000000000000', '80000000-0000-0000-0000-000000000000')
on conflict do nothing;
