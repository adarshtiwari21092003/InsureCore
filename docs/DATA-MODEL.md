# Data model
```mermaid
erDiagram
 USER ||--o{ POLICY : owns
 PRODUCT ||--o{ POLICY : defines
 POLICY ||--o{ CLAIM : receives
 USER ||--o{ CLAIM : submits
 CLAIM ||--o{ EVIDENCE : includes
 CLAIM ||--o| SETTLEMENT : settled_by
```
Money columns use PostgreSQL Decimal. Unique policy/claim numbers and unique settlement claim/idempotency key constraints help prevent duplicate records.
