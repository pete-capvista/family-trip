"use client";
import { useEffect, useMemo, useState } from "react";
import TripMap from "./components/TripMap";

function badge(s){return <span className={"tag "+(s==="Paid"?"paid":s==="To pay"?"due":"")}>{s}</span>}
function stopDates(s){
 if(!s.start_date&&!s.end_date)return "";
 const f=d=>new Date(d+"T12:00").toLocaleDateString("en-NZ",{day:"numeric",month:"short"});
 return s.start_date===s.end_date?f(s.start_date):`${f(s.start_date)}–${f(s.end_date)}`;
}

export default function Home(){
 const [trip,setTrip]=useState(null), [loadError,setLoadError]=useState("");
 const [messages,setMessages]=useState([{role:"assistant",text:"Hi — I know the shared family trip. Ask what’s planned, or tell me what you want to add or change."}]);
 const [input,setInput]=useState(""),[busy,setBusy]=useState(false),[proposal,setProposal]=useState(null);
 const [editing,setEditing]=useState(null), [saving,setSaving]=useState(false), [selectedEventId,setSelectedEventId]=useState(null);

 async function refresh(){
  const r=await fetch("/api/trip",{cache:"no-store"});
  const j=await r.json();
  if(!r.ok)throw new Error(j.error||"Could not load trip");
  setTrip(j);
 }
 useEffect(()=>{refresh().catch(e=>setLoadError(e.message))},[]);

 const groups=useMemo(()=>{let g={};if(!trip)return g;trip.events.forEach(e=>(g[e.date]??=[]).push(e));return g},[trip]);

 async function ask(){
  const q=input.trim(); if(!q||busy||!trip)return; setInput(""); setMessages(m=>[...m,{role:"user",text:q}]); setBusy(true); setProposal(null);
  try{const r=await fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message:q,trip})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Chat failed");setMessages(m=>[...m,{role:"assistant",text:j.text}]);if(j.proposal)setProposal(j.proposal)}
  catch(e){setMessages(m=>[...m,{role:"assistant",text:e.message}])} finally{setBusy(false)}
 }
 async function applyProposal(){
  setBusy(true);
  try{
   const r=await fetch("/api/actions/confirm",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({proposal})});
   const j=await r.json(); if(!r.ok)throw new Error(j.error||"Could not apply change");
   setTrip(j.trip); setMessages(m=>[...m,{role:"assistant",text:"Done — that change is now saved to the shared trip."}]); setProposal(null);
  }catch(e){setMessages(m=>[...m,{role:"assistant",text:e.message}])}finally{setBusy(false)}
 }
 async function saveManual(e){
  e.preventDefault(); setSaving(true);
  try{
   const f=new FormData(e.currentTarget); const x=Object.fromEntries(f.entries());
   x.stop_id=x.stop_id||null;
   const r=await fetch("/api/events",{method:editing?.event?.id?"PATCH":"POST",headers:{"content-type":"application/json"},body:JSON.stringify(editing?.event?.id?{...x,id:editing.event.id}:x)});
   const j=await r.json(); if(!r.ok)throw new Error(j.error||"Could not save event");
   await refresh(); document.getElementById("editor").close(); setEditing(null);
  }catch(e){alert(e.message)} finally{setSaving(false)}
 }
 function edit(event){setEditing({event});document.getElementById("editor").showModal()}
 function add(){setEditing({event:{date:"2026-11-09",time:"",title:"",location:"",status:"Planned",notes:"",stop_id:""}});document.getElementById("editor").showModal()}

 if(loadError)return <main className="login"><div className="loginbox"><div className="eyebrow">Database connection needed</div><h1>Trip data unavailable</h1><p className="muted">{loadError}</p><p>Add the Neon <b>DATABASE_URL</b> environment variable to Vercel, then reload.</p></div></main>;
 if(!trip)return <main className="login"><div className="loginbox"><div className="eyebrow">Family trip</div><h1>Loading…</h1></div></main>;

 return <div className="shell">
  <section className="hero"><div><div className="eyebrow">Smith Family Adventure · 2026</div><h1>Singapore.<br/>Britain.<br/>Vancouver.</h1><p className="muted">One shared itinerary, live map and AI travel concierge.</p></div></section>
  <div className="main">
   <section>
    <div className="panel pad"><div className="eyebrow">The journey</div><h2>Trip overview</h2><div className="route">{trip.stops.map(s=><button className="stop" key={s.id} onClick={()=>{const e=trip.events.find(e=>e.stop_id===s.id&&e.latitude!=null);if(e)setSelectedEventId(e.id)}}><small>{stopDates(s)}</small><strong>{s.name}</strong><span className="muted">{s.note}</span></button>)}</div>
     <div className="toolbar"><button className="btn primary" onClick={add}>＋ Add itinerary item</button><button className="btn" onClick={()=>{const b=new Blob([JSON.stringify(trip,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="family-trip-2026.json";a.click()}}>Export data</button><button className="btn" onClick={async()=>{await fetch("/api/logout",{method:"POST"});location.href="/login"}}>Lock trip</button></div>
    </div>

    <div className="panel map-panel"><div className="map-copy"><div className="eyebrow">Live trip map</div><h2>Where everything is</h2><p className="muted">Tap an itinerary item to centre the map. Coordinates are stored with the trip, so we don’t need to geocode on every page load.</p></div><TripMap trip={trip} selectedEventId={selectedEventId}/></div>

    <div className="panel pad" style={{marginTop:16}}><div className="eyebrow">Day by day</div><h2>Itinerary</h2>
     {Object.entries(groups).map(([d,events])=><div className="day" key={d}><div className="date">{new Date(d+"T12:00").toLocaleDateString("en-NZ",{weekday:"short",day:"numeric",month:"short"})}</div><div>{events.map(e=><div className={"event "+(selectedEventId===e.id?"selected":"")} key={e.id} onClick={()=>setSelectedEventId(e.id)}><div className="eventtop"><div><b>{e.time?e.time+" · ":""}{e.title}</b> {badge(e.status)}</div><button className="mini" onClick={ev=>{ev.stopPropagation();edit(e)}}>Edit</button></div><small>{e.location}{e.notes?" · "+e.notes:""}</small>{e.latitude!=null&&<a className="mapslink" onClick={ev=>ev.stopPropagation()} target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${e.latitude},${e.longitude}`}>Open in Maps ↗</a>}</div>)}</div></div>)}
    </div>

    {trip.ideas?.length>0&&<div className="panel pad ideas"><div className="eyebrow">Ideas</div><h2>Things we could do</h2><div className="idea-grid">{trip.ideas.map(i=><div className="idea" key={i.id}><span className="tag">{i.cat||"Idea"}</span><h3>{i.title}</h3><small>{i.dest}</small><p className="muted">{i.notes}</p></div>)}</div></div>}
   </section>

   <aside className="panel chat">
    <div className="chathead"><div className="eyebrow">Family concierge</div><h2>Ask the trip</h2><div className="hint">Questions are read from the shared database. Changes are proposed first, then saved only after confirmation.</div></div>
    <div className="messages">{messages.map((m,i)=><div key={i} className={"bubble "+m.role}>{m.text}</div>)}{busy&&<div className="bubble assistant">Thinking…</div>}
     {proposal&&<div className="proposal"><h4>Proposed change</h4><div>{proposal.summary}</div><div className="toolbar"><button className="btn primary" onClick={applyProposal} disabled={busy}>Confirm & save</button><button className="btn" onClick={()=>setProposal(null)}>Cancel</button></div></div>}
    </div>
    <div className="composer"><textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();ask()}}} placeholder="e.g. Add dinner at Marina Bay on 10 November at 7pm"/><div className="row"><span className="hint">Enter to send · Shift+Enter for a new line</span><button className="btn primary" onClick={ask} disabled={busy}>Ask</button></div></div>
   </aside>
  </div>

  <dialog id="editor"><form className="modal" onSubmit={saveManual}><h2>{editing?.event?.id?"Update item":"Add itinerary item"}</h2><div className="fields">
   <label>Date<input name="date" type="date" required defaultValue={editing?.event.date}/></label><label>Time<input name="time" type="time" defaultValue={editing?.event.time}/></label>
   <label className="wide">Title<input name="title" required defaultValue={editing?.event.title}/></label><label>Destination<select name="stop_id" defaultValue={editing?.event.stop_id||""}><option value="">No destination</option>{trip.stops.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label><label>Status<select name="status" defaultValue={editing?.event.status}><option>Planned</option><option>Confirmed</option><option>Paid</option><option>To pay</option></select></label>
   <label className="wide">Location<input name="location" defaultValue={editing?.event.location}/></label><label>Latitude<input name="latitude" type="number" step="any" defaultValue={editing?.event.latitude??""}/></label><label>Longitude<input name="longitude" type="number" step="any" defaultValue={editing?.event.longitude??""}/></label>
   <label className="wide">Notes<textarea name="notes" rows="4" defaultValue={editing?.event.notes}/></label>
  </div><div className="toolbar"><button className="btn primary" disabled={saving}>{saving?"Saving…":"Save to shared trip"}</button><button type="button" className="btn" onClick={()=>document.getElementById("editor").close()}>Cancel</button></div></form></dialog>
 </div>
}
