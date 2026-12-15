import {Request,Response,NextFunction} from "express";import jwt from "jsonwebtoken";
declare global{namespace Express{interface Request{user?:{id:string;role:string}}}}
export function auth(req:Request,res:Response,next:NextFunction){const token=req.headers.authorization?.replace(/^Bearer /,"");if(!token)return res.status(401).json({error:"Authentication required"});try{req.user=jwt.verify(token,process.env.JWT_SECRET||"local-only-secret") as any;next()}catch{return res.status(401).json({error:"Invalid or expired token"})}}
export function roles(...r:string[]){return(req:Request,res:Response,next:NextFunction)=>req.user&&r.includes(req.user.role)?next():res.status(403).json({error:"Insufficient permissions"})}
