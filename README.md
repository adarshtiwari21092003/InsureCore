# InsureCore
Digital Insurance Policy, Underwriting & Claims Management Platform.

Educational reference implementation using synthetic data. Includes Next.js dashboard, Express REST API, PostgreSQL/Prisma schema, FastAPI premium and claims analytics, Redis, Docker Compose, tests, OpenAPI starter, Postman collection, CI and documentation.

**Honest scope:** this is a working starter/MVP, not a certified or production-compliant insurance system. Payment, identity, email/SMS and object-storage integrations are placeholders. Dashboard figures are synthetic. Analytics do not make underwriting or claim decisions. Use synthetic data only.

## Run (Windows PowerShell)
Requirements: Docker Desktop, Node.js 20+.
```powershell
Set-Location "$HOME\Downloads\InsureCore_Project\InsureCore"
Copy-Item .env.example .env
docker compose up --build -d
docker compose ps
```
Open http://localhost:3005 (web), http://localhost:4005/health (API), http://localhost:4005/api-docs (Swagger), http://localhost:8007/docs (FastAPI).

## Local commands
```powershell
npm install
npm run dev
npm test
```
Python tests: `pip install -r services/analytics/requirements.txt` then `cd services/analytics; pytest -q`.

Demo seed: `npm run db:seed -w @insurecore/api`; account `admin@insurecore.demo`, password `InsureCore-Demo-2026!`. Local demo only; replace credentials and JWT secret before any shared deployment.

See `docs/ASSESSMENT-MAP.md` for all 15 assessments and remaining work. Never claim mocked integrations are completed integrations.
