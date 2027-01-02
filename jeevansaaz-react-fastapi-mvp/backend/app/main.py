import os, time, json, hmac, hashlib, base64, secrets, string, logging
from datetime import datetime, timezone
from typing import Any
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Header, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field

load_dotenv()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("jeevansaaz.whatsapp")
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip().lower()
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
JWT_SECRET = os.getenv("ADMIN_JWT_SECRET", "")
META_PHONE_NUMBER_ID = os.getenv("META_PHONE_NUMBER_ID", "").strip()
META_ACCESS_TOKEN = os.getenv("META_ACCESS_TOKEN", "").strip()
META_VERIFY_TOKEN = os.getenv("META_VERIFY_TOKEN", "").strip()
META_GRAPH_VERSION = os.getenv("META_GRAPH_VERSION", "v21.0").strip()
ADMIN_WHATSAPP_NUMBER = os.getenv("ADMIN_WHATSAPP_NUMBER", "").strip()
WHATSAPP_CUSTOMER_TEMPLATE = os.getenv("WHATSAPP_CUSTOMER_TEMPLATE", "booking_request_received").strip()
WHATSAPP_ADMIN_TEMPLATE = os.getenv("WHATSAPP_ADMIN_TEMPLATE", "new_booking_alert").strip()
WHATSAPP_CONFIRMED_TEMPLATE = os.getenv("WHATSAPP_CONFIRMED_TEMPLATE", "booking_confirmed").strip()
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "https://jeevansaaz-dev.pages.dev,https://jeevansaaz-web.mayank-kit2012.workers.dev,http://localhost:5173")

app = FastAPI(title="Jeevansaaz API", version="2.0.0", description="React + FastAPI booking API for Jeevansaaz")
configured_origins = [x.strip().rstrip("/") for x in FRONTEND_ORIGIN.split(",") if x.strip()]
allowed_origins = list(dict.fromkeys(configured_origins + [
    "https://jeevansaaz-dev.pages.dev",
    "https://jeevansaaz-web.mayank-kit2012.workers.dev",
    "http://localhost:5173",
]))
app.add_middleware(CORSMiddleware, allow_origins=allowed_origins, allow_credentials=True, allow_methods=["GET", "POST", "PATCH", "OPTIONS"], allow_headers=["Authorization", "Content-Type"])

class BookingCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=30)
    country: str = Field(min_length=2, max_length=80)
    service_id: str
    currency: str = Field(pattern="^(INR|USD)$")
    duration_minutes: int = Field(default=30, ge=15, le=240)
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
    if method in ("POST", "PATCH"): headers["Prefer"]="resolution=merge-duplicates,return=representation" if method == "POST" and path == "service_prices" else "return=representation"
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


