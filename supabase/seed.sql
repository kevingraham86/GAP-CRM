-- Seed sample SLA and additional activities
insert into sla_policies (id, name, first_touch_hours, touches_per_week, recycle_days)
values (
  'a0000000-0000-0000-0000-000000000000',
  'Standard Insurance SLA',
  4,
  5,
  30
)
on conflict (id) do nothing;

insert into activities (lead_id, actor, kind, payload_json)
values (
  '50000000-0000-0000-0000-000000000000',
  'agent',
  'email',
  '{"subject": "Policy proposal follow up"}'
)
on conflict do nothing;
