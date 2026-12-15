import request from "supertest";
import jwt from "jsonwebtoken";

jest.mock("./db", () => ({
  prisma: {
    policy: {
      findMany: jest.fn(),
      count: jest.fn()
    },
    claim: {
      findMany: jest.fn(),
      count: jest.fn()
    },
    $transaction: jest.fn((queries: any[]) => Promise.all(queries))
  }
}));

import app from "./server";
import { prisma } from "./db";

const db: any = prisma;

const tokenFor = (role = "ADMIN", id = "test-user") =>
  jwt.sign(
    { id, role },
    process.env.JWT_SECRET!,
    { expiresIn: "5m" }
  );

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