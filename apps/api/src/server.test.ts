import request from "supertest";
import jwt from "jsonwebtoken";
import { createHmac } from "node:crypto";

jest.mock("./db", () => {
  const txMocks = {
    settlement: {
      create: jest.fn().mockResolvedValue({
        id: "settlement-1",
        amount: 200
      })
    },
    claim: {
      update: jest.fn().mockResolvedValue({})
    },
    auditEvent: {
      create: jest.fn().mockResolvedValue({})
    }
  };

  return {
    prisma: {
      webhookEvent: { create: jest.fn() },
      policy: {
        findMany: jest.fn(),
        count: jest.fn()
      },
      claim: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn()
      },
      evidence: {
        create: jest.fn()
      },
      auditEvent: {
        create: jest.fn().mockResolvedValue({})
      },
      $transaction: jest.fn((arg: any) =>
        Array.isArray(arg) ? Promise.all(arg) : arg(txMocks)
      ),
      __txMocks: txMocks
    }
  };
});

import app from "./server";
import { prisma } from "./db";

const db: any = prisma;

const tokenFor = (role = "ADMIN", id = "test-user") =>
  jwt.sign(
    { id, role },
    process.env.JWT_SECRET!,
    { expiresIn: "5m" }
  );

const claimRecord = (overrides: any = {}) => ({
  id: "claim-1",
  claimantId: "user-1",
  status: "SUBMITTED",
  requestedAmount: 500,
  approvedAmount: null,
  ...overrides
});

describe("API basics", () => {
  it("health endpoint", async () => {
    const r = await request(app).get("/health");
    expect(r.status).toBe(200);
    expect(r.body.status).toBe("ok");
  });

  it("validates login input", async () => {
    const r = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "bad", password: "" });

    expect(r.status).toBe(400);
  });
});

describe("Policies pagination", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.policy.findMany.mockResolvedValue([{ id: "policy-1" }]);
    db.policy.count.mockResolvedValue(1);
  });

  it("rejects page zero", async () => {
    const r = await request(app)
      .get("/api/v1/policies?page=0")
      .set("Authorization", `Bearer ${tokenFor()}`);

    expect(r.status).toBe(400);
  });

  it("returns paginated policies and metadata", async () => {
    const r = await request(app)
      .get("/api/v1/policies?page=2&pageSize=10")
      .set("Authorization", `Bearer ${tokenFor()}`);

    expect(r.status).toBe(200);
    expect(r.body).toEqual([{ id: "policy-1" }]);
    expect(r.headers["x-total-count"]).toBe("1");
    expect(r.headers["x-page"]).toBe("2");
    expect(r.headers["x-page-size"]).toBe("10");

    expect(db.policy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 10
      })
    );
  });

  it("scopes policyholder results to their own policies", async () => {
    await request(app)
      .get("/api/v1/policies")
      .set("Authorization", `Bearer ${tokenFor("POLICYHOLDER", "user-123")}`);

    expect(db.policy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-123" }
      })
    );
  });
});

describe("Claims pagination", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.claim.findMany.mockResolvedValue([{ id: "claim-1" }]);
    db.claim.count.mockResolvedValue(1);
  });

  it("rejects page size above 100", async () => {
    const r = await request(app)
      .get("/api/v1/claims?pageSize=101")
      .set("Authorization", `Bearer ${tokenFor()}`);

    expect(r.status).toBe(400);
  });

  it("returns paginated claims and metadata", async () => {
    const r = await request(app)
      .get("/api/v1/claims?page=3&pageSize=5")
      .set("Authorization", `Bearer ${tokenFor()}`);

    expect(r.status).toBe(200);
    expect(r.body).toEqual([{ id: "claim-1" }]);
    expect(r.headers["x-total-count"]).toBe("1");
    expect(r.headers["x-page"]).toBe("3");
    expect(r.headers["x-page-size"]).toBe("5");

    expect(db.claim.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 5
      })
    );
  });

  it("scopes policyholder claims to their own records", async () => {
    await request(app)
      .get("/api/v1/claims")
      .set("Authorization", `Bearer ${tokenFor("POLICYHOLDER", "user-456")}`);

    expect(db.claim.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { claimantId: "user-456" }
      })
    );
  });
});

