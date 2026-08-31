"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Login(){
 const [password,setPassword]=useState(""); const [error,setError]=useState(""); const router=useRouter();
 async function submit(e){e.preventDefault();setError("");const r=await fetch("/api/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({password})});if(r.ok){router.push("/");router.refresh()}else setError("That password didn’t work.");}
 return <main className="login"><form className="loginbox" onSubmit={submit}><div className="eyebrow">Private family travel hub</div><h1>Smith Family Adventure</h1><p className="muted">Singapore · Britain · Vancouver · 2026</p><input type="password" placeholder="Family password" value={password} onChange={e=>setPassword(e.target.value)} autoFocus/><button className="btn primary" style={{width:"100%"}}>Enter trip</button>{error&&<p style={{color:"#ffabab"}}>{error}</p>}</form></main>
}
