import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Sparkles, Menu, X, Sun, Heart, Compass, CheckCircle2 } from 'lucide-react'
import TarotExperiences from './TarotExperiences'

type Service = { id: string; name: string; category: string; description: string; duration_minutes: number; durations?: number[]; prices_minor: Record<string, number>; featured?: boolean }
type BookingResult = { reference: string; service_name: string; currency: string; amount_minor: number; message: string; payment_mode: string }
const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const fallbackServices: Service[] = [
  { id: 'tarot-love', name: 'Love & Relationships', category: 'Tarot', description: 'Explore emotional patterns, relationship dynamics and the clarity you need to make heart-led choices.', duration_minutes: 30, prices_minor: { INR: 99900, USD: 2900 }, featured: true },
  { id: 'tarot-career', name: 'Career & Direction', category: 'Tarot', description: 'Reflect on opportunities, transitions and the next steps that align with your values and ambitions.', duration_minutes: 30, prices_minor: { INR: 99900, USD: 2900 }, featured: true },
  { id: 'tarot-life', name: 'Personal Guidance', category: 'Tarot', description: 'A gentle space to pause, understand what is unfolding and reconnect with your own intuition.', duration_minutes: 30, prices_minor: { INR: 99900, USD: 2900 }, featured: true },
]
const currencySymbols: Record<string, string> = { INR: '₹', USD: '$' }
const money = (minor: number, currency: string) => `${currencySymbols[currency] || currency + ' '}${(minor / 100).toFixed(2)}`
const reflections = [
  { title: 'The Star', subtitle: 'Hope · Renewal · Trust', message: 'Let hope make room for one small, meaningful step. You do not need to see the whole path to begin.' },
  { title: 'The Hermit', subtitle: 'Stillness · Wisdom · Insight', message: 'Give yourself a quiet moment. The answer you are seeking may become clearer when you listen inward.' },
  { title: 'Strength', subtitle: 'Courage · Patience · Care', message: 'Gentle persistence is also strength. Meet the moment with patience and compassion for yourself.' },
]