describe("Claim evidence", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    db.claim.findUnique.mockResolvedValue(
      claimRecord({ claimantId: "user-1" })
    );

    db.evidence.create.mockResolvedValue({
      id: "evidence-1",
      claimId: "claim-1",
      fileName: "invoice.pdf"
    });

    db.auditEvent.create.mockResolvedValue({});
  });

  it("allows the claim owner to register evidence metadata", async () => {
    const r = await request(app)
      .post("/api/v1/claims/claim-1/evidence")
      .set("Authorization", `Bearer ${tokenFor("POLICYHOLDER", "user-1")}`)
      .send({
        fileName: "invoice.pdf",
        storageKey: "claims/invoice-001.pdf",
        contentType: "application/pdf"
      });

    expect(r.status).toBe(201);
    expect(r.body.id).toBe("evidence-1");
    expect(db.evidence.create).toHaveBeenCalled();
    expect(db.auditEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "CLAIM_EVIDENCE_REGISTERED"
        })
      })
    );
  });

  it("denies evidence registration by another policyholder", async () => {
    const r = await request(app)
      .post("/api/v1/claims/claim-1/evidence")
      .set("Authorization", `Bearer ${tokenFor("POLICYHOLDER", "user-999")}`)
      .send({
        fileName: "invoice.pdf",
        storageKey: "claims/invoice-001.pdf",
        contentType: "application/pdf"
      });

    expect(r.status).toBe(403);
    expect(db.evidence.create).not.toHaveBeenCalled();
  });

  it("rejects unsafe storage keys", async () => {
    const r = await request(app)
      .post("/api/v1/claims/claim-1/evidence")
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
      .send({
        fileName: "invoice.pdf",
        storageKey: "../private/invoice.pdf",
        contentType: "application/pdf"
      });

    expect(r.status).toBe(400);
    expect(db.evidence.create).not.toHaveBeenCalled();
  });
});

describe("Claim appeals", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    db.claim.findUnique
      .mockResolvedValueOnce(
        claimRecord({
          claimantId: "user-1",
          status: "REJECTED"
        })
      )
      .mockResolvedValueOnce(
        claimRecord({
          claimantId: "user-1",
          status: "APPEALED"
        })
      );

    db.claim.updateMany.mockResolvedValue({ count: 1 });
    db.auditEvent.create.mockResolvedValue({});
  });

  it("allows the owner to appeal a rejected claim", async () => {
    const r = await request(app)
      .post("/api/v1/claims/claim-1/appeals")
      .set("Authorization", `Bearer ${tokenFor("POLICYHOLDER", "user-1")}`)
      .send({
        reason: "I am submitting additional supporting information."
      });

    expect(r.status).toBe(200);
    expect(db.claim.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "claim-1",
          status: "REJECTED"
        },
        data: { status: "APPEALED" }
      })
    );

    expect(db.auditEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "CLAIM_APPEALED"
        })
      })
    );
  });

  it("rejects an appeal for a claim that is not rejected", async () => {
    db.claim.findUnique.mockReset();
    db.claim.findUnique.mockResolvedValue(
      claimRecord({ status: "SUBMITTED" })
    );

    const r = await request(app)
      .post("/api/v1/claims/claim-1/appeals")
      .set("Authorization", `Bearer ${tokenFor("POLICYHOLDER", "user-1")}`)
      .send({
        reason: "I want to appeal this claim decision."
      });

    expect(r.status).toBe(409);
    expect(db.claim.updateMany).not.toHaveBeenCalled();
  });

  it("does not allow another policyholder to appeal the claim", async () => {
    db.claim.findUnique.mockReset();
    db.claim.findUnique.mockResolvedValue(
      claimRecord({
        claimantId: "user-1",
        status: "REJECTED"
      })
    );

    const r = await request(app)
      .post("/api/v1/claims/claim-1/appeals")
      .set("Authorization", `Bearer ${tokenFor("POLICYHOLDER", "user-999")}`)
      .send({
        reason: "I want to appeal this claim decision."
      });

    expect(r.status).toBe(404);
    expect(db.claim.updateMany).not.toHaveBeenCalled();
  });
});

describe("Claim decisions", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    db.claim.findUnique
      .mockResolvedValueOnce(claimRecord({ status: "SUBMITTED" }))
      .mockResolvedValueOnce(claimRecord({ status: "APPROVED" }));

    db.claim.updateMany.mockResolvedValue({ count: 1 });
    db.auditEvent.create.mockResolvedValue({});
  });

  it("approves a claim and creates an audit event", async () => {
    const r = await request(app)
      .patch("/api/v1/claims/claim-1/decision")
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
      .send({
        decision: "APPROVED",
        approvedAmount: 400
      });

    expect(r.status).toBe(200);
    expect(db.claim.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "claim-1",
          status: "SUBMITTED"
        },
        data: {
          status: "APPROVED",
          approvedAmount: 400
        }
      })
    );

    expect(db.auditEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "CLAIM_APPROVED"
        })
      })
    );
  });

  it("rejects an approved amount above the requested amount", async () => {
    db.claim.findUnique.mockReset();
    db.claim.findUnique.mockResolvedValue(
      claimRecord({ status: "SUBMITTED", requestedAmount: 500 })
    );

    const r = await request(app)
      .patch("/api/v1/claims/claim-1/decision")
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
      .send({
        decision: "APPROVED",
        approvedAmount: 600
      });

    expect(r.status).toBe(422);
    expect(db.claim.updateMany).not.toHaveBeenCalled();
  });
});

