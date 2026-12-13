# ServiceDesk

Maintenance and service management for AC, elevator, appliance and home-maintenance companies.

**Live demo:** https://servicedesk-khaki.vercel.app

> **Live demo note:** The hosted demo serves its API from a Next.js route handler inside this repo (`web/app/api/`): a JavaScript port of the endpoints below, seeded with demo data in memory. The ASP.NET Core + EF Core backend in `backend/` is the full implementation and runs locally; the hosted demo does not run that backend.

**Stack:** Next.js 15 (App Router, TypeScript), ASP.NET Core 8 Web API, EF Core, PostgreSQL (SQLite for local dev), JWT auth.

![Dashboard](docs/screenshots/02-dashboard.png)

## What it does
- **Request intake:** customers send a request from a public page (no login) and can check its status by number.
- **Dispatch:** dispatchers assign a technician and schedule a visit. Technicians only see their own jobs.
- **Status tracking:** Open, Assigned, InProgress, Completed, Closed, Cancelled. Invalid jumps are rejected and every step is written to a timeline.
- **Spare parts and costs:** technicians add parts to a job, stock is deducted and refused when insufficient. Job total = labor + parts at the price on the day. Low-stock list on the dashboard, admin restock.
- **Customer signature and close:** an order can only be closed after the work is completed, with the customer's name and a drawn signature (canvas, stored with the order).
- Roles enforced on the server: Admin, Dispatcher, Technician.

## Demo accounts
Password for all: `Demo@12345`
`admin@servicedesk.demo`, `dispatcher@servicedesk.demo`, `tech@servicedesk.demo`

## Run locally
```bash
cd backend/ServiceDesk.Api
ASPNETCORE_URLS=http://127.0.0.1:5053 dotnet run     # SQLite, seeds demo data
cd ../../web && npm install && npm run dev            # http://localhost:3100
```
The real backend runs locally as shown above. A Dockerfile is included for the API.

## Tests
`docs/smoke.sh http://127.0.0.1:5053` runs 21 API checks against a freshly seeded API: auth, role limits, intake validation, assignment, stock limits, completion rules, signature rule, total calculation, technician scoping. It is a smoke script, not a unit-test suite.

## Honest limits
Demo with seeded data. No SMS/email notifications, no scheduling calendar, no invoices/PDF export, single company (no multi-tenant billing).

| Orders | Assign | Signature | Closed |
|---|---|---|---|
| ![](docs/screenshots/03-orders.png) | ![](docs/screenshots/04-order-assign.png) | ![](docs/screenshots/05-signature.png) | ![](docs/screenshots/06-closed.png) |
