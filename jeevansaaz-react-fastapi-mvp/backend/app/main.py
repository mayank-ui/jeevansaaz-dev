import os, time, json, hmac, hashlib, base64, secrets, string
from datetime import datetime, timezone
from typing import Any
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field

load_dotenv()
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip().lower()
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
JWT_SECRET = os.getenv("ADMIN_JWT_SECRET", "")
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

app = FastAPI(title="Jeevansaaz API", version="2.0.0", description="React + FastAPI booking API for Jeevansaaz")
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in FRONTEND_ORIGIN.split(",") if x.strip()] or ["http://localhost:5173"], allow_credentials=True, allow_methods=["GET", "POST", "PATCH", "OPTIONS"], allow_headers=["Authorization", "Content-Type"])

class BookingCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=30)
    country: str = Field(min_length=2, max_length=80)
    service_id: str
    currency: str = Field(pattern="^(INR|USD)$")
    scheduled_at: datetime
    customer_timezone: str = Field(min_length=2, max_length=80)
    notes: str | None = Field(default=None, max_length=2000)
    consent: bool

class LoginPayload(BaseModel):
    email: EmailStr
    password: str

class StatusPayload(BaseModel):
    status: str = Field(pattern="^(pending|confirmed|cancelled|completed)$")

async def sb(method: str, path: str, *, params=None, body=None):
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise HTTPException(status_code=503, detail="Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the API host environment.")
    headers={"apikey":SUPABASE_KEY,"Authorization":f"Bearer {SUPABASE_KEY}","Content-Type":"application/json","Accept":"application/json"}
    if method in ("POST", "PATCH"): headers["Prefer"]="return=representation"
    async with httpx.AsyncClient(timeout=20) as client:
        r=await client.request(method, f"{SUPABASE_URL}/rest/v1/{path}", headers=headers, params=params, json=body)
    if r.status_code >= 400:
        # Do not expose keys or full provider response to the public caller.
        raise HTTPException(status_code=502, detail=f"Database request failed ({r.status_code}). Check table permissions and schema.")
    if not r.content: return []
    return r.json()

def b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def make_token(email: str) -> str:
    if len(JWT_SECRET) < 32: raise HTTPException(status_code=503, detail="ADMIN_JWT_SECRET must contain at least 32 characters.")
    head=b64(b'{"alg":"HS256","typ":"JWT"}')
    payload=b64(json.dumps({"sub":email,"exp":int(time.time())+8*3600},separators=(",",":")).encode())
    signing=f"{head}.{payload}"
    sig=b64(hmac.new(JWT_SECRET.encode(),signing.encode(),hashlib.sha256).digest())
    return f"{signing}.{sig}"