describe("Claim settlements", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    db.claim.findUnique.mockResolvedValue(
      claimRecord({
        status: "APPROVED",
        approvedAmount: 200
      })
    );

    db.__txMocks.settlement.create.mockResolvedValue({
      id: "settlement-1",
      amount: 200
    });

    db.__txMocks.claim.update.mockResolvedValue({});
    db.__txMocks.auditEvent.create.mockResolvedValue({});
  });

  it("settles an approved claim in a transaction with an audit event", async () => {
    const r = await request(app)
      .post("/api/v1/claims/claim-1/settlements")
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
      .send({
        idempotencyKey: "settlement-key-001"
      });

    expect(r.status).toBe(201);
    expect(r.body.id).toBe("settlement-1");
    expect(db.$transaction).toHaveBeenCalled();

    expect(db.__txMocks.settlement.create).toHaveBeenCalled();
    expect(db.__txMocks.claim.update).toHaveBeenCalled();
    expect(db.__txMocks.auditEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "CLAIM_SETTLED"
        })
      })
    );
  });

  it("returns conflict when the settlement transaction fails", async () => {
    db.__txMocks.settlement.create.mockRejectedValueOnce(
      new Error("Unique constraint violation")
    );

    const r = await request(app)
      .post("/api/v1/claims/claim-1/settlements")
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
      .send({
        idempotencyKey: "settlement-key-002"
      });

    expect(r.status).toBe(409);
    expect(r.body.error).toMatch(/Already settled|duplicate/i);
  });
});

describe("Signed webhook integration", () => {
  const secret = "insurecore-webhook-test-secret-2026-123456";
  const provider = "test-provider";
  const rawBody = JSON.stringify({ type: "policy.updated", id: "evt-100" });

  const signedRequest = (eventId = "evt-100", timestamp = Math.floor(Date.now() / 1000)) => {
    const signature = createHmac("sha256", secret)
      .update(String(timestamp) + ".")
      .update(rawBody)
      .digest("hex");

    return request(app)
      .post(`/api/v1/integrations/webhooks/${provider}`)
      .set("Content-Type", "application/json")
      .set("x-webhook-id", eventId)
      .set("x-webhook-timestamp", String(timestamp))
      .set("x-webhook-signature", `sha256=${signature}`)
      .send(rawBody);
  };

  beforeAll(() => {
    process.env.WEBHOOK_SECRET = secret;
  });

  afterAll(() => {
    delete process.env.WEBHOOK_SECRET;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    db.webhookEvent.create.mockResolvedValue({ id: "webhook-1" });
  });

  it("accepts a valid signed event and stores its hash", async () => {
    const r = await signedRequest();

    expect(r.status).toBe(202);
    expect(r.body.status).toBe("accepted");
    expect(db.webhookEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        provider,
        eventId: "evt-100",
        payloadHash: expect.stringMatching(/^[a-f0-9]{64}$/)
      })
    });
  });

  it("rejects an invalid signature", async () => {
    const r = await request(app)
      .post(`/api/v1/integrations/webhooks/${provider}`)
      .set("Content-Type", "application/json")
      .set("x-webhook-id", "evt-bad")
      .set("x-webhook-timestamp", String(Math.floor(Date.now() / 1000)))
      .set("x-webhook-signature", `sha256=${"0".repeat(64)}`)
      .send(rawBody);

    expect(r.status).toBe(401);
    expect(db.webhookEvent.create).not.toHaveBeenCalled();
  });

  it("rejects an expired timestamp", async () => {
    const oldTimestamp = Math.floor(Date.now() / 1000) - 600;
    const r = await signedRequest("evt-old", oldTimestamp);

    expect(r.status).toBe(401);
    expect(db.webhookEvent.create).not.toHaveBeenCalled();
  });

  it("rejects missing signature headers", async () => {
    const r = await request(app)
      .post(`/api/v1/integrations/webhooks/${provider}`)
      .send({ type: "policy.updated" });

    expect(r.status).toBe(400);
    expect(db.webhookEvent.create).not.toHaveBeenCalled();
  });

  it("rejects duplicate provider event IDs", async () => {
    db.webhookEvent.create.mockRejectedValueOnce({ code: "P2002" });

    const r = await signedRequest("evt-duplicate");

    expect(r.status).toBe(409);
    expect(r.body.error).toMatch(/Duplicate/i);
  });
});
