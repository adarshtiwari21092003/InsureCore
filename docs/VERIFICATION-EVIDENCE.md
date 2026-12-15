# InsureCore - Verification Evidence

Date: 2026-12-16
Latest repository commit inspected: 1758f51
Commit message: feat: add signed webhook integration and verification

## Automated verification

| Check | Result |
|---|---|
| Frontend production build | PASS - Next.js optimized production build |
| API Jest tests | PASS - 23/23 |
| Signed webhook tests | PASS - 5/5 (included in API total) |
| Analytics pytest | PASS - 4/4 (previously verified) |
| API production TypeScript build | PASS (previously verified) |
| Docker API image build | PASS (previously verified) |
| Docker Web image build | PASS (previously verified) |
| Docker Analytics image build | PASS (previously verified) |
| Docker services | PASS - 5/5 healthy (previously verified) |
| PostgreSQL health | PASS (previously verified) |
| Redis container | Running (previously verified) |
| API health | HTTP 200 (previously verified) |
| Analytics health | HTTP 200 (previously verified) |
| Frontend local endpoint | HTTP 200 (previously verified) |
| Git diff check | PASS - latest local verification |
| GitHub push | PASS - commit 1758f51 on main |
| GitHub Actions for 1758f51 | NOT YET VERIFIED |

The frontend production build, API test suite and Git diff check were rerun successfully during this verification session. Earlier infrastructure and analytics results are retained as previously observed evidence, not claimed as rerun in this session.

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
- Signed webhook receipt verification using HMAC-SHA256.
- Webhook timestamp validation and rejection of expired signatures.
- Duplicate provider event ID rejection.
- Webhook payload hash storage.

## Signed webhook verification

The webhook endpoint was tested against the running local Docker API.

- Valid signed event: HTTP 202 Accepted.
- Repeated provider event ID: HTTP 409 Conflict.
- Invalid signature: rejected by automated test.
- Expired timestamp: rejected by automated test.
- Missing signature headers: rejected by automated test.

The webhook implementation verifies and records event receipts. It does not yet provide provider-specific adapters, retry queues or downstream business-event processing.

## Known limitations and outstanding evidence

- Evidence endpoint registers metadata; it is not a real file upload/storage integration.
- Full OpenAPI schemas and examples for every endpoint remain outstanding.
- Refresh-token rotation and token revocation remain outstanding.
- Database migration history and reviewed ER diagram remain outstanding.
- Provider-specific external adapters, retry handling and downstream webhook processing remain outstanding.
- Dedicated background worker and production deployment hardening remain outstanding.
- Protected branch rules, release approval and image publishing remain outstanding.
- Additional end-to-end, concurrency and recovery tests remain outstanding.
- HTTPS, encrypted backups and restore-drill evidence remain outstanding.
- Frontend audit data loading needs role-specific handling because the audit endpoint is ADMIN-only.

This report records observed verification. It does not claim all 15 assessments are fully complete.
