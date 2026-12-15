import request from "supertest";import app from "./server";
describe("API basics",()=>{it("health endpoint",async()=>{const r=await request(app).get("/health");expect(r.status).toBe(200);expect(r.body.status).toBe("ok")});it("validates login input",async()=>{const r=await request(app).post("/api/v1/auth/login").send({email:"bad",password:""});expect(r.status).toBe(400)})});