def admin_required(authorization: str | None = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Admin login required")
    try:
        token=authorization[7:]; head,payload,sig=token.split("."); signing=f"{head}.{payload}"
        expected=b64(hmac.new(JWT_SECRET.encode(),signing.encode(),hashlib.sha256).digest())
        claims=json.loads(base64.urlsafe_b64decode(payload+"="*(-len(payload)%4)))
        if len(JWT_SECRET)<32 or not hmac.compare_digest(sig,expected) or claims.get("exp",0)<time.time() or claims.get("sub")!=ADMIN_EMAIL: raise ValueError()
    except Exception: raise HTTPException(status_code=401, detail="Session expired or invalid. Please sign in again.")
    return ADMIN_EMAIL

@app.get("/health")
async def health():
    configured=bool(SUPABASE_URL and SUPABASE_KEY)
    return {"status":"ok","service":"jeevansaaz-api","database_configured":configured}

@app.get("/api/services")
async def list_services():
    services=await sb("GET","services",params={"select":"id,slug,name,description,active","active":"eq.true","order":"created_at.asc"})
    if not services: return []
    prices=await sb("GET","service_prices",params={"select":"service_id,duration_minutes,currency,amount_minor,active","active":"eq.true"})
    result=[]
    for s in services:
        ps=[p for p in prices if p["service_id"]==s["id"]]
        by_currency={}
        for p in ps:
            by_currency.setdefault(p["currency"],{})[str(p["duration_minutes"])]=p["amount_minor"]
        durations=sorted({p["duration_minutes"] for p in ps})
        result.append({"id":s["id"],"name":s["name"],"category":"Spiritual Guidance","description":s.get("description") or "Personal spiritual guidance session.","duration_minutes":durations[0] if durations else 30,"durations":durations,"prices_minor":{cur: vals.get(str(durations[0]), next(iter(vals.values()))) for cur,vals in by_currency.items()} if durations else {},"prices_by_duration":by_currency,"featured":len(result)<3})
    return result

@app.post("/api/bookings",status_code=201)
async def create_booking(payload: BookingCreate):
    if not payload.consent: raise HTTPException(status_code=400,detail="Please accept the booking and privacy terms.")
    if payload.scheduled_at.tzinfo is None: raise HTTPException(status_code=400,detail="Appointment time must include a timezone offset.")
    service_rows=await sb("GET","services",params={"select":"id,name,active","id":f"eq.{payload.service_id}","limit":"1"})
    if not service_rows or not service_rows[0].get("active"): raise HTTPException(status_code=404,detail="Service not found or inactive.")
    service=service_rows[0]
    prices=await sb("GET","service_prices",params={"select":"duration_minutes,currency,amount_minor,active","service_id":f"eq.{payload.service_id}","currency":f"eq.{payload.currency}","active":"eq.true"})
    if not prices: raise HTTPException(status_code=400,detail="No active price is configured for this service and currency.")
    # MVP uses the first active duration/price; the UI will show the configured primary duration.
    price=prices[0]
    ref="JVS-"+"".join(secrets.choice(string.ascii_uppercase+string.digits) for _ in range(8))
    row={"service":service["name"],"duration_minutes":price["duration_minutes"],"currency":payload.currency,"amount_minor":price["amount_minor"],"customer_name":payload.customer_name.strip(),"email":str(payload.email).lower(),"phone":payload.phone.strip(),"preferred_date":payload.scheduled_at.date().isoformat(),"question":payload.notes,"status":"pending","payment_status":"unpaid"}
    created=await sb("POST","bookings",params={"select":"id,created_at"},body=row)
    return {"reference":f"JVS-{str(created[0].get('id', ''))[:8].upper()}" if created else ref,"customer_name":row["customer_name"],"service_name":service["name"],"currency":row["currency"],"amount_minor":row["amount_minor"],"scheduled_at_utc":payload.scheduled_at.astimezone(timezone.utc).isoformat(),"customer_timezone":payload.customer_timezone,"status":"pending","payment_status":"unpaid","message":"Booking request received. Our team will contact you to confirm availability.","payment_mode":"not_configured","database_booking_id":created[0].get("id") if created else None}

@app.post("/api/admin/login")
def admin_login(payload: LoginPayload):
    if not ADMIN_EMAIL or not ADMIN_PASSWORD: raise HTTPException(status_code=503,detail="Admin credentials are not configured on the API host.")
    if not hmac.compare_digest(payload.email.lower(),ADMIN_EMAIL) or not hmac.compare_digest(payload.password,ADMIN_PASSWORD):
        raise HTTPException(status_code=401,detail="Incorrect email or password.")
    return {"access_token":make_token(ADMIN_EMAIL),"token_type":"bearer","expires_in":28800,"email":ADMIN_EMAIL}

@app.get("/api/admin/bookings")
async def admin_bookings(_: str=Depends(admin_required)):
    rows=await sb("GET","bookings",params={"select":"id,customer_name,email,phone,service,currency,amount_minor,preferred_date,status,payment_status,created_at","order":"created_at.desc","limit":"200"})
    return [{"reference":f"JVS-{str(x['id'])[:8].upper()}","customer_name":x["customer_name"],"email":x["email"],"phone":x.get("phone",""),"service_name":x["service"],"currency":x["currency"],"amount_minor":x.get("amount_minor") or 0,"scheduled_at_utc":x["preferred_date"],"customer_timezone":"Customer local time","status":x["status"],"payment_status":x["payment_status"],"created_at":x["created_at"],"id":x["id"]} for x in rows]

@app.patch("/api/admin/bookings/{booking_id}")
async def update_booking(booking_id: str,payload: StatusPayload,_: str=Depends(admin_required)):
    rows=await sb("PATCH",f"bookings",params={"id":f"eq.{booking_id}","select":"id,status"},body={"status":payload.status})
    if not rows: raise HTTPException(status_code=404,detail="Booking not found.")
    return rows[0]
