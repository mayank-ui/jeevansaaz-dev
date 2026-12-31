import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Sparkles, MoonStar, Heart, Compass, Sun, Menu, X, Globe2, ShieldCheck, Clock3, CheckCircle2 } from 'lucide-react'

type Service = { id: string; name: string; category: string; description: string; duration_minutes: number; prices_minor: Record<string, number>; featured?: boolean }
type BookingResult = { reference: string; service_name: string; currency: string; amount_minor: number; message: string; payment_mode: string }
const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const fallbackServices: Service[] = [
 {id:'tarot-love',name:'Love & Relationship Reading',category:'Tarot',description:'Explore relationship patterns, communication and possible next steps with a reflective tarot session.',duration_minutes:30,prices_minor:{INR:99900,USD:2900,GBP:2400,EUR:2700},featured:true},
 {id:'tarot-career',name:'Career & Purpose Reading',category:'Tarot',description:'A focused reading to reflect on career choices, strengths and upcoming decisions.',duration_minutes:30,prices_minor:{INR:99900,USD:2900,GBP:2400,EUR:2700},featured:true},
 {id:'tarot-life',name:'Personal Life Reading',category:'Tarot',description:'A broader session for reflection, clarity and personal direction.',duration_minutes:45,prices_minor:{INR:149900,USD:3900,GBP:3200,EUR:3600},featured:true},
 {id:'numerology',name:'Numerology Insight',category:'Numerology',description:'Explore traditional numerology themes based on the details you choose to share.',duration_minutes:30,prices_minor:{INR:119900,USD:3500,GBP:2900,EUR:3200}},
 {id:'astrology',name:'Astrology Consultation',category:'Astrology',description:'A one-to-one conversation about traditional astrological interpretations.',duration_minutes:45,prices_minor:{INR:179900,USD:4900,GBP:4000,EUR:4500}},
 {id:'meditation',name:'Guided Meditation Session',category:'Spiritual Wellness',description:'A guided mindfulness session to support relaxation and self-reflection.',duration_minutes:30,prices_minor:{INR:79900,USD:2500,GBP:2000,EUR:2300}}
]
const currencySymbols: Record<string,string> = {INR:'₹',USD:'$',GBP:'£',EUR:'€'}
const money = (minor:number,currency:string) => `${currencySymbols[currency] || currency+' '}${(minor/100).toFixed(2)}`
function App() {
 const [services,setServices] = useState<Service[]>(fallbackServices)
 const [currency,setCurrency] = useState('INR')
 const [menu,setMenu] = useState(false)
 const [selected,setSelected] = useState<Service | null>(null)
 const [result,setResult] = useState<BookingResult | null>(null)
 const [busy,setBusy] = useState(false)
 const [error,setError] = useState('')
 const [activeTab,setActiveTab] = useState<'customer'|'admin'>('customer')
 const [picked,setPicked] = useState<number[]>([])
 const [dailyRevealed,setDailyRevealed] = useState(false)
 const [adminBookings,setAdminBookings] = useState<BookingResult[]>([])
 const [adminNotice,setAdminNotice] = useState('')
 const [adminEmail,setAdminEmail] = useState('')
 const [adminPassword,setAdminPassword] = useState('')
 const [adminToken,setAdminToken] = useState(sessionStorage.getItem('jvs_admin_token') || '')
 const [adminIdentity,setAdminIdentity] = useState('')
 const [adminBusy,setAdminBusy] = useState(false)
 const [adminRecords,setAdminRecords] = useState<any[]>([])
 const [form,setForm] = useState({name:'',email:'',phone:'',country:'India',date:'',time:'',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',notes:'',consent:false})
 useEffect(()=>{fetch(`${API}/api/services`).then(r=>r.ok?r.json():Promise.reject()).then(setServices).catch(()=>{})},[])
 const categories = useMemo(()=>Array.from(new Set(services.map(s=>s.category))),[services])
 const openBooking = (s:Service) => {setSelected(s);setResult(null);setError('');setForm(f=>({...f,date:'',time:''}));document.getElementById('booking')?.scrollIntoView({behavior:'smooth'})}
 const submit = async (e:React.FormEvent) => {
  e.preventDefault(); if(!selected) return
  setBusy(true);setError('')
  try {
   const local = new Date(`${form.date}T${form.time}:00`)
   if(Number.isNaN(local.getTime())) throw new Error('Please select a valid appointment date and time.')
   const response = await fetch(`${API}/api/bookings`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customer_name:form.name,email:form.email,phone:form.phone,country:form.country,service_id:selected.id,currency,scheduled_at:local.toISOString(),customer_timezone:form.timezone,notes:form.notes,consent:form.consent})})
   const data = await response.json()
   if(!response.ok) throw new Error(data.detail || 'Could not submit booking. Please try again.')
   setResult(data)
  } catch(err) { setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.') }
  finally {setBusy(false)}
 }
 const adminLogin = async (e:React.FormEvent) => {
  e.preventDefault(); setAdminBusy(true); setAdminNotice('')
  try {
   const r = await fetch(`${API}/api/admin/login`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:adminEmail,password:adminPassword})})
   const d = await r.json(); if(!r.ok) throw new Error(d.detail || 'Login failed')
   sessionStorage.setItem('jvs_admin_token', d.access_token); setAdminToken(d.access_token); setAdminIdentity(d.email); setAdminPassword('')
   const list = await fetch(`${API}/api/admin/bookings`, {headers:{Authorization:`Bearer ${d.access_token}`}})
   const rows = await list.json(); if(!list.ok) throw new Error(rows.detail || 'Could not load bookings')
   setAdminRecords(rows); setAdminNotice('Secure admin session started.')
  } catch(err) { setAdminNotice(err instanceof Error ? err.message : 'Unable to sign in') } finally { setAdminBusy(false) }
 }
 const loadAdminBookings = async (token = adminToken) => {
  setAdminBusy(true); setAdminNotice('')
  try { const r = await fetch(`${API}/api/admin/bookings`, {headers:{Authorization:`Bearer ${token}`}}); const d = await r.json(); if(!r.ok) throw new Error(d.detail || 'Session expired') ; setAdminRecords(d) }
  catch(err) { sessionStorage.removeItem('jvs_admin_token'); setAdminToken(''); setAdminIdentity(''); setAdminRecords([]); setAdminNotice(err instanceof Error ? err.message : 'Please sign in again') }
  finally { setAdminBusy(false) }
 }
 const adminLogout = () => { sessionStorage.removeItem('jvs_admin_token'); setAdminToken(''); setAdminIdentity(''); setAdminRecords([]); setAdminNotice('You have been logged out.') }
 useEffect(()=>{ if(adminToken) loadAdminBookings(adminToken) },[])
 const price = (s:Service) => s.prices_minor[currency] ?? s.prices_minor.INR
 return <div className="app-shell">
  <header className="topbar"><a className="brand" href="#home"><span className="brand-mark brand-lotus">✿</span><span>Jeevansaaz<small>SPIRITUAL GUIDANCE</small></span></a>
   <nav className={menu?'nav open':'nav'}><a href="#services" onClick={()=>setMenu(false)}>Services</a><a href="#daily" onClick={()=>setMenu(false)}>Daily card</a><a href="#interactive" onClick={()=>setMenu(false)}>Pick a card</a><a href="#admin" onClick={()=>setMenu(false)}>Workspace</a><a href="#journey" onClick={()=>setMenu(false)}>Our approach</a><a href="#about" onClick={()=>setMenu(false)}>About</a><a href="#faq" onClick={()=>setMenu(false)}>FAQ</a><a className="nav-cta" href="#services" onClick={()=>setMenu(false)}>Explore readings <ArrowRight size={15}/></a></nav>
   <div className="top-actions"><Globe2 size={16}/><select aria-label="Currency" value={currency} onChange={e=>setCurrency(e.target.value)}><option value="INR">INR ₹</option><option value="USD">USD $</option><option value="GBP">GBP £</option><option value="EUR">EUR €</option></select><button className="menu-btn" onClick={()=>setMenu(!menu)} aria-label="Toggle menu">{menu?<X/>:<Menu/>}</button></div>
  </header>
  <main>
   <section className="hero divine-hero approved-hero" id="home">
    <img className="temple-arch-photo" src="/images/temple-arch.webp" alt="Traditional Indian temple arch"/><div className="approved-hero-copy">
     <div className="devotional-mantra">✧ &nbsp; ॥ श्री राम ॥ &nbsp; ✧</div>
     <h1>Jeevansaaz</h1>
     <p className="hero-subtitle">Spiritual Guidance by<br/><strong>Dr. Shalini Dixit</strong></p>
     <div className="hero-divider"><span>✿</span></div>
     <p className="hero-text">With the divine blessings of Lord Hanuman, receive clarity, strength and direction for your life’s journey.</p>
     <div className="hero-buttons"><a className="primary-btn" href="#booking">▦ &nbsp; Book a Reading</a><a className="text-btn" href="#services">Explore Services</a></div>
    </div>
    <div className="approved-hero-photo">
     <div className="hanuman-watermark" aria-hidden="true">ॐ</div>
     <img src="/images/tarot-reading.webp" alt="Dr. Shalini Dixit offering a tarot reading"/>
     <div className="hero-photo-caption"><strong>Dr. Shalini Dixit</strong><span>TAROT · ASTROLOGY · SPIRITUAL GUIDANCE</span></div>
    </div>
    <img className="sacred-still-life approved-sacred-still-life" src="/images/sacred-gada-khadau.webp" alt="Ornately carved golden gada and traditional wooden khadau"/>
    <img className="bell-ram-art" src="/images/bell-ram-motif.webp" alt="Golden temple bell and Shri Ram devotional motif"/>
    <div className="hero-bell" aria-hidden="true">♧</div>
    <div className="approved-hero-bottom"><span>FAITH</span><i></i><span>REFLECTION</span><i></i><span>CLARITY</span></div>
   </section>
   <section className="featured-services-strip" aria-label="Featured spiritual services">
    <div className="featured-title"><span>✧</span><h2>Our Divine Services</h2><span>✧</span></div>
    <div className="featured-service-grid">
     <a href="#services"><span className="featured-icon">♧</span><span><strong>Tarot Reading</strong><small>Clarity for relationships, career and life decisions</small></span><b>›</b></a>
     <a href="#services"><span className="featured-icon">☼</span><span><strong>Astrology Guidance</strong><small>Insights through traditional astrological perspectives</small></span><b>›</b></a>
     <a href="#services"><span className="featured-icon">✧</span><span><strong>Life Guidance</strong><small>Find perspective for your next steps</small></span><b>›</b></a>
     <a href="#services"><span className="featured-icon">❋</span><span><strong>Spiritual Wellness</strong><small>Make space for calm, reflection and balance</small></span><b>›</b></a>
    </div>
   </section>
   <section className="daily section-wrap" id="daily"><div className="daily-copy"><p className="eyebrow">A MOMENT OF REFLECTION</p><h2>Your card for <em>today.</em></h2><p>Pause, set an intention and reveal a card as a prompt for self-reflection. This is an interactive experience, not a prediction.</p><button className="primary-btn" onClick={()=>setDailyRevealed(!dailyRevealed)}>{dailyRevealed?'Hide today’s card':'Reveal today’s card'} <Sparkles size={16}/></button></div><div className="daily-card-wrap"><button className={'daily-card '+(dailyRevealed?'revealed':'')} onClick={()=>setDailyRevealed(!dailyRevealed)} aria-label="Reveal daily tarot card"><span className="daily-card-stars">✧　✦　✧</span><span className="daily-card-symbol">{dailyRevealed?'☼':'✧'}</span><strong>{dailyRevealed?'THE SUN':'JEEVANSAaz'}</strong><small>{dailyRevealed?'Joy · Clarity · Renewal':'TAP TO REVEAL'}</small></button>{dailyRevealed&&<p className="daily-meaning">Reflection: Notice what gives you energy today, and make room for a small moment of joy.</p>}</div></section>
   <section className="intro section-wrap"><div className="intro-icon"><Sparkles/></div><div><p className="eyebrow">WELCOME TO JEEVANSAaz</p><h2>Guidance that meets you<br/>where you are.</h2><p className="intro-byline">Personal sessions by <strong>Dr. Shalini Dixit</strong></p></div><p className="intro-body">Whether you are seeking perspective in love, direction in your career or a quieter connection with yourself, begin with an open mind and a question that matters to you.</p></section>
   <section className="reader-feature section-wrap" aria-label="Meet your spiritual guide"><div className="reader-photo"><img src="/images/tarot-reading.webp" alt="Dr. Shalini Dixit during a tarot reading session"/><span className="photo-label">A PERSONAL, THOUGHTFUL SESSION</span></div><div className="reader-feature-copy"><p className="eyebrow">YOUR GUIDE ON THIS JOURNEY</p><h2>Thoughtful readings.<br/><em>A personal connection.</em></h2><p>Every session is personally offered by Dr. Shalini Dixit in a respectful, welcoming space. Explore tarot and spiritual practices as tools for reflection, perspective and self-discovery.</p><div className="reader-signoff"><span className="mini-symbol">✧</span><span><strong>Dr. Shalini Dixit</strong><small>Jeevansaaz · Spiritual Guidance</small></span></div></div></section>
   <section className="services section-wrap" id="services"><div className="section-heading"><div><p className="eyebrow">✧ GUIDED WITH FAITH & WISDOM ✧</p><h2>Our Divine <em>Services.</em></h2></div><p>Choose the kind of guidance that feels right for this moment in your journey.</p></div>
    <div className="service-grid">{services.map((s,i)=><article className="service-card" key={s.id}><div className={`service-symbol symbol-${i%3}`}>{s.category==='Tarot'?<MoonStar/>:s.category==='Astrology'?<Sun/>:s.category==='Numerology'?<Compass/>:<Heart/>}</div><div className="service-meta"><span>{s.category}</span><span><Clock3 size={13}/>{s.duration_minutes} min</span></div><h3>{s.name}</h3><p>{s.description}</p><div className="service-bottom"><strong>{money(price(s),currency)}</strong><button onClick={()=>openBooking(s)}>Book a session <ArrowRight size={15}/></button></div></article>)}</div>
    <p className="currency-note">Prices are illustrative launch prices and may vary by region. Final checkout currency and taxes will be confirmed before payment.</p>
   </section>
   <section className="interactive section-wrap" id="interactive"><div className="section-heading"><div><p className="eyebrow">EXPLORE THE CARDS</p><h2>A little <em>self-discovery.</em></h2></div><p>Choose one card for a quick prompt, or three cards for a past, present and possibility spread.</p></div><div className="pick-layout"><div className="pick-copy"><h3>Pick a card</h3><p>Hold a question in mind and select one of the cards. Your selection reveals a reflection prompt.</p><div className="pick-cards">{[0,1,2].map(n=><button key={n} className={'pick-card '+(picked.includes(n)?'picked':'')} onClick={()=>setPicked([n])}><span>✧</span><b>{picked.includes(n)?['THE STAR','THE HERMIT','STRENGTH'][n]:'✦'}</b><small>{picked.includes(n)?['Hope & renewal','Inner wisdom','Courage & patience'][n]:'CHOOSE'}</small></button>)}</div>{picked.length>0&&<p className="pick-result"><strong>Your reflection:</strong> {['Allow hope to guide one small step forward.','Create quiet space to hear your own wisdom.','Meet today with patience and gentle courage.'][picked[0]]}</p>}</div><div className="spread-copy"><h3>Three-card spread</h3><p>Explore a simple reflective spread: what shaped you, where you are, and what you might consider next.</p><div className="spread-cards">{['PAST','PRESENT','POSSIBILITY'].map((label,i)=><button key={label} className="spread-card" onClick={()=>setPicked([0,1,2])}><span>{picked.length===3?['THE MOON','JUSTICE','THE WORLD'][i]:'✧'}</span><small>{label}</small></button>)}</div>{picked.length===3&&<p className="pick-result">Your spread is ready: reflect on what you are carrying, what is true now, and which possibility feels aligned with your values.</p>}</div></div></section>
   <section className="journey" id="journey"><div className="section-wrap"><div className="section-heading light"><div><p className="eyebrow">A SIMPLE, THOUGHTFUL PROCESS</p><h2>Your journey, <em>your pace.</em></h2></div><p>From choosing a session to connecting with your reader, we keep the experience clear and personal.</p></div><div className="steps"><div className="step"><b>01</b><Sparkles/><h3>Choose your focus</h3><p>Select a session that reflects what you would like to explore.</p></div><div className="step"><b>02</b><Clock3/><h3>Request a time</h3><p>Share your preferred date, time and local time zone.</p></div><div className="step"><b>03</b><Heart/><h3>Connect & reflect</h3><p>Your session details are confirmed by our team before you meet.</p></div></div></div></section>
   <section className="about section-wrap" id="about"><div className="about-art about-photo"><img src="/images/shalini-aarti.webp" alt="Dr. Shalini Dixit holding aarti diya"/><div className="about-photo-note">Faith · Intention · Inner strength</div><img className="about-gada" src="/ornaments/gada.svg" alt="" aria-hidden="true"/><img className="about-khadau" src="/ornaments/khadau.svg" alt="" aria-hidden="true"/></div><div className="about-copy"><p className="eyebrow">THE MEANING BEHIND THE NAME</p><h2>Life is a journey.<br/><em>Let’s find its rhythm.</em></h2><p>Jeevansaaz brings together traditional practices and reflective conversations to create a welcoming space for self-discovery. Guided by faith and inspired by the values of compassion, courage and dharma, Dr. Shalini Dixit welcomes every seeker with respect.</p><div className="values"><span><CheckCircle2/> Respectful & non-judgmental</span><span><CheckCircle2/> Personal and thoughtful</span><span><CheckCircle2/> Your choices always come first</span></div></div></section>
   <section className="booking-section" id="booking"><div className="section-wrap booking-wrap"><div><p className="eyebrow">TAKE THE FIRST STEP</p><h2>Make space for <em>clarity.</em></h2><p className="booking-lead">Send a session request. Our team will confirm availability and share the next steps with you.</p><div className="booking-note"><ShieldCheck/> Your details are used only to respond to this booking request.</div></div>
    <div className="booking-panel">{result?<div className="success"><div className="success-icon"><CheckCircle2/></div><p className="eyebrow">REQUEST RECEIVED</p><h3>Thank you for choosing Jeevansaaz.</h3><p>{result.message}</p><div className="reference">Booking reference <strong>{result.reference}</strong></div><p className="small-muted">Payment is not collected in this demo build. Our team can confirm availability before payment is enabled.</p><button className="primary-btn" onClick={()=>{setResult(null);setSelected(null)}}>Done <ArrowRight size={16}/></button></div>:<form onSubmit={submit}><div className="form-head"><div><span className="eyebrow">BOOK A SESSION</span><h3>{selected?selected.name:'Choose a session'}</h3></div>{selected&&<button type="button" className="clear-btn" onClick={()=>setSelected(null)}>Change</button>}</div>{!selected&&<div className="choose-first">Select any service above to begin your booking.</div>}
     <div className="field-grid"><label>Full name<input required minLength={2} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Your name"/></label><label>Email address<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label><label>WhatsApp / phone<input required type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+91 98xxxxxx"/></label><label>Country<input required value={form.country} onChange={e=>setForm({...form,country:e.target.value})} placeholder="Country"/></label><label>Time zone<input required value={form.timezone} onChange={e=>setForm({...form,timezone:e.target.value})} placeholder="Asia/Kolkata"/></label><label>Preferred date<input required type="date" min={new Date().toISOString().slice(0,10)} value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label><label>Preferred local time<input required type="time" value={form.time} onChange={e=>setForm({...form,time:e.target.value})}/></label></div>
     <label className="full-label">Anything you’d like us to know? <textarea rows={3} maxLength={2000} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Optional context for your reader"/></label>
     <label className="consent"><input type="checkbox" checked={form.consent} onChange={e=>setForm({...form,consent:e.target.checked})}/> I agree to be contacted about this request and have read the privacy and service disclaimer.</label>
     {error&&<p className="error">{error}</p>}<button className="primary-btn submit-btn" disabled={!selected||busy}>{busy?'Sending request…':'Request a session'} <ArrowRight size={16}/></button><p className="small-muted">Submitting this form does not charge your card or guarantee an appointment.</p>
    </form>}</div>
   </div></section>
   <section className="library section-wrap" id="library"><div className="section-heading"><div><p className="eyebrow">LEARN THE SYMBOLS</p><h2>Tarot card <em>library.</em></h2></div><p>A growing guide to traditional tarot symbolism and reflective meanings.</p></div><div className="library-grid">{[{n:'The Fool',m:'New beginnings, curiosity and openness.'},{n:'The Magician',m:'Focus, resourcefulness and turning intention into action.'},{n:'The High Priestess',m:'Intuition, patience and listening inward.'},{n:'The Empress',m:'Nurturing, creativity and abundance.'},{n:'The Hermit',m:'Solitude, reflection and inner wisdom.'},{n:'The Star',m:'Hope, renewal and a wider perspective.'}].map(c=><article className="meaning-card" key={c.n}><span>✧</span><h3>{c.n}</h3><p>{c.m}</p></article>)}</div></section>
   <section className="admin-area section-wrap" id="admin"><div className="section-heading"><div><p className="eyebrow">PLATFORM MANAGEMENT</p><h2>Jeevansaaz <em>workspace.</em></h2></div><p>Private admin sign-in. Only authenticated administrators can access booking records.</p></div><div className="admin-tabs"><button className={activeTab==='customer'?'active':''} onClick={()=>setActiveTab('customer')}>Customer view</button><button className={activeTab==='admin'?'active':''} onClick={()=>setActiveTab('admin')}>Admin login</button></div>{activeTab==='admin'?<div className="admin-preview">{!adminToken?<form className="admin-table" onSubmit={adminLogin} style={{maxWidth:480,margin:'0 auto',padding:28}}><div className="admin-table-head"><strong>Administrator sign in</strong><span>Session expires after 8 hours</span></div><label className="full-label">Admin email<input type="email" required autoComplete="username" value={adminEmail} onChange={e=>setAdminEmail(e.target.value)} placeholder="admin@example.com"/></label><label className="full-label">Password<input type="password" required minLength={8} autoComplete="current-password" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} placeholder="Enter your admin password"/></label><button className="primary-btn submit-btn" disabled={adminBusy}>{adminBusy?'Signing in…':'Sign in securely'} <ShieldCheck size={16}/></button></form>:<div className="admin-table"><div className="admin-table-head"><strong>Authenticated admin workspace</strong><span>{adminIdentity || 'Administrator'}</span></div><div style={{display:'flex',gap:12,flexWrap:'wrap',padding:'12px 0'}}><button className="primary-btn" onClick={()=>loadAdminBookings()} disabled={adminBusy}>{adminBusy?'Loading…':'Refresh bookings'}</button><button className="clear-btn" onClick={adminLogout}>Log out</button></div><div className="admin-stats"><div><small>Booking requests</small><strong>{adminRecords.length}</strong></div><div><small>Services configured</small><strong>{services.length}</strong></div><div><small>Payment mode</small><strong>Demo</strong></div><div><small>Session</small><strong>Protected</strong></div></div>{adminRecords.length===0?<p className="small-muted">No booking requests found yet.</p>:adminRecords.map((b:any)=><div className="admin-row" key={b.reference}><span>{b.customer_name} · {b.service_name}<small>{b.reference} · {b.email} · {new Date(b.scheduled_at_utc).toLocaleString()}</small></span><strong>{money(b.amount_minor,b.currency)}<small>{b.status} · {b.payment_status}</small></strong></div>)}</div>}{adminNotice&&<p className="small-muted" role="status">{adminNotice}</p>}</div>:<div className="customer-preview"><p>Explore services, reveal your daily card, try the interactive spreads, and request a session from the booking section.</p><a className="text-btn" href="#services">Browse services <ArrowRight size={14}/></a></div>}</section>
   <section className="faq section-wrap" id="faq"><div><p className="eyebrow">GOOD TO KNOW</p><h2>A few things<br/><em>you may wonder.</em></h2></div><div className="faq-list"><details><summary>Are readings guaranteed predictions?</summary><p>No. Readings are offered as spiritual reflection and personal guidance, not certainty about future events.</p></details><details><summary>Can I book from outside India?</summary><p>Yes. The booking form supports international time zones and display currencies. Live cross-border payment processing will be enabled after provider onboarding and verification.</p></details><details><summary>How will my session be confirmed?</summary><p>This MVP records your request. The Jeevansaaz team must confirm availability and contact you with the session details.</p></details><details><summary>Can I cancel or reschedule?</summary><p>Cancellation and rescheduling terms will be shared before a paid appointment is confirmed.</p></details></div></section>
  </main>
  <footer><div className="footer-main"><a className="brand footer-brand" href="#home"><span className="brand-mark brand-lotus">✿</span><span>Jeevansaaz<small>SPIRITUAL GUIDANCE</small></span></a><p>Find your clarity. Follow your light.</p><div className="footer-links"><a href="#services">Services</a><a href="#about">Our story</a><a href="#booking">Book a session</a><a href="#faq">FAQs</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Jeevansaaz. All rights reserved.</span><span>Spiritual guidance for reflection and self-discovery.</span></div><p className="disclaimer">Disclaimer: Spiritual and intuitive services are for personal reflection and entertainment. They are not medical, legal, financial or psychological advice, and no specific outcome is guaranteed.</p></footer>
 </div>
}
export default App
