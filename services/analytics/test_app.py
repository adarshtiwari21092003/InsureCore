from fastapi.testclient import TestClient
from app import app
c=TestClient(app)
def test_health():assert c.get("/health").json()["status"]=="ok"
def test_decimal():assert c.post("/premium/calculate",json={"base_premium":"1000.00","coverage_factor":"1.2","risk_loading":"0.1","discount":"0.05"}).json()["annual_premium"]=="1254.00"
def test_invalid():assert c.post("/premium/calculate",json={"base_premium":"-5"}).status_code==422
def test_analytics():assert c.post("/claims/analytics",json={"claims":[{"status":"IN_REVIEW","submitted_days_ago":4,"amount":"50"}]}).json()["open_claims"]==1
