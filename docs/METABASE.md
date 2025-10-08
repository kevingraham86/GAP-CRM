# Metabase Dashboard Specification

## Overview
The SLA & Engagement dashboard tracks pipeline responsiveness and automation effectiveness for insurance lead management.

### Cards
1. **SLA Breach Rate**
   - Metric: % of leads where `last_touch_at - created_at` > SLA `first_touch_hours`.
   - Breakdown: queue and territory.
2. **Touches Per Week**
   - Metric: Average `activities` per lead in the last 7 days.
   - Filters: team, owner.
3. **Recycle Volume**
   - Metric: Count of leads moved to `queue = 'recycle'` by week.
4. **Reply Rate (GHL)**
   - Metric: Ratio of `activities.kind = 'replied'` vs `sent` per sequence.
5. **Capacity Utilization**
   - Metric: Claimed leads per agent vs configurable capacity limit.

### Dimensions
- `lead_views.viewed_at` for adoption of the detail page.
- `audit_log.action` to monitor change hotspots (stage vs queue).
- `sequence_enrollments.status` to track automation health.

### Filters
- Date range picker (default last 30 days).
- Queue (unassigned, working, nurture, recycle).
- Team (derived from `team_memberships`).