async def send_whatsapp_template(to_number: str, template_name: str, parameters: list[str]) -> bool:
    """Send an approved WhatsApp Cloud API template and log safe delivery diagnostics."""
    missing = [name for name, value in (
        ("META_PHONE_NUMBER_ID", META_PHONE_NUMBER_ID),
        ("META_ACCESS_TOKEN", META_ACCESS_TOKEN),
        ("recipient number", to_number),
        ("template name", template_name),
    ) if not value]
    if missing:
        logger.warning("WhatsApp send skipped; missing configuration: %s", ", ".join(missing))
        return False
    recipient = "".join(ch for ch in to_number if ch.isdigit())
    if len(recipient) < 8:
        logger.warning("WhatsApp send skipped; recipient number format is invalid (digits=%s)", len(recipient))
        return False
    url=f"https://graph.facebook.com/{META_GRAPH_VERSION}/{META_PHONE_NUMBER_ID}/messages"
    body={"messaging_product":"whatsapp","to":recipient,"type":"template","template":{"name":template_name,"language":{"code":"en"},"components":[{"type":"body","parameters":[{"type":"text","text":str(v)[:500]} for v in parameters]}]}}
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response=await client.post(url,headers={"Authorization":f"Bearer {META_ACCESS_TOKEN}","Content-Type":"application/json"},json=body)
        if response.is_success:
            data=response.json()
            message_id=(data.get("messages") or [{}])[0].get("id", "unknown")
            logger.info("WhatsApp API accepted template '%s' for recipient ending %s; message_id=%s", template_name, recipient[-4:], message_id)
            return True
        # Meta error body contains diagnostic codes/messages, but never log request headers or access token.
        logger.error("WhatsApp API rejected template '%s' for recipient ending %s; status=%s; response=%s", template_name, recipient[-4:], response.status_code, response.text[:1500])
        return False
    except Exception as exc:
        logger.exception("WhatsApp request failed for template '%s' (recipient ending %s): %s", template_name, recipient[-4:], type(exc).__name__)
        return False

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
    prices=await sb("GET","service_prices",params={"select":"duration_minutes,currency,amount_minor,active","service_id":f"eq.{payload.service_id}","currency":f"eq.{payload.currency}","duration_minutes":f"eq.{payload.duration_minutes}","active":"eq.true"})
    if not prices: raise HTTPException(status_code=400,detail="No active price is configured for this service and currency.")
    price=prices[0]
    ref="JVS-"+"".join(secrets.choice(string.ascii_uppercase+string.digits) for _ in range(8))
    row={"service":service["name"],"duration_minutes":price["duration_minutes"],"currency":payload.currency,"amount_minor":price["amount_minor"],"customer_name":payload.customer_name.strip(),"email":str(payload.email).lower(),"phone":payload.phone.strip(),"preferred_date":payload.scheduled_at.date().isoformat(),"question":payload.notes,"status":"pending","payment_status":"unpaid"}
    created=await sb("POST","bookings",params={"select":"id,created_at"},body=row)
    booking_ref=f"JVS-{str(created[0].get('id', ''))[:8].upper()}" if created else ref
    date_text=payload.scheduled_at.astimezone(timezone.utc).strftime("%d %b %Y %H:%M UTC")
    # Notifications are best-effort: booking creation must not fail if Meta is not configured yet.
    await send_whatsapp_template(payload.phone,WHATSAPP_CUSTOMER_TEMPLATE,[row["customer_name"],service["name"],date_text,booking_ref])
    await send_whatsapp_template(ADMIN_WHATSAPP_NUMBER,WHATSAPP_ADMIN_TEMPLATE,[row["customer_name"],service["name"],date_text,booking_ref])
    return {"reference":booking_ref,"customer_name":row["customer_name"],"service_name":service["name"],"currency":row["currency"],"amount_minor":row["amount_minor"],"scheduled_at_utc":payload.scheduled_at.astimezone(timezone.utc).isoformat(),"customer_timezone":payload.customer_timezone,"status":"pending","payment_status":"unpaid","message":"Booking request received. Our team will contact you to confirm availability, then share a secure payment link.","payment_mode":"manual_until_gateway_enabled","database_booking_id":created[0].get("id") if created else None}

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
    existing=await sb("GET","bookings",params={"id":f"eq.{booking_id}","select":"id,customer_name,phone,service,preferred_date","limit":"1"})
    if not existing: raise HTTPException(status_code=404,detail="Booking not found.")
    rows=await sb("PATCH",f"bookings",params={"id":f"eq.{booking_id}","select":"id,status"},body={"status":payload.status})
    if payload.status=="confirmed":
        b=existing[0]
        await send_whatsapp_template(b.get("phone", ""),WHATSAPP_CONFIRMED_TEMPLATE,[b.get("customer_name", "Customer"),b.get("service", "Personal reading"),str(b.get("preferred_date", ""))])
    return rows[0]


