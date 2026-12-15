from decimal import Decimal,ROUND_HALF_UP
from fastapi import FastAPI,HTTPException
from pydantic import BaseModel,Field
from typing import List
app=FastAPI(title="InsureCore Premium & Claims Analytics",version="1.0.0")
class Premium(BaseModel):
 base_premium:Decimal=Field(gt=0,max_digits=12,decimal_places=2)
 coverage_factor:Decimal=Field(default=Decimal("1"),ge=Decimal(".5"),le=Decimal("3"))
 risk_loading:Decimal=Field(default=Decimal("0"),ge=0,le=Decimal("2"))
 discount:Decimal=Field(default=Decimal("0"),ge=0,le=Decimal(".5"))
 rule_version:str="2026.1"
@app.get("/health")
def health():return {"status":"ok","service":"insurecore-analytics"}
@app.post("/premium/calculate")
def calculate(p:Premium):
 value=p.base_premium*p.coverage_factor*(1+p.risk_loading)*(1-p.discount)
 return {"annual_premium":str(value.quantize(Decimal(".01"),rounding=ROUND_HALF_UP)),"currency":"INR","rule_version":p.rule_version,"disclaimer":"Illustrative calculation; not an underwriting decision."}
class Claim(BaseModel):
 status:str
 submitted_days_ago:int=Field(ge=0,le=3650)
 amount:Decimal=Field(ge=0)
class Batch(BaseModel):claims:List[Claim]
@app.post("/claims/analytics")
def analytics(b:Batch):
 if len(b.claims)>10000:raise HTTPException(413,"Maximum 10,000 records")
 opened=[c for c in b.claims if c.status not in ("SETTLED","REJECTED")]
 return {"total_claims":len(b.claims),"open_claims":len(opened),"average_open_age_days":round(sum(c.submitted_days_ago for c in opened)/len(opened),2) if opened else 0,"informational_only":True}
