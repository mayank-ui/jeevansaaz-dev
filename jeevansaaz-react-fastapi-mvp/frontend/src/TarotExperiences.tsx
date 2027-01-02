import { useMemo, useState } from 'react'
import { Sparkles, Sun, Moon, Star, BookOpen, Heart, Compass, RotateCcw, Share2 } from 'lucide-react'

type TarotCard = { name: string; theme: string; message: string; yesNo: string }
const cards: TarotCard[] = [
 {name:'The Fool',theme:'Beginnings · Openness · Trust',message:'A fresh chapter may be asking for your curiosity. Take a thoughtful first step while staying open to what you learn.',yesNo:'Maybe'},
 {name:'The Magician',theme:'Intention · Skill · Action',message:'You may already have more resources than you realise. Focus your energy and turn intention into one clear action.',yesNo:'Yes'},
 {name:'The High Priestess',theme:'Intuition · Stillness · Inner knowing',message:'Give yourself room to listen. Not every answer needs to be forced; notice what feels quietly consistent.',yesNo:'Wait'},
 {name:'The Empress',theme:'Care · Creativity · Abundance',message:'Nurture what matters. Growth often comes through patience, care and allowing good things the space to develop.',yesNo:'Yes'},
 {name:'The Emperor',theme:'Structure · Boundaries · Stability',message:'A steady plan and clear boundaries can help you feel grounded. Decide what is within your control.',yesNo:'Yes'},
 {name:'The Hierophant',theme:'Learning · Values · Tradition',message:'Consider the wisdom of trusted mentors, shared values and the practices that keep you grounded.',yesNo:'Maybe'},
 {name:'The Lovers',theme:'Connection · Choice · Alignment',message:'Look for alignment between your values and your choices. Honest communication can bring clarity to connection.',yesNo:'Yes'},
 {name:'The Chariot',theme:'Direction · Resolve · Momentum',message:'Choose a direction and move with intention. Progress may come from focus rather than force.',yesNo:'Yes'},
 {name:'Strength',theme:'Courage · Patience · Compassion',message:'Gentle persistence is also strength. Meet the moment with patience and compassion for yourself.',yesNo:'Yes'},
 {name:'The Hermit',theme:'Reflection · Wisdom · Quiet',message:'Step back from the noise. A little solitude may help you recognise what you already know.',yesNo:'Wait'},
 {name:'Wheel of Fortune',theme:'Cycles · Change · Perspective',message:'Change is part of every cycle. Stay adaptable and notice the opportunities that come with a shift.',yesNo:'Maybe'},
 {name:'Justice',theme:'Truth · Balance · Accountability',message:'Look at the facts with fairness. A balanced decision considers both your needs and your responsibilities.',yesNo:'Maybe'},
 {name:'The Hanged One',theme:'Pause · Surrender · New view',message:'A pause can be productive. Try looking at the situation from another angle before deciding.',yesNo:'Wait'},
 {name:'Death',theme:'Release · Transition · Renewal',message:'An ending can create room for renewal. Consider what you are ready to release so something new can grow.',yesNo:'No'},
 {name:'Temperance',theme:'Harmony · Patience · Integration',message:'Small adjustments can restore balance. Give the process time and avoid rushing a meaningful decision.',yesNo:'Maybe'},
 {name:'The Devil',theme:'Patterns · Attachment · Awareness',message:'Notice what feels limiting or repetitive. Awareness is the first step toward choosing differently.',yesNo:'No'},
 {name:'The Tower',theme:'Disruption · Truth · Rebuilding',message:'If something feels unstable, return to what is real and rebuild thoughtfully, one step at a time.',yesNo:'No'},
 {name:'The Star',theme:'Hope · Renewal · Trust',message:'Let hope make room for one small, meaningful step. You do not need to see the whole path to begin.',yesNo:'Yes'},
 {name:'The Moon',theme:'Dreams · Uncertainty · Intuition',message:'Some details may not yet be clear. Give yourself time, check assumptions and listen to your intuition.',yesNo:'Wait'},
 {name:'The Sun',theme:'Clarity · Joy · Vitality',message:'A brighter perspective is available. Celebrate progress, be honest about what you want and let confidence grow.',yesNo:'Yes'},
 {name:'Judgement',theme:'Awakening · Review · Renewal',message:'A moment of honest reflection can help you answer a new call. Take what you have learned into your next chapter.',yesNo:'Yes'},
 {name:'The World',theme:'Completion · Wholeness · Fulfilment',message:'Recognise how far you have come. A cycle may be reaching completion, making space for a wider horizon.',yesNo:'Yes'},
]
const suits = ['Wands','Cups','Swords','Pentacles']
const ranks = ['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King']
const allCards = [...cards, ...suits.flatMap(suit => ranks.map(rank => ({name:`${rank} of ${suit}`,theme:`${suit} · Reflection · Direction`,message:`The ${rank} of ${suit} invites you to reflect on the patterns, choices and opportunities connected with ${suit.toLowerCase()}. Consider what feels balanced and what needs your attention.`,yesNo:['Yes','Maybe','Wait','No'][ranks.indexOf(rank)%4]})))]
const choose = (exclude: string[] = []) => { const pool = allCards.filter(c => !exclude.includes(c.name)); return pool[Math.floor(Math.random()*pool.length)] }

