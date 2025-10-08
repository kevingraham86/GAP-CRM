```mermaid
graph TD
  Apollo[Apollo Enrichment] -->|Normalized Lead Payload| OpsDB[OpsDB CRM API]
  OpsDB -->|Upsert Companies, Contacts, Leads| Supabase[(Postgres)]
  Supabase -->|Lead Events, Audit, SLA| OpsDB
  OpsDB -->|Sequence Enrollment Webhook| GHL[GoHighLevel]
  GHL -->|Delivery & Reply Webhooks| OpsDB
  OpsDB -->|Activity Updates & Masked Views| UI[Next.js App]
```
