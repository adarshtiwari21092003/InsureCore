# InsureCore
### Digital Insurance Policy, Underwriting & Claims Management Platform

InsureCore is an educational insurance management platform demonstrating policy administration, premium calculation, claims processing, settlement workflows and analytics.

## 1. Project Overview

InsureCore provides a modular reference implementation of an insurance management system. It combines a web dashboard, REST API, relational database and independent analytics service.

**Project scope:** Working educational MVP using synthetic data. It is not a certified or production-compliant insurance platform.

## 2. Key Features

- Authentication with JWT and role-based access controls.
- Insurance product listing.
- Premium quote calculation.
- Policy creation and policyholder-scoped policy listing.
- Claim submission and claim decision workflow.
- Settlement processing with duplicate protection.
- Audit event listing for administrators.
- Claims analytics and premium calculation service.
- API documentation starter and Postman collection.
- Docker Compose development environment.

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL, Prisma ORM |
| Analytics | Python, FastAPI, Pydantic |
| Cache / Infrastructure | Redis, Docker |
| Testing | Jest, pytest |
| API Documentation | OpenAPI starter, Swagger UI |

## 4. Architecture

```text
User / Browser
      |
      v
Next.js Web Dashboard
      |
      v
Express REST API
   |       |       |
   v       v       v
PostgreSQL Redis  Auth / RBAC
   |
   v
Insurance Records

FastAPI Analytics Service
   |
   v
Premium Calculation / Claims Analytics
```

## 5. Main Modules

| Module | Function |
|---|---|
| Overview | Dashboard and summary |
| Products | Insurance product catalogue |
| Quotes | Illustrative premium calculation |
| Policies | Policy administration |
| Claims | Claim submission and processing |
| Settlements | Settlement record management |
| Audit & Compliance | Audit event visibility |

## 6. User Roles

- POLICYHOLDER
- AGENT
- UNDERWRITER
- CLAIMS_OFFICER
- FINANCE_OFFICER
- ADMIN

Available operations are controlled by the API authorization middleware. Full resource-level authorization remains a hardening requirement.

## 7. Local Setup (Windows)

### Requirements
- Windows 10/11
- Docker Desktop
- Node.js 20 or later
- npm

### Start the application

```powershell
Set-Location "$HOME\Downloads\InsureCore_Project\InsureCore"

Copy-Item .env.example .env
docker compose up --build -d
docker compose ps
```

If `.env` already exists, do not overwrite your local configuration.

### Access the services

| Service | Local URL |
|---|---|
| Web Dashboard | http://localhost:3005 |
| API Health | http://localhost:4005/health |
| Swagger UI | http://localhost:4005/api-docs |
| Analytics API | http://localhost:8007 |
| Analytics Docs | http://localhost:8007/docs |

### Useful Docker commands

```powershell
docker compose ps
docker compose logs --tail=100 api
docker compose logs --tail=100 web
docker compose logs --tail=100 analytics
docker compose down
```

## 8. Demo Database Seed

Run the seed command from the project root:

```powershell
npm run db:seed -w @insurecore/api
```

Local demo account:
- Email: `admin@insurecore.demo`
- Password: `InsureCore-Demo-2026!`

These are local demonstration credentials only. Do not reuse them in a shared or production environment.

## 9. API Capabilities

The API currently includes:

- Authentication: register and login.
- Products: product listing.
- Quotes: premium quote calculation.
- Policies: policy listing and creation.
- Claims: claim listing and submission.
- Claim decisions: approval and rejection.
- Settlements: settlement creation with idempotency protection.
- Audit: administrator audit-event listing.

See `postman/InsureCore.postman_collection.json` for the starter request collection.

## 10. Testing and Build

### API tests

```powershell
npm test -w @insurecore/api
```

### API build

```powershell
npm run build -w @insurecore/api
```

### Frontend build

```powershell
npm run build -w @insurecore/web
```

### Analytics tests

```powershell
docker compose exec analytics pytest -q
```

The previously verified baseline was:
- API Jest: 2 tests passed.
- Analytics pytest: 4 tests passed.
- Frontend production build: successful.
- API TypeScript build: successful.
- API and analytics health checks: successful.

Re-run these commands against the current commit before treating the results as current evidence.

## 11. Repository Structure

```text
InsureCore/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   └── src/
│   └── web/
│       └── src/app/
├── services/
│   └── analytics/
├── docs/
├── postman/
├── .github/workflows/
├── docker-compose.yml
└── README.md
```

## 12. Assessment Coverage

The project includes starter implementations across all 15 assessment areas. Refer to `docs/ASSESSMENT-MAP.md` for the distinction between implemented capabilities and outstanding acceptance criteria.

Do not interpret the presence of a starter implementation as full assessment completion. Production deployment, external integrations, security hardening, additional workflows and expanded test evidence remain outstanding.

## 13. Security and Limitations

- Use synthetic data only.
- Payment, identity verification, email/SMS and object-storage integrations are placeholders.
- Analytics outputs are informational and do not make underwriting or claim decisions.
- JWT refresh rotation and revocation are not implemented.
- Audit events are not tamper-proof.
- Evidence records do not provide production file storage.
- HTTPS, secret management, private database networking, backups, monitoring and full resource-level authorization require additional work.

Read `docs/SECURITY.md` before extending the project.

## 14. Documentation

- `docs/ARCHITECTURE.md` — architecture overview.
- `docs/DATA-MODEL.md` — data model.
- `docs/SECURITY.md` — security boundaries.
- `docs/DEMO-GUIDE.md` — demonstration workflow.
- `docs/ASSESSMENT-MAP.md` — 15 assessment areas.

## 15. Repository

GitHub: https://github.com/adarshtiwari21092003/InsureCore

---

**InsureCore — Educational Insurance Management Platform**
