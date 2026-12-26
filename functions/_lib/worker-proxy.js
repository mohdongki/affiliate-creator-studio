
async function tokenFingerprint(value) {
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(value)));
 return Array.from(new Uint8Array(digest).slice(0,8),b=>b.toString(16).padStart(2,"0")).join("");
}

export async function proxyToVictoria(context,workerPath){
 const {request,env}=context,isGet=request.method==="GET";
 if(!isGet&&request.method!=="POST")return Response.json({success:false,error:"Method not allowed."},{status:405});
 const token=typeof env.VICTORIA_API_TOKEN==="string"?env.VICTORIA_API_TOKEN.trim():"";
 if(!token)return Response.json({success:false,error:"Secret VICTORIA_API_TOKEN belum diatur pada Cloudflare Pages Preview."},{status:503});
 const base=typeof env.VICTORIA_WORKER_BASE_URL==="string"?env.VICTORIA_WORKER_BASE_URL.trim():"";
 if(!base)return Response.json({success:false,error:"Variable VICTORIA_WORKER_BASE_URL belum diatur pada Cloudflare Pages Preview."},{status:503});
 let target;
 try{
  const parsed=new URL(base);
  if(parsed.protocol!=="https:"||!parsed.hostname.endsWith(".workers.dev"))
   throw new Error("VICTORIA_WORKER_BASE_URL harus berupa URL https Worker workers.dev.");
  target=parsed.origin;
 }catch(error){
  return Response.json({success:false,error:"URL Worker belum valid.",detail:String(error?.message||error)},{status:503});
 }
 const headers=new Headers({Authorization:"Bearer "+token,Accept:"application/json"});
 let body;
 if(!isGet){headers.set("Content-Type",request.headers.get("Content-Type")||"application/json");body=await request.arrayBuffer();}
 try{
  const upstream=await fetch(target+workerPath,{method:request.method,headers,body});
  if(workerPath==="/auth-check") {
   const raw=await upstream.text();
   let payload;
   try { payload=JSON.parse(raw); } catch { payload={success:false,error:"Worker mengembalikan respons non-JSON."}; }
   const pagesTokenFingerprint=await tokenFingerprint(token);
   const workerTokenFingerprint=payload.workerTokenFingerprint||null;
   payload.diagnostics={
    pagesTokenConfigured:true,
    pagesTokenFingerprint,
    workerTokenConfigured:payload.workerTokenConfigured===true,
    workerTokenFingerprint,
    fingerprintsMatch:!!workerTokenFingerprint&&workerTokenFingerprint===pagesTokenFingerprint
   };
   return Response.json(payload,{status:upstream.status,headers:{
    "Cache-Control":"no-store","X-Content-Type-Options":"nosniff"
   }});
  }
  return new Response(upstream.body,{status:upstream.status,headers:{
   "Content-Type":upstream.headers.get("Content-Type")||"application/json; charset=utf-8",
   "Cache-Control":"no-store","X-Content-Type-Options":"nosniff"
  }});
 }catch(error){
  return Response.json({success:false,error:"Tidak dapat menghubungi Victoria Worker.",detail:String(error?.message||error)},{status:502});
 }
}