function App() {
  const [services, setServices] = useState<Service[]>(fallbackServices)
  const [currency, setCurrency] = useState('INR')
  const [duration, setDuration] = useState(30)
  const [menuOpen, setMenuOpen] = useState(false)
  const [selected, setSelected] = useState<Service | null>(null)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [bookingResult, setBookingResult] = useState<BookingResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dailyRevealed, setDailyRevealed] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', country: 'India', date: '', time: '', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata', notes: '', consent: false })

  useEffect(() => { fetch(`${API}/api/services`).then(r => r.ok ? r.json() : Promise.reject()).then((data: Service[]) => { if (Array.isArray(data) && data.length) setServices(data) }).catch(() => {}) }, [])
  const featured = useMemo(() => {
    const active = services.filter(s => s.featured !== false)
    return (active.length ? active : services).slice(0, 3)
  }, [services])
  const openBooking = (service?: Service) => { const next = service || featured[0] || fallbackServices[0]; setSelected(next); setDuration(next.durations?.includes(30) ? 30 : (next.durations?.[0] || next.duration_minutes || 30)); setBookingResult(null); setError(''); setBookingOpen(true) }
  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault(); if (!selected) return
    setBusy(true); setError('')
    try {
      const local = new Date(`${form.date}T${form.time}:00`)
      if (!form.date || !form.time || Number.isNaN(local.getTime())) throw new Error('Please select a valid appointment date and time.')
      const response = await fetch(`${API}/api/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer_name: form.name, email: form.email, phone: form.phone, country: form.country, service_id: selected.id, duration_minutes: duration, currency, scheduled_at: local.toISOString(), customer_timezone: form.timezone, notes: form.notes, consent: form.consent }) })
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Could not submit your request. Please try again.')
      setBookingResult(data)
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.') }
    finally { setBusy(false) }
  }
  const closeBooking = () => { setBookingOpen(false); setBookingResult(null); setError('') }

  return <div className="site-shell">
    <div className="announcement">PERSONAL TAROT GUIDANCE · ONLINE SESSIONS WORLDWIDE</div>
    <header className="site-header">
      <a className="wordmark" href="#home"><img className="brand-mark" src="/favicon.svg" alt=""/>JEEVANSAaz<span>DR. SHALINI DIXIT</span></a>
      <button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen(v => !v)}>{menuOpen ? <X /> : <Menu />}</button>
      <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'}>
        <a href="#services" onClick={() => setMenuOpen(false)}>READINGS</a><a href="#free-readings" onClick={() => setMenuOpen(false)}>FREE TAROT</a><a href="#daily" onClick={() => setMenuOpen(false)}>CARD OF THE DAY</a><a href="#about" onClick={() => setMenuOpen(false)}>ABOUT</a>
      </nav>
      <button className="header-book" onClick={() => openBooking()}>BOOK A READING <span>↗</span></button>
    </header>

    <main id="home">
      <section className="editorial-hero">
        <div className="hero-orbit hero-orbit-one" /><div className="hero-orbit hero-orbit-two" />
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow">A QUIET SPACE FOR CLARITY & CONNECTION</p>
          <h1>When life asks<br />questions, listen<br /><em>within.</em></h1>
          <p className="hero-description">Thoughtful Tarot guidance for the moments that matter. Find perspective, reconnect with your intuition, and move forward with greater clarity.</p>
          <div className="hero-actions"><button className="gold-button" onClick={() => document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' })}>EXPLORE YOUR READING</button><button className="signature-link" onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}>Meet Dr. Shalini —</button></div>
        </div>
        <div className="hero-portrait-wrap"><div className="portrait-halo" /><img className="hero-portrait" src="/images/shalini-hero-new.png" alt="Dr. Shalini Dixit in a magenta saree" /><span className="portrait-caption">A MOMENT OF INNER VOICE ✧</span></div>
      </section>

      <section className="readings-section" id="services">
        <div className="center-heading"><p className="eyebrow">GUIDANCE FOR YOUR JOURNEY</p><h2>Every question deserves<br />a thoughtful space.</h2><p>Explore a reading that meets you where you are. Each session is a personal, compassionate conversation<br className="desktop-break" /> guided by the cards.</p></div>
        <div className="reading-cards dynamic-reading-cards">{services.map((service, i) => <article className="reading-card" key={service.id}><div className="reading-card-top"><span>{String(i+1).padStart(2,'0')} / {service.category || 'SPIRITUAL GUIDANCE'}</span><span className="reading-icon">{i%3===0?<Heart/>:i%3===1?<Compass/>:<Sparkles/>}</span></div><h3>{service.name}</h3><p>{service.description}</p><div className="service-meta"><span>{(service.durations?.length?service.durations:[service.duration_minutes]).join(' / ')} min</span><strong>{service.prices_minor?.[currency] ? money(service.prices_minor[currency],currency) : 'Price on request'}</strong></div><button onClick={() => openBooking(service)}>EXPLORE READING <ArrowRight size={13} /></button></article>)}</div>
      </section>

      <section className="daily-section" id="daily"><div className="daily-inner"><div className="daily-copy"><p className="eyebrow">A MESSAGE FOR THIS MOMENT</p><h2>Card of the Day</h2><p>Take a breath. Set an intention. Let today’s card offer a small point of reflection as you move through the day.</p><button className="outline-button" onClick={() => setDailyRevealed(v => !v)}>{dailyRevealed ? 'HIDE TODAY’S CARD' : 'REVEAL TODAY’S CARD'}</button><p className="daily-italic">{dailyRevealed ? reflections[0].message : 'Your daily message is waiting.'}</p></div><button className={dailyRevealed ? 'daily-tarot-card is-revealed' : 'daily-tarot-card'} onClick={() => setDailyRevealed(v => !v)} aria-label="Reveal the card of the day"><span className="daily-card-sun">☼</span><strong>{dailyRevealed ? reflections[0].title : 'JEEVANSAaz'}</strong><small>{dailyRevealed ? reflections[0].subtitle : 'YOUR DAILY GUIDANCE'}</small></button></div></section>

      <section className="pick-section" id="pick"><div className="center-heading"><p className="eyebrow">PAUSE · CHOOSE · REFLECT</p><h2>Choose the card<br />you’re drawn to.</h2><p>Three cards, face down. Turn the one your eye keeps returning to, then the next, then the last. Read them together.</p></div><p className="pick-step">CARD ONE OF THREE</p><h3 className="pick-prompt">Choose the card you feel drawn to.</h3><div className="pick-grid">{[0, 1, 2].map(i => <button className={picked === i ? 'pick-tarot-card selected' : 'pick-tarot-card'} key={i} onClick={() => setPicked(i)} aria-label={`Choose card ${i + 1}`}><span className="card-back-mandala">✧</span>{picked === i && <span className="revealed-card"><strong>{reflections[i].title}</strong><small>{reflections[i].subtitle}</small></span>}</button>)}</div><p className="pick-footnote">{picked === null ? 'Trust the card that calls your attention.' : reflections[picked].message}</p></section>

      <TarotExperiences onBook={() => openBooking()} />

      <section className="about-section" id="about"><div className="about-image-frame"><img src="/images/shalini-tarot-new.png" alt="Dr. Shalini Dixit offering a tarot reading" /></div><div className="about-copy"><p className="eyebrow">MEET YOUR GUIDE</p><h2>Guidance rooted in<br />intuition, offered with care.</h2><p>Dr. Shalini Dixit brings a personal and thoughtful approach to Tarot guidance. Jeevansaaz is a space to slow down, explore your questions and find a perspective that feels meaningful to your journey.</p><p>Every reading is approached with empathy, respect and the belief that clarity begins when we make room to listen to ourselves.</p><span className="about-signature">Dr. Shalini Dixit</span></div></section>
    </main>

    <footer className="site-footer"><div className="footer-top"><a className="footer-wordmark" href="#home"><img className="brand-mark" src="/favicon.svg" alt=""/>JEEVANSAaz<span>DR. SHALINI DIXIT</span></a><nav><a href="#services">READINGS</a><a href="#daily">DAILY CARD</a><a href="#pick">PICK A CARD</a><a href="#about">ABOUT</a><button onClick={() => openBooking()}>BOOK A READING</button></nav></div><div className="footer-bottom"><span>© {new Date().getFullYear()} JEEVANSAaz. ALL RIGHTS RESERVED.</span><span>Guidance, not guarantees.</span></div><p className="disclaimer">Spiritual guidance is offered for personal reflection and self-discovery and is not a substitute for medical, legal, financial or psychological advice.</p></footer>

    {bookingOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) closeBooking() }}><section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title"><button className="modal-close" onClick={closeBooking} aria-label="Close booking">×</button>{bookingResult ? <div className="booking-success"><CheckCircle2 size={38} /><p className="eyebrow">REQUEST RECEIVED</p><h2>Thank you for reaching out.</h2><p>Your reference is <strong>{bookingResult.reference}</strong>. {bookingResult.message}</p><p className="booking-amount">{bookingResult.service_name} · {duration} minutes · {money(bookingResult.amount_minor, bookingResult.currency)}</p><div className="payment-coming"><strong>Next step · Our team will connect with you</strong><p>We’ll review your preferred date and time, then contact you to confirm availability. Once your slot is confirmed, we’ll share a secure payment link. Your session is confirmed only after payment verification.</p></div><button className="gold-button" onClick={closeBooking}>CLOSE</button></div> : <><p className="eyebrow">A PERSONAL SESSION WITH DR. SHALINI</p><h2 id="booking-title">Request a reading.</h2><p className="modal-intro">Share a few details and your preferred time. We’ll follow up to confirm availability.</p><form className="booking-form" onSubmit={submitBooking}><div className="form-two"><label>Choose a reading<select value={selected?.id || ''} onChange={e => { const next = services.find(s => s.id === e.target.value) || fallbackServices.find(s => s.id === e.target.value) || null; setSelected(next); setDuration(next?.durations?.includes(30) ? 30 : (next?.durations?.[0] || next?.duration_minutes || 30)) }}>{services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Currency<select value={currency} onChange={e => setCurrency(e.target.value)}><option value="INR">INR ₹</option><option value="USD">USD $</option></select></label><label>Session duration<select value={duration} onChange={e => setDuration(Number(e.target.value))}>{(selected?.durations?.length ? selected.durations : [selected?.duration_minutes || 30, 60]).map(d => <option key={d} value={d}>{d} minutes</option>)}</select></label></div><div className="form-two"><label>Your name<input required minLength={2} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label><label>Email address<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label><label>WhatsApp number<input required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label><label>Country<input required value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} /></label><label>Preferred date<input required type="date" min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label><label>Preferred time<input required type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} /></label></div><label>Your time zone<input required value={form.timezone} onChange={e => setForm({ ...form, timezone: e.target.value })} /></label><label>Your question (optional)<textarea rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label><label className="consent-line"><input type="checkbox" checked={form.consent} onChange={e => setForm({ ...form, consent: e.target.checked })} required /> I agree that my details may be used to respond to this booking request.</label>{error && <p className="form-error" role="alert">{error}</p>}<button className="gold-button submit-booking" disabled={busy}>{busy ? 'SENDING REQUEST…' : 'SEND BOOKING REQUEST'} <ArrowRight size={15} /></button></form></>}</section></div>}
  </div>
}
export default App
