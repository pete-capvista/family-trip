import OpenAI from "openai";
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req){
 try{
  const {message,trip}=await req.json();
  const response=await client.responses.create({
   model: process.env.OPENAI_MODEL || "gpt-5-mini",
   instructions:`You are the private concierge for the Smith family 2026 trip.
Answer questions using ONLY the supplied trip object for private trip facts. You may make sensible travel-planning suggestions but clearly label suggestions.
When the user asks to change the itinerary, booking details, stops or ideas, do not pretend the change is already made. Call propose_trip_change.
Keep responses concise and practical. Dates are in 2026 unless stated otherwise.`,
   input:`CURRENT TRIP DATA:\n${JSON.stringify(trip)}\n\nUSER:\n${message}`,
   tools:[{
    type:"function", name:"propose_trip_change",
    description:"Propose one or more changes to the trip data for user confirmation.",
    strict:true,
    parameters:{
     type:"object", additionalProperties:false,
     properties:{
      summary:{type:"string"},
      operations:{type:"array",items:{
       type:"object",additionalProperties:false,
       properties:{
        action:{type:"string",enum:["add_event","update_event","delete_event","add_idea","delete_idea"]},
        match_title:{type:["string","null"]},
        event:{type:["object","null"],additionalProperties:false,properties:{
         date:{type:["string","null"]},time:{type:["string","null"]},title:{type:["string","null"]},location:{type:["string","null"]},status:{type:["string","null"]},notes:{type:["string","null"]}
        },required:["date","time","title","location","status","notes"]},
        idea:{type:["object","null"],additionalProperties:false,properties:{
         title:{type:["string","null"]},dest:{type:["string","null"]},cat:{type:["string","null"]},notes:{type:["string","null"]}
        },required:["title","dest","cat","notes"]}
       },required:["action","match_title","event","idea"]
      }}
     },required:["summary","operations"]
    }
   }]
  });
  const call=response.output?.find(x=>x.type==="function_call"&&x.name==="propose_trip_change");
  if(call){
   return Response.json({text:response.output_text||"I’ve prepared a change for you to confirm.",proposal:JSON.parse(call.arguments)});
  }
  return Response.json({text:response.output_text||"I couldn't generate a response."});
 }catch(e){
  console.error(e); return Response.json({error:"The concierge could not respond. Check OPENAI_API_KEY and server logs."},{status:500});
 }
}