export default function TarotExperiences({ onBook }: { onBook: (kind?: string) => void }) {
 const [mode,setMode]=useState<'yesno'|'three'|'love'|'career'|'forecast'>('yesno')
 const [question,setQuestion]=useState('')
 const [energy,setEnergy]=useState('Seeking clarity')
 const [drawn,setDrawn]=useState<TarotCard[]>([])
 const [step,setStep]=useState(0)
 const [showLibrary,setShowLibrary]=useState(false)
 const [search,setSearch]=useState('')
 const [saved,setSaved]=useState(false)
 const [journal,setJournal]=useState('')
 const [showJournal,setShowJournal]=useState(false)
 const [journalEntries,setJournalEntries]=useState<any[]>(()=>JSON.parse(localStorage.getItem('jvs-reading-journal')||'[]'))
 const [lang,setLang]=useState<'en'|'hi'>('en')
 const count = mode==='yesno'?1:mode==='forecast'?12:mode==='three'?3:5
 const filtered=useMemo(()=>allCards.filter(c=>c.name.toLowerCase().includes(search.toLowerCase())),[search])
 const start=()=>{setDrawn([]);setStep(0);setSaved(false)}
 const draw=()=>{const next=choose(drawn.map(c=>c.name));setDrawn(v=>[...v,next]);setStep(v=>v+1)}
 const labels=mode==='three'?['Past','Present','Future']:mode==='love'?['You','The connection','Guidance']:mode==='career'?['Where you are','What is emerging','Your next step','What supports you','Guidance']:mode==='forecast'?Array.from({length:12},(_,i)=>`Month ${i+1}`):['Your answer']
 const save=()=>{const entry={date:new Date().toISOString(),mode,question,energy,reflection:journal,cards:drawn};const next=[entry,...journalEntries].slice(0,30);localStorage.setItem('jvs-reading-journal',JSON.stringify(next));setJournalEntries(next);setSaved(true)}
 const share=async()=>{const summary=`My Jeevansaaz ${mode} reflection\n${drawn.map(c=>`${c.name}: ${c.message}`).join('\n\n')}\nhttps://jeevansaaz.com`;if(navigator.share){try{await navigator.share({title:'My Jeevansaaz reading',text:summary})}catch{}}else if(navigator.clipboard){await navigator.clipboard.writeText(summary);setSaved(true)}}
 return <section className="experience-section" id="free-readings">
  <div className="center-heading"><p className="eyebrow">DISCOVER · REFLECT · CONNECT</p><h2>A moment of clarity,<br/>chosen by you.</h2><p>Try a complimentary card experience. Take what resonates and leave what does not.</p></div>
  <div className="experience-layout"><aside className="experience-side"><span className="eyebrow">YOUR INTENTION</span><label className="experience-label">What is on your mind?<textarea value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Write a question or intention (optional)" rows={3}/></label><label className="experience-label">How are you feeling?<select value={energy} onChange={e=>setEnergy(e.target.value)}>{['Seeking clarity','Hopeful','At a crossroads','Looking for connection','Ready for change','Grateful'].map(x=><option key={x}>{x}</option>)}</select></label><div className="language-switch"><button className={lang==='en'?'active':''} onClick={()=>setLang('en')}>English</button><button className={lang==='hi'?'active':''} onClick={()=>setLang('hi')}>हिन्दी</button></div><p className="experience-note">A reflective experience, not a fixed prediction or substitute for professional advice.</p></aside>
   <div className="experience-main"><div className="experience-tabs">{[['yesno','Yes / No'],['three','Three Card'],['love','Love'],['career','Career'],['forecast','12 Months']].map(([id,label])=><button key={id} className={mode===id?'active':''} onClick={()=>{setMode(id as typeof mode);start()}}>{label}</button>)}</div>
    <div className="spread-heading"><span className="eyebrow">{mode==='yesno'?'ONE CARD · A MOMENT OF CLARITY':mode==='three'?'PAST · PRESENT · FUTURE':mode==='forecast'?'A YEAR OF REFLECTION':mode==='love'?'LOVE & CONNECTION':'CAREER & DIRECTION'}</span><h3>{mode==='yesno'?'Ask. Breathe. Draw.':mode==='three'?'A story in three cards.':mode==='forecast'?'A card for each month.':mode==='love'?'Understand the connection.':'Explore your next steps.'}</h3><p>{drawn.length<count?'Choose a card below to reveal your reading.': 'Your spread is ready. Take a moment with each message.'}</p></div>
    <div className={`draw-grid ${mode === 'three' ? 'three-card-fan' : ''}`}>{Array.from({length:count},(_,i)=><button key={`${mode}-${i}`} className={`draw-card ${drawn[i]?'flipped':''}`} onClick={()=>{if(!drawn[i]&&drawn.length===i)draw()}} disabled={!!drawn[i]||drawn.length!==i}><span className="draw-card-back"><span>✧</span><small>JEEVANSAaz</small></span>{drawn[i]&&<span className="draw-card-front"><small>{labels[i]}</small><strong>{drawn[i].name}</strong><em>{drawn[i].theme}</em></span>}</button>)}</div>
    {drawn.length===count&&<div className="reading-result"><div className="result-top"><span className="eyebrow">YOUR READING</span><div className="result-top-actions"><button className="text-action" onClick={share}><Share2 size={15}/>Share</button><button className="text-action" onClick={save}><BookOpen size={15}/>{saved?'Saved on device':'Save reflection'}</button></div></div><h3>{mode==='yesno'?`The card leans: ${drawn[0].yesNo}`:'Your cards, together'}</h3>{drawn.map((c,i)=><article className="result-card" key={c.name}><b>{labels[i]} · {c.name}</b><p>{c.message}</p></article>)}<p className="result-reflection">{lang==='hi'?'एक पल रुकें। इस संदेश में से क्या आपके अनुभव से जुड़ता है?':'Pause for a moment. Which part of this message feels most relevant to your situation?'}</p><textarea rows={2} value={journal} onChange={e=>setJournal(e.target.value)} placeholder="Add a private reflection (saved only on this device)"/><div className="result-actions"><button className="outline-button" onClick={start}><RotateCcw size={14}/> DRAW AGAIN</button><button className="gold-button" onClick={()=>onBook(mode)}><Heart size={14}/> CONNECT WITH DR. SHALINI</button></div></div>}
    {drawn.length<count&&<button className="gold-button draw-next" onClick={draw} disabled={drawn.length>=count}>DRAW {labels[drawn.length]?.toUpperCase()} <Sparkles size={15}/></button>}
   </div>
  </div>
  <div className="library-toggle"><button className="outline-button" onClick={()=>setShowLibrary(v=>!v)}><BookOpen size={15}/>{showLibrary?'CLOSE':'EXPLORE'} THE 78 TAROT CARDS</button><button className="outline-button" onClick={()=>setShowJournal(v=>!v)}><BookOpen size={15}/>{showJournal?'CLOSE':'OPEN'} MY JOURNAL ({journalEntries.length})</button></div>
  {showJournal&&<div className="card-library"><div className="library-head"><div><p className="eyebrow">PRIVATE · THIS DEVICE ONLY</p><h3>My spiritual journal</h3></div></div>{journalEntries.length?journalEntries.map((entry,i)=><article className="journal-entry" key={entry.date+i}><b>{new Date(entry.date).toLocaleString()} · {entry.mode}</b><p>{entry.question||entry.energy}</p><small>{(entry.cards||[]).map((c:any)=>c.name).join(' · ')}</small>{entry.reflection&&<p>{entry.reflection}</p>}</article>):<p className="admin-empty">No saved reflections yet. Complete a reading and save it to this device.</p>}</div>}
  {showLibrary&&<div className="card-library"><div className="library-head"><div><p className="eyebrow">THE TAROT LIBRARY</p><h3>Explore all 78 cards</h3></div><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search a card…"/></div><div className="library-grid">{filtered.map(c=><article key={c.name}><span>✧</span><b>{c.name}</b><small>{c.theme}</small><p>{c.message}</p></article>)}</div></div>}
  <div className="experience-bottom"><div><Sun/><b>Daily guidance</b><span>Return for a fresh reflection each day.</span></div><div><Moon/><b>Moon & reflection</b><span>Make space for a mindful pause through the lunar cycle.</span></div><div><Star/><b>Share your insight</b><span>Keep your reading personal and share only what feels right.</span></div></div>
 </section>
}