# Admin management APIs: services, pricing, availability and business settings.
class ServicePayload(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    slug: str = Field(min_length=2, max_length=140, pattern=r"^[a-z0-9-]+$")
    description: str = Field(default="", max_length=2000)
    active: bool = True

class PricePayload(BaseModel):
    duration_minutes: int = Field(ge=15, le=240)
    currency: str = Field(pattern="^(INR|USD)$")
    amount_minor: int = Field(ge=1)
    active: bool = True

class SlotPayload(BaseModel):
    starts_at: datetime
    ends_at: datetime
    timezone: str = Field(min_length=2, max_length=80)
    is_available: bool = True

class SettingsPayload(BaseModel):
    whatsapp_number: str = Field(min_length=7, max_length=30)
    business_email: str | None = Field(default=None, max_length=254)

@app.get("/api/admin/overview")
async def admin_overview(_: str=Depends(admin_required)):
    bookings=await sb("GET","bookings",params={"select":"id,status,payment_status,amount_minor,currency","limit":"1000"})
    services=await sb("GET","services",params={"select":"id,active"})
    slots=await sb("GET","availability_slots",params={"select":"id,is_available","is_available":"eq.true"})
    return {"total_bookings":len(bookings),"pending_bookings":sum(1 for x in bookings if x.get("status")=="pending"),"paid_bookings":sum(1 for x in bookings if x.get("payment_status")=="paid"),"active_services":sum(1 for x in services if x.get("active")),"available_slots":len(slots)}

@app.get("/api/admin/services")
async def admin_services(_: str=Depends(admin_required)):
    services=await sb("GET","services",params={"select":"id,slug,name,description,active,created_at","order":"created_at.asc"})
    prices=await sb("GET","service_prices",params={"select":"id,service_id,duration_minutes,currency,amount_minor,active"})
    for service in services:
        service["prices"]=[x for x in prices if x["service_id"]==service["id"]]
    return services

@app.post("/api/admin/services",status_code=201)
async def create_service(payload: ServicePayload,_: str=Depends(admin_required)):
    rows=await sb("POST","services",params={"select":"id,slug,name,description,active"},body=payload.model_dump())
    if not rows: raise HTTPException(status_code=502,detail="Service was not created.")
    return rows[0]

@app.patch("/api/admin/services/{service_id}")
async def edit_service(service_id: str,payload: ServicePayload,_: str=Depends(admin_required)):
    rows=await sb("PATCH","services",params={"id":f"eq.{service_id}","select":"id,slug,name,description,active"},body=payload.model_dump())
    if not rows: raise HTTPException(status_code=404,detail="Service not found.")
    return rows[0]

@app.post("/api/admin/services/{service_id}/prices",status_code=201)
async def save_service_price(service_id: str,payload: PricePayload,_: str=Depends(admin_required)):
    service=await sb("GET","services",params={"select":"id","id":f"eq.{service_id}","limit":"1"})
    if not service: raise HTTPException(status_code=404,detail="Service not found.")
    body={"service_id":service_id,**payload.model_dump()}
    existing=await sb("GET","service_prices",params={"select":"id","service_id":f"eq.{service_id}","duration_minutes":f"eq.{payload.duration_minutes}","currency":f"eq.{payload.currency}","limit":"1"})
    if existing:
        rows=await sb("PATCH","service_prices",params={"id":f"eq.{existing[0]['id']}","select":"id,service_id,duration_minutes,currency,amount_minor,active"},body=payload.model_dump())
    else:
        rows=await sb("POST","service_prices",params={"select":"id,service_id,duration_minutes,currency,amount_minor,active"},body=body)
    return rows[0] if rows else {"saved":True}

@app.get("/api/admin/slots")
async def admin_slots(_: str=Depends(admin_required)):
    return await sb("GET","availability_slots",params={"select":"id,starts_at,ends_at,timezone,is_available","order":"starts_at.asc","limit":"300"})

@app.post("/api/admin/slots",status_code=201)
async def create_slot(payload: SlotPayload,_: str=Depends(admin_required)):
    if payload.ends_at <= payload.starts_at: raise HTTPException(status_code=400,detail="End time must be after start time.")
    rows=await sb("POST","availability_slots",params={"select":"id,starts_at,ends_at,timezone,is_available"},body={**payload.model_dump(),"starts_at":payload.starts_at.isoformat(),"ends_at":payload.ends_at.isoformat()})
    return rows[0] if rows else {"created":True}

@app.patch("/api/admin/slots/{slot_id}")
async def update_slot(slot_id: str,payload: dict,_: str=Depends(admin_required)):
    allowed={k:v for k,v in payload.items() if k in {"is_available"}}
    if not allowed: raise HTTPException(status_code=400,detail="No supported slot changes supplied.")
    rows=await sb("PATCH","availability_slots",params={"id":f"eq.{slot_id}","select":"id,is_available"},body=allowed)
    if not rows: raise HTTPException(status_code=404,detail="Slot not found.")
    return rows[0]

@app.get("/api/admin/settings")
def admin_settings(_: str=Depends(admin_required)):
    return {"whatsapp_number":os.getenv("WHATSAPP_NUMBER","+917428452286"),"business_email":os.getenv("BUSINESS_EMAIL","")}

@app.get("/api/whatsapp/webhook")
async def whatsapp_webhook_verify(hub_mode: str | None = Query(default=None, alias="hub.mode"), hub_verify_token: str | None = Query(default=None, alias="hub.verify_token"), hub_challenge: str | None = Query(default=None, alias="hub.challenge")):
    # Meta sends hub.mode, hub.verify_token and hub.challenge; aliases are supported below.
    if hub_mode == "subscribe" and META_VERIFY_TOKEN and hmac.compare_digest(hub_verify_token or "", META_VERIFY_TOKEN):
        return int(hub_challenge or "0")
    raise HTTPException(status_code=403,detail="WhatsApp webhook verification failed.")

@app.post("/api/whatsapp/webhook")
async def whatsapp_webhook(payload: dict[str, Any]):
    # Delivery/read/payment events can be extended here; acknowledge Meta promptly.
    return {"received": True}
