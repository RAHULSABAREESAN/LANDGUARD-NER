# ORION

ORION is a Smart India Hackathon 2026 prototype for AI-assisted logistics and accessibility intelligence across the North Eastern Region. It provides one shared, role-aware application for driver, owner/logistics, and government operations.

## Stack
React 19 + TypeScript + Vite, Leaflet/OpenStreetMap, Supabase/PostgreSQL/PostGIS, Open-Meteo, and Python 3.12+ with XGBoost/Hugging Face integration boundaries. No service-role credentials belong in the frontend.

## Run
1. Copy `.env.example` to `.env` and set Supabase values when connecting a project. Leave `VITE_DEMO_MODE=true` for the self-contained prototype.
2. Run `npm install`.
3. Run `npm run dev`.
4. Run `npm run build` for static `dist/` output.

Route geometry is requested from the configurable OSRM-compatible endpoint in `VITE_ROUTING_API_URL`. The public OSRM endpoint is suitable for prototype use only; production must use a self-hosted or organization-approved OSM-compatible routing provider.

Demo mode accepts any identifier with password `OrionDemo123!`. Use the portal selector at `/` to enter the driver, owner, or government experience. Demo sessions are local-only and are clearly separate from Supabase sessions.

Core workflow routes include `/owner/create-transport`, `/driver/navigation`, `/driver/report-obstacle`, `/owner/driver-approvals`, `/owner/vehicles`, and `/government/rescue`. In demo mode, transport and obstacle records are labelled local/simulated; the full multi-user realtime flow requires applying the Supabase migrations and configuring Auth.

## Supabase
Apply `supabase/migrations/202608260001_orion_core.sql` followed by `supabase/migrations/202608270002_orion_transport_workflows.sql` through the Supabase SQL editor or CLI. The workflow migration adds profiles approval state, organizations, driver documents, assignments, inspections, PostGIS obstacle reports, media storage, rescue dispatch/update tables, notifications, compliance records, and a tamper-evident audit chain. Enable Realtime for obstacle reports, notifications, rescue updates, and the existing logistics tables. Production deployments must review and tighten organization-scoped RLS policies for their authority model.

## Three Domains

- Driver: approved drivers access assigned trips, NER navigation, GPS-backed obstacle reporting, and queued operational alerts.
- Owner: transport owners review driver documents, approve or reject access, monitor vehicles, and receive incident alerts.
- Government: authorized government users monitor regional incidents and advance rescue work through reported, acknowledged, assigned, dispatched, on-scene, in-progress, cleared, verified, and closed states.

Media uses the private `obstacle-media` Supabase Storage bucket. SMS and push delivery are intentionally integration points configured with `VITE_SMS_PROVIDER_URL` and `VITE_PUSH_PROVIDER_URL`; the frontend does not pretend an external provider succeeded.

## AI modules
The `ai/` directory contains a clearly labelled synthetic-data XGBoost training/prediction module and a Hugging Face-compatible report-analysis boundary with a deterministic offline fallback. Install dependencies in a managed Python 3.12 environment with `pip install xgboost numpy transformers torch`. Run `python ai/risk_model.py` to generate a demo model.

## Architecture
`src/components` is reserved for reusable UI primitives; `src/dashboards` for role surfaces; `src/services` for Supabase, weather, GIS, and AI adapters; `src/types` for shared contracts. The SQL contract covers profiles, fleet, shipments, trips, locations, roads, reports, weather, disasters, routes, alerts, districts, and priorities.

## Production hardening
Use Supabase Auth for login/session persistence, move role selection to authenticated profile data, complete RLS policies per organization and role, connect Realtime channels instead of demo timers, cache Open-Meteo responses, validate uploads, and use regional historical data before presenting ML outputs as operational predictions. Deploy the Vite `dist/` directory as static hosting and configure the same public environment variables there.

There is currently no `test` script in `package.json`; `npm run lint` completes with non-blocking React hook warnings in legacy/auth and geolocation effects. Add Vitest coverage before production release for RLS-sensitive mutations, approval transitions, duplicate detection, and rescue-state transitions.
