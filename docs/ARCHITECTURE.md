# Architecture
```mermaid
flowchart LR
 Browser[Next.js UI] --> API[Express REST API]
 API --> DB[(PostgreSQL)]
 API --> Redis[(Redis)]
 API --> Py[FastAPI calculations and analytics]
 API --> Audit[Audit events]
```
Express owns authoritative policy and claim records. FastAPI performs bounded premium calculations and synthetic-data analytics only. Redis is provisioned but no production job worker is implemented in this starter.
