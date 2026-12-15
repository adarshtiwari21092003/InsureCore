import "dotenv/config";
import {PrismaClient,Role} from "@prisma/client";import bcrypt from "bcryptjs";const db=new PrismaClient();
async function main(){const hash=await bcrypt.hash("1234567890",12);await db.user.upsert({where:{email:"admin@gmail.com"},update:{},create:{name:"Alex Morgan",email:"admin@gmail.com",passwordHash:hash,role:Role.ADMIN}});for(const p of [["HEALTH-PLUS","Health Plus","Health cover",12500,500000,10000],["MOTOR-SECURE","Motor Secure","Motor protection",8200,800000,5000],["HOME-PROTECT","Home Protect","Home protection",6400,1200000,15000]] as const)await db.product.upsert({where:{code:p[0]},update:{},create:{code:p[0],name:p[1],description:p[2],basePremium:p[3],coverageLimit:p[4],deductible:p[5]}})}
main().finally(()=>db.$disconnect());


