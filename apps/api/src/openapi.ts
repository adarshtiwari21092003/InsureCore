export const spec = {
  openapi: "3.0.3",
  info: {
    title: "InsureCore Insurance Management API",
    version: "1.1.0",
    description: "Insurance products, quotations, policies, claims, evidence, appeals, decisions, settlements and audit management. Premium estimates are illustrative and require underwriting review."
  },
  servers: [
    { url: "http://localhost:4005", description: "Local development" }
  ],
  tags: [
    { name: "Health" },
    { name: "Authentication" },
    { name: "Products" },
    { name: "Quotes" },
    { name: "Policies" },
    { name: "Claims" },
    { name: "Audit" },
    { name: "Integrations" }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: { type: "string", example: "Invalid request" }
        },
        required: ["error"]
      },
      RegisterRequest: {
        type: "object",
        required: ["name", "email", "password"],
        properties: {
          name: { type: "string", minLength: 2 },
          email: { type: "string", format: "email" },
          password: { type: "string", minLength: 10 }
        }
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string" }
        }
      },
      LoginResponse: {
        type: "object",
        properties: {
          token: { type: "string" },
          user: { type: "object" }
        }
      },
      QuoteRequest: {
        type: "object",
        required: ["productId"],
        properties: {
          productId: { type: "string" },
          coverageMultiplier: {
            type: "number",
            minimum: 0.5,
            maximum: 3,
            default: 1
          }
        }
      },
      PolicyRequest: {
        type: "object",
        required: ["userId", "productId", "startDate", "endDate", "premium"],
        properties: {
          userId: { type: "string" },
          productId: { type: "string" },
          startDate: { type: "string", format: "date-time" },
          endDate: { type: "string", format: "date-time" },
          premium: { type: "number", exclusiveMinimum: 0 }
        }
      },
      ClaimRequest: {
        type: "object",
        required: ["policyId", "description", "requestedAmount"],
        properties: {
          policyId: { type: "string" },
          description: { type: "string", minLength: 10 },
          requestedAmount: { type: "number", exclusiveMinimum: 0 }
        }
      },
      EvidenceRequest: {
        type: "object",
        required: ["fileName", "storageKey", "contentType"],
        properties: {
          fileName: { type: "string", minLength: 1, maxLength: 255 },
          storageKey: { type: "string", minLength: 1, maxLength: 200 },
          contentType: {
            type: "string",
            enum: ["application/pdf", "image/jpeg", "image/png"]
          }
        },
        description: "Registers evidence metadata only. This endpoint does not upload file bytes."
      },
      AppealRequest: {
        type: "object",
        required: ["reason"],
        properties: {
          reason: { type: "string", minLength: 20, maxLength: 2000 }
        }
      },
      DecisionRequest: {
        type: "object",
        required: ["decision"],
        properties: {
          decision: { type: "string", enum: ["APPROVED", "REJECTED"] },
          approvedAmount: { type: "number", exclusiveMinimum: 0 }
        }
      },
      SettlementRequest: {
        type: "object",
        required: ["idempotencyKey"],
        properties: {
          idempotencyKey: { type: "string", minLength: 8 }
        }
      }
    }
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "API health check",
        responses: {
          "200": { description: "API is healthy" }
        }
      }
    },
    "/api/v1/auth/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register a policyholder",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RegisterRequest" }
            }
          }
        },
        responses: {
          "201": { description: "User registered" },
          "400": { description: "Invalid registration details" },
          "409": { description: "Email already registered" }
        }
      }
    },
    "/api/v1/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Authenticate and receive a JWT",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginRequest" }
            }
          }
        },
        responses: {
          "200": {
            description: "Authentication successful",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/LoginResponse" }
              }
            }
          },
          "400": { description: "Invalid login input" },
          "401": { description: "Invalid credentials" }
        }
      }
    },
    "/api/v1/products": {
      get: {
        tags: ["Products"],
        summary: "List active insurance products",
        responses: {
          "200": {
            description: "Active product list",
            content: {
              "application/json": {
                schema: { type: "array", items: { type: "object" } }
              }
            }
          }
        }
      }
    },
    "/api/v1/quotes": {
      post: {
        tags: ["Quotes"],
        summary: "Calculate an illustrative premium quote",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/QuoteRequest" }
            }
          }
        },
        responses: {
          "200": { description: "Illustrative quote calculated" },
          "400": { description: "Invalid quote request" },
          "401": { description: "Authentication required" },
          "404": { description: "Product not found" }
        }
      }
    },
    "/api/v1/policies": {
      get: {
        tags: ["Policies"],
        summary: "List policies with pagination",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 }
          },
          {
            name: "pageSize",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }
          }
        ],
        responses: {
          "200": {
            description: "Policy list. Policyholders receive only their own policies.",
            headers: {
              "X-Total-Count": { schema: { type: "integer" } },
              "X-Page": { schema: { type: "integer" } },
              "X-Page-Size": { schema: { type: "integer" } }
            }
          },
          "400": { description: "Invalid pagination" },
          "401": { description: "Authentication required" }
        }
      },
      post: {
        tags: ["Policies"],
        summary: "Issue a policy",
        description: "Requires ADMIN, AGENT or UNDERWRITER role.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PolicyRequest" }
            }
          }
        },
        responses: {
          "201": { description: "Policy issued" },
          "400": { description: "Invalid policy details" },
          "401": { description: "Authentication required" },
          "403": { description: "Insufficient role" },
          "404": { description: "Product not found" },
          "422": { description: "Invalid policy dates" }
        }
      }
    },
    "/api/v1/claims": {
      get: {
        tags: ["Claims"],
        summary: "List claims with pagination",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 }
          },
          {
            name: "pageSize",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }
          }
        ],
        responses: {
          "200": { description: "Paginated claim list" },
          "400": { description: "Invalid pagination" },
          "401": { description: "Authentication required" }
        }
      },
      post: {
        tags: ["Claims"],
        summary: "Submit a claim",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ClaimRequest" }
            }
          }
        },
        responses: {
          "201": { description: "Claim submitted" },
          "400": { description: "Invalid claim details" },
          "401": { description: "Authentication required" },
          "404": { description: "Eligible policy not found" },
          "422": { description: "Policy inactive or amount exceeds coverage" }
        }
      }
    },
    "/api/v1/claims/{id}/evidence": {
      post: {
        tags: ["Claims"],
        summary: "Register claim evidence metadata",
        description: "Does not upload or store the actual file.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EvidenceRequest" }
            }
          }
        },
        responses: {
          "201": { description: "Evidence metadata registered" },
          "400": { description: "Invalid evidence metadata" },
          "401": { description: "Authentication required" },
          "403": { description: "Not permitted to access this claim" },
          "404": { description: "Claim not found" }
        }
      }
    },
    "/api/v1/claims/{id}/appeals": {
      post: {
        tags: ["Claims"],
        summary: "Appeal a rejected claim",
        description: "Only the owning policyholder can appeal a rejected claim.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AppealRequest" }
            }
          }
        },
        responses: {
          "200": { description: "Appeal submitted" },
          "400": { description: "Invalid appeal reason" },
          "401": { description: "Authentication required" },
          "403": { description: "Not the claim owner" },
          "404": { description: "Claim not found" },
          "409": { description: "Claim is not rejected" }
        }
      }
    },
    "/api/v1/claims/{id}/decision": {
      patch: {
        tags: ["Claims"],
        summary: "Approve or reject a claim",
        description: "Requires CLAIMS_OFFICER, UNDERWRITER or ADMIN role.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/DecisionRequest" }
            }
          }
        },
        responses: {
          "200": { description: "Claim decision recorded" },
          "400": { description: "Invalid decision" },
          "401": { description: "Authentication required" },
          "403": { description: "Insufficient role" },
          "404": { description: "Claim not found" },
          "409": { description: "Invalid or concurrent state transition" },
          "422": { description: "Approved amount exceeds requested amount" }
        }
      }
    },
    "/api/v1/claims/{id}/settlements": {
      post: {
        tags: ["Claims"],
        summary: "Settle an approved claim",
        description: "Requires FINANCE_OFFICER or ADMIN role. Settlement is idempotency-key protected.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SettlementRequest" }
            }
          }
        },
        responses: {
          "201": { description: "Settlement created" },
          "400": { description: "Invalid idempotency key" },
          "401": { description: "Authentication required" },
          "403": { description: "Insufficient role" },
          "404": { description: "Claim not found" },
          "409": { description: "Claim not approved or duplicate settlement" }
        }
      }
    },
    "/api/v1/integrations/webhooks/{provider}": {
      post: {
        tags: ["Integrations"],
        summary: "Receive a signed provider webhook",
        description: "Verifies an HMAC-SHA256 signature before accepting an event. The signature is sha256=<hex HMAC> over the UTF-8 string <timestamp>.<raw request body>, using WEBHOOK_SECRET. Timestamp must be Unix seconds within 5 minutes of server time. Duplicate provider/event IDs return HTTP 409. This endpoint records the event receipt and payload hash; downstream provider processing is not implemented.",
        parameters: [
          {
            name: "provider",
            in: "path",
            required: true,
            schema: {
              type: "string",
              pattern: "^[a-z0-9][a-z0-9_-]{0,49}$"
            }
          },
          {
            name: "x-webhook-id",
            in: "header",
            required: true,
            schema: { type: "string" },
            description: "Unique event ID supplied by the provider."
          },
          {
            name: "x-webhook-timestamp",
            in: "header",
            required: true,
            schema: {
              type: "string",
              pattern: "^[0-9]{10}$"
            },
            description: "Unix timestamp in seconds."
          },
          {
            name: "x-webhook-signature",
            in: "header",
            required: true,
            schema: {
              type: "string",
              pattern: "^sha256=[a-fA-F0-9]{64}$"
            },
            description: "HMAC-SHA256 signature in sha256=<hex> format."
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: true
              }
            }
          }
        },
        responses: {
          "202": { description: "Signed event accepted and receipt recorded" },
          "400": { description: "Missing required headers, invalid provider or invalid request body" },
          "401": { description: "Invalid signature or expired timestamp" },
          "409": { description: "Duplicate provider event ID" },
          "500": { description: "Failed to record webhook event" },
          "503": { description: "Webhook signing secret is not configured" }
        }
      }
    },    "/api/v1/audit": {
      get: {
        tags: ["Audit"],
        summary: "List recent audit events",
        description: "Requires ADMIN role. Returns up to 100 recent events.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Recent audit events" },
          "401": { description: "Authentication required" },
          "403": { description: "Insufficient role" }
        }
      }
    }
  }
} as const;
