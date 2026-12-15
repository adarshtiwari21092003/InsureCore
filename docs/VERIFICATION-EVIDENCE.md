# InsureCore - Verification Evidence

Date: 2026-12-16
Latest verified commit before this evidence update: 4e41326

## Automated verification

| Check | Result |
|---|---|
| API Jest tests | PASS - 18/18 |
| Analytics pytest | PASS - 4/4 |
| API production TypeScript build | PASS |
| Docker API image build | PASS |
| Docker Web image build | PASS |
| Docker Analytics image build | PASS |
| Docker services | PASS - 5/5 healthy |
| PostgreSQL health | PASS |
| Redis container | Running |
| API health | HTTP 200 |
| Analytics health | HTTP 200 |
| Frontend | HTTP 200 |
| Git diff check | PASS |
| GitHub push | PASS - commit 4e41326 |
| GitHub Actions | GREEN - confirmed by user |

Analytics test output includes one dependency deprecation warning. This is not a test failure.

## Implemented and tested API capabilities

- Authentication registration and login.
- Product listing and quote calculation.
- Policy listing with pagination and policyholder scoping.
- Claim listing with pagination and policyholder scoping.
- Claim submission and eligibility checks.
- Claim evidence metadata registration.
- Policyholder claim appeals.
- Claim approval/rejection with amount validation.
- Claim settlement transaction and idempotency handling.
- Audit event recording.

## Known limitations and outstanding evidence

- Evidence endpoint registers metadata; it is not a real file upload/storage integration.
- Full OpenAPI schemas and examples for every endpoint remain outstanding.
- Refresh-token rotation and token revocation remain outstanding.
- Database migration history and reviewed ER diagram remain outstanding.
- Real external provider adapters, signed webhooks and retry handling remain outstanding.
- Dedicated background worker and production deployment hardening remain outstanding.
- Protected branch rules, release approval and image publishing remain outstanding.
- Additional end-to-end, concurrency and recovery tests remain outstanding.
- HTTPS, encrypted backups and restore-drill evidence remain outstanding.

This report records observed local verification. It does not claim all 15 assessments are fully complete.
