import { NextResponse } from "next/server";
export async function POST(req){
 const {password}=await req.json();
 if(!process.env.FAMILY_PASSWORD || password!==process.env.FAMILY_PASSWORD) return NextResponse.json({error:"Invalid password"},{status:401});
 const res=NextResponse.json({ok:true});
 res.cookies.set("family_session",process.env.FAMILY_SESSION_TOKEN,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*24*30});
 return res;
}
