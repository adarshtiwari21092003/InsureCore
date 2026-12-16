import type { Prisma } from "@prisma/client";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { spec } from "./openapi";
if (process.env.CF_WORKER !== "true") { require("dotenv").config({ path: "../../.env" }); }import express from "express";import cors from "cors";import helmet from "helmet";import rateLimit from "express-rate-limit";import bcrypt from "bcryptjs";import jwt from "jsonwebtoken";import {z} from "zod";import {prisma} from "./db";import {auth,roles,getJwtSecret} from "./auth";
const app=express();app.use(helmet());const allowedOrigins = (process.env.WEB_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);

    const isInsureCoreVercel =
      /^https:\/\/insurecore(?:-[a-z0-9-]+)?-adarshtiwari21092003\.vercel\.app$/i.test(origin);

    const isConfigured = allowedOrigins.includes(origin);
    const isLocalhost = /^http:\/\/localhost:\d+$/.test(origin);

    if (isInsureCoreVercel || isConfigured || isLocalhost) {
      return callback(null, true);
    }

    return callback(new Error("Origin not allowed by CORS"));
  },
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));app.use((req, res, next) => {
  if (!req.is("application/json")) return next();

  const chunks: Buffer[] = [];
  let size = 0;
  let tooLarge = false;

  req.on("data", (chunk: Buffer | string) => {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += part.length;

    if (size > 1024 * 1024) {
      tooLarge = true;
      chunks.length = 0;
      return;
    }

    if (!tooLarge) chunks.push(part);
  });

  req.on("end", () => {
    if (tooLarge) {
      res.status(413).json({ error: "Request body exceeds 1mb limit" });
      return;
    }

    const rawBody = Buffer.concat(chunks);
    (req as express.Request & { rawBody?: Buffer }).rawBody = rawBody;

    if (rawBody.length === 0) {
      req.body = {};
      next();
      return;
    }

    try {
      req.body = JSON.parse(rawBody.toString("utf8"));
      next();
    } catch {
      res.status(400).json({ error: "Invalid JSON payload" });
    }
  });

  req.on("error", () => {
    if (!res.headersSent) {
      res.status(400).json({ error: "Unable to read request body" });
    }
  });
});app.use(rateLimit({windowMs:60000,max:120}));
app.post("/api/v1/integrations/webhooks/:provider",async(req,res)=>{
  const secret=process.env.WEBHOOK_SECRET;
  if(!secret||secret.length<32)return res.status(503).json({error:"Webhook integration is not configured"});

  const provider=req.params.provider;
  if(!/^[a-z0-9][a-z0-9_-]{0,49}$/i.test(provider))return res.status(400).json({error:"Invalid provider"});

  const eventId=req.header("x-webhook-id");
  const timestamp=req.header("x-webhook-timestamp");
  const signature=req.header("x-webhook-signature");
  const rawBody=(req as express.Request & {rawBody?:Buffer}).rawBody;

  if(!eventId||eventId.length>200||!timestamp||!signature||!rawBody)
    return res.status(400).json({error:"Missing webhook headers or body"});

  if(!/^\d{10}$/.test(timestamp))
    return res.status(401).json({error:"Invalid webhook timestamp"});

  const timestampSeconds=Number(timestamp);
  if(!Number.isSafeInteger(timestampSeconds)||Math.abs(Math.floor(Date.now()/1000)-timestampSeconds)>300)
    return res.status(401).json({error:"Webhook timestamp outside allowed window"});

  const suppliedHex=signature.startsWith("sha256=")?signature.slice(7):"";
  if(!/^[a-f0-9]{64}$/i.test(suppliedHex))
    return res.status(401).json({error:"Invalid webhook signature"});

  const expected=createHmac("sha256",secret).update(timestamp+".").update(rawBody).digest();
  const supplied=Buffer.from(suppliedHex,"hex");
  if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))
    return res.status(401).json({error:"Invalid webhook signature"});

  let payload:unknown;
  try{payload=JSON.parse(rawBody.toString("utf8"))}
  catch{return res.status(400).json({error:"Invalid JSON payload"})}

  const payloadHash=createHash("sha256").update(rawBody).digest("hex");
  try{
    await prisma.webhookEvent.create({data:{provider,eventId,payloadHash}});
    return res.status(202).json({status:"accepted",provider,eventId});
  }catch(error){
    if((error as {code?:string})?.code==="P2002")
      return res.status(409).json({error:"Duplicate webhook event"});
    return res.status(500).json({error:"Unable to record webhook event"});
  }
});
app.get("/health",(_q,r)=>r.json({status:"ok",service:"insurecore-api"}));app.get("/openapi.json",(_q,r)=>r.json(spec));if (process.env.CF_WORKER !== "true") {
  const swaggerUi = require("swagger-ui-express");
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
}
app.post("/api/v1/auth/register",async(req,res)=>{const p=z.object({name:z.string().min(2),email:z.string().email(),password:z.string().min(10)}).safeParse(req.body);if(!p.success)return res.status(400).json({error:"Invalid registration details"});try{const u=await prisma.user.create({data:{name:p.data.name,email:p.data.email,passwordHash:await bcrypt.hash(p.data.password,12)}});res.status(201).json({id:u.id,email:u.email,role:u.role})}catch(error){if((error as any)?.code==="P2002")return res.status(409).json({error:"Email already registered"});console.error("Registration failed:",error);return res.status(500).json({error:"Registration failed"})}});
app.post("/api/v1/auth/login",async(req,res)=>{const p=z.object({email:z.string().email(),password:z.string()}).safeParse(req.body);if(!p.success)return res.status(400).json({error:"Email and password required"});const u=await prisma.user.findUnique({where:{email:p.data.email}});if(!u||!await bcrypt.compare(p.data.password,u.passwordHash))return res.status(401).json({error:"Invalid email or password"});const token=jwt.sign({id:u.id,role:u.role},getJwtSecret(),{expiresIn:"2h"});res.json({token,user:{id:u.id,name:u.name,role:u.role}})});
app.get("/api/v1/products",async(_q,r)=>r.json(await prisma.product.findMany({where:{active:true}})));
app.get("/api/v1/policies",auth,async(req,res)=>{const page=Number(req.query.page??1);const pageSize=Number(req.query.pageSize??20);if(!Number.isInteger(page)||page<1||!Number.isInteger(pageSize)||pageSize<1||pageSize>100)return res.status(400).json({error:"Invalid pagination; page must be positive and pageSize must be 1-100"});const where=req.user!.role==="POLICYHOLDER"?{userId:req.user!.id}:{};const [items,total]=await prisma.$transaction([prisma.policy.findMany({where,include:{product:true},skip:(page-1)*pageSize,take:pageSize}),prisma.policy.count({where})]);res.set({"X-Total-Count":String(total),"X-Page":String(page),"X-Page-Size":String(pageSize)});res.json(items)});
app.post("/api/v1/quotes",auth,async(req,res)=>{const p=z.object({productId:z.string(),coverageMultiplier:z.number().min(.5).max(3).default(1)}).safeParse(req.body);if(!p.success)return res.status(400).json({error:"Invalid quote request"});const product=await prisma.product.findUnique({where:{id:p.data.productId}});if(!product)return res.status(404).json({error:"Product not found"});res.json({product:product.name,annualPremium:Number((Number(product.basePremium)*p.data.coverageMultiplier).toFixed(2)),coverageLimit:Number(product.coverageLimit),deductible:Number(product.deductible),ruleVersion:"2026.1",disclaimer:"Illustrative estimate; underwriting review required."})});
app.post("/api/v1/policies",auth,roles("ADMIN","AGENT","UNDERWRITER"),async(req,res)=>{const p=z.object({userId:z.string(),productId:z.string(),startDate:z.string().datetime(),endDate:z.string().datetime(),premium:z.number().positive()}).safeParse(req.body);if(!p.success)return res.status(400).json({error:"Invalid policy details"});if(new Date(p.data.endDate)<=new Date(p.data.startDate))return res.status(422).json({error:"End date must follow start date"});const prod=await prisma.product.findUnique({where:{id:p.data.productId}});if(!prod)return res.status(404).json({error:"Product not found"});const policy=await prisma.policy.create({data:{policyNumber:"POL-"+Date.now(),userId:p.data.userId,productId:prod.id,premium:p.data.premium,coverageLimit:prod.coverageLimit,startDate:new Date(p.data.startDate),endDate:new Date(p.data.endDate)}});await prisma.auditEvent.create({data:{actorId:req.user!.id,action:"POLICY_ISSUED",entityType:"Policy",entityId:policy.id,metadata:{}}});res.status(201).json(policy)});
app.get("/api/v1/claims",auth,async(req,res)=>{const page=Number(req.query.page??1);const pageSize=Number(req.query.pageSize??20);if(!Number.isInteger(page)||page<1||!Number.isInteger(pageSize)||pageSize<1||pageSize>100)return res.status(400).json({error:"Invalid pagination; page must be positive and pageSize must be 1-100"});const where=req.user!.role==="POLICYHOLDER"?{claimantId:req.user!.id}:{};const [items,total]=await prisma.$transaction([prisma.claim.findMany({where,include:{policy:true,evidence:true},skip:(page-1)*pageSize,take:pageSize}),prisma.claim.count({where})]);res.set({"X-Total-Count":String(total),"X-Page":String(page),"X-Page-Size":String(pageSize)});res.json(items)});
app.post("/api/v1/claims",auth,async(req,res)=>{const p=z.object({policyId:z.string(),description:z.string().min(10),requestedAmount:z.number().positive()}).safeParse(req.body);if(!p.success)return res.status(400).json({error:"Invalid claim details"});const pol=await prisma.policy.findUnique({where:{id:p.data.policyId}});if(!pol||(req.user!.role==="POLICYHOLDER"&&pol.userId!==req.user!.id))return res.status(404).json({error:"Eligible policy not found"});const now=new Date();if(pol.status!=="ACTIVE"||now<pol.startDate||now>pol.endDate)return res.status(422).json({error:"Policy is not active for claim date"});if(p.data.requestedAmount>Number(pol.coverageLimit))return res.status(422).json({error:"Amount exceeds coverage"});const c=await prisma.claim.create({data:{claimNumber:"CLM-"+Date.now(),policyId:pol.id,claimantId:pol.userId,description:p.data.description,requestedAmount:p.data.requestedAmount}});res.status(201).json(c)});
app.post("/api/v1/claims/:id/evidence",auth,async(req,res)=>{
const p=z.object({
fileName:z.string().min(1).max(255),
storageKey:z.string().min(1).max(200).regex(/^[A-Za-z0-9][A-Za-z0-9._/-]*$/).refine(v=>!v.includes("..")),
contentType:z.enum(["application/pdf","image/jpeg","image/png"])
}).safeParse(req.body);
if(!p.success)return res.status(400).json({error:"Invalid evidence metadata"});
const c=await prisma.claim.findUnique({where:{id:req.params.id}});
if(!c)return res.status(404).json({error:"Claim not found"});
const staff=["CLAIMS_OFFICER","UNDERWRITER","ADMIN"].includes(req.user!.role);
if(!staff&&(req.user!.role!=="POLICYHOLDER"||c.claimantId!==req.user!.id))return res.status(403).json({error:"Not allowed to register evidence for this claim"});
const evidence=await prisma.evidence.create({data:{claimId:c.id,fileName:p.data.fileName,storageKey:p.data.storageKey,contentType:p.data.contentType,uploadedBy:req.user!.id}});
await prisma.auditEvent.create({data:{actorId:req.user!.id,action:"CLAIM_EVIDENCE_REGISTERED",entityType:"Claim",entityId:c.id,metadata:{evidenceId:evidence.id,contentType:p.data.contentType}}});
res.status(201).json(evidence);
});
app.post("/api/v1/claims/:id/appeals",auth,async(req,res)=>{
const p=z.object({reason:z.string().min(20).max(2000)}).safeParse(req.body);
if(!p.success)return res.status(400).json({error:"Appeal reason must contain 20-2000 characters"});
if(req.user!.role!=="POLICYHOLDER")return res.status(403).json({error:"Only the policyholder can submit an appeal"});
const c=await prisma.claim.findUnique({where:{id:req.params.id}});
if(!c||c.claimantId!==req.user!.id)return res.status(404).json({error:"Claim not found"});
if(c.status!=="REJECTED")return res.status(409).json({error:"Only rejected claims can be appealed"});
const changed=await prisma.claim.updateMany({where:{id:c.id,status:"REJECTED"},data:{status:"APPEALED"}});
if(!changed.count)return res.status(409).json({error:"Claim status changed; reload and retry"});
await prisma.auditEvent.create({data:{actorId:req.user!.id,action:"CLAIM_APPEALED",entityType:"Claim",entityId:c.id,metadata:{reason:p.data.reason}}});
res.json(await prisma.claim.findUnique({where:{id:c.id}}));
});
app.patch("/api/v1/claims/:id/decision",auth,roles("CLAIMS_OFFICER","UNDERWRITER","ADMIN"),async(req,res)=>{const p=z.object({decision:z.enum(["APPROVED","REJECTED"]),approvedAmount:z.number().positive().optional()}).safeParse(req.body);if(!p.success)return res.status(400).json({error:"Invalid decision"});const c=await prisma.claim.findUnique({where:{id:req.params.id}});if(!c)return res.status(404).json({error:"Claim not found"});if(!["SUBMITTED","IN_REVIEW","EVIDENCE_REQUIRED"].includes(c.status))return res.status(409).json({error:"Claim cannot transition from current state"});if(p.data.decision==="APPROVED"&&(!p.data.approvedAmount||p.data.approvedAmount>Number(c.requestedAmount)))return res.status(422).json({error:"Approved amount must not exceed requested amount"});const changed=await prisma.claim.updateMany({where:{id:c.id,status:c.status},data:{status:p.data.decision,approvedAmount:p.data.decision==="APPROVED"?p.data.approvedAmount:null}});if(!changed.count)return res.status(409).json({error:"Concurrent update; reload claim"});await prisma.auditEvent.create({data:{actorId:req.user!.id,action:"CLAIM_"+p.data.decision,entityType:"Claim",entityId:c.id,metadata:{approvedAmount:p.data.approvedAmount??null}}});res.json(await prisma.claim.findUnique({where:{id:c.id}}))});
app.post("/api/v1/claims/:id/settlements",auth,roles("FINANCE_OFFICER","ADMIN"),async(req,res)=>{const p=z.object({idempotencyKey:z.string().min(8)}).safeParse(req.body);if(!p.success)return res.status(400).json({error:"Idempotency key required"});const c=await prisma.claim.findUnique({where:{id:req.params.id}});if(!c)return res.status(404).json({error:"Claim not found"});if(c.status!=="APPROVED"||!c.approvedAmount)return res.status(409).json({error:"Only approved claims can be settled"});try{const s=await prisma.$transaction(async (tx: Prisma.TransactionClient)=>{const result=await tx.settlement.create({data:{claimId:c.id,idempotencyKey:p.data.idempotencyKey,amount:c.approvedAmount!,reference:"SET-"+Date.now()}});await tx.claim.update({where:{id:c.id},data:{status:"SETTLED"}});await tx.auditEvent.create({data:{actorId:req.user!.id,action:"CLAIM_SETTLED",entityType:"Claim",entityId:c.id,metadata:{settlementId:result.id,amount:String(result.amount)}}});return result});res.status(201).json(s)}catch{return res.status(409).json({error:"Already settled or duplicate idempotency key"})}});
app.get("/api/v1/audit",auth,roles("ADMIN"),async(_q,r)=>r.json(await prisma.auditEvent.findMany({orderBy:{createdAt:"desc"},take:100})));
app.use((_e:any,_q:any,r:any,_n:any)=>r.status(500).json({error:"Unexpected server error"}));
if(require.main===module)app.listen(Number(process.env.API_PORT||4005),()=>console.log("InsureCore API ready"));export default app;



