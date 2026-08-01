import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const sessions = new Map();

function json(res, status, data) {
  res.writeHead(status, {"Content-Type":"application/json","Cache-Control":"no-store"});
  res.end(JSON.stringify(data));
}
async function body(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 1_000_000) throw new Error("Request too large");
  }
  return raw ? JSON.parse(raw) : {};
}
function serveFile(res, file) {
  const ext = path.extname(file);
  const types = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json"};
  fs.readFile(file, (err, data) => {
    if (err) return json(res, 404, {error:"Not found"});
    res.writeHead(200, {"Content-Type":types[ext] || "application/octet-stream"});
    res.end(data);
  });
}
function extractText(response) {
  if (typeof response.output_text === "string") return response.output_text;
  for (const item of response.output || []) {
    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text) return content.text;
    }
  }
  return "";
}
const server = http.createServer(async (req,res)=>{
  try{
    const url = new URL(req.url, `http://${req.headers.host}`);
    if(req.method==="POST" && url.pathname==="/api/session-key"){
      const {key}=await body(req);
      if(typeof key!=="string" || !key.startsWith("sk-")) return json(res,400,{error:"That does not look like an OpenAI API key."});
      const token=crypto.randomBytes(24).toString("hex");
      sessions.set(token,{key,created:Date.now()});
      return json(res,200,{sessionToken:token});
    }
    if(req.method==="POST" && url.pathname==="/api/ideas"){
      const data=await body(req);
      const token=req.headers["x-session-token"];
      const apiKey=process.env.OPENAI_API_KEY || sessions.get(token)?.key;
      if(!apiKey) return json(res,401,{error:"No server API key or local session key is configured."});
      const count=Math.max(3,Math.min(20,Number(data.count)||10));
      const categories={
        setting:"cinematic settings for a magical identity-swap scene",
        targetRole:"believable people or social roles the Swapper might exchange places with",
        cost:"emotionally interesting magical costs or consequences",
        freezeVisual:"visually striking ways frozen time could appear",
        ending:"short final reveal beats or lines",
        complication:"immediate story complications after the swap"
      };
      const prompt=`Generate ${count} concise, original ${categories[data.category] || data.category} for Reality Swap Studio.

Core premise: The Swapper freezes time, physically changes places with a Target, is physically calibrated to the Target's height and wardrobe fit while retaining his own recognizable face, and reality accepts him as the Target when time resumes.

Creative direction: ${data.direction || "varied, cinematic, emotionally engaging"}
Avoid repeating these prior ideas: ${(data.previous || []).slice(0,80).join(" | ") || "none"}

Return only a valid JSON array of strings. No markdown, numbering, or explanations.`;
      const response=await fetch("https://api.openai.com/v1/responses",{
        method:"POST",
        headers:{"Authorization":`Bearer ${apiKey}`,"Content-Type":"application/json"},
        body:JSON.stringify({model:data.model || "gpt-5.2",input:prompt})
      });
      const result=await response.json();
      if(!response.ok) return json(res,response.status,{error:result.error?.message || "OpenAI request failed"});
      let text=extractText(result).trim().replace(/^```json\s*/,"").replace(/```$/,"").trim();
      let ideas;
      try{ideas=JSON.parse(text)}catch{throw new Error("The AI did not return a valid idea list. Try again.")}
      return json(res,200,{ideas:ideas.filter(x=>typeof x==="string").slice(0,count)});
    }
    if(req.method==="GET"){
      let requested=url.pathname==="/" ? "/index.html" : url.pathname;
      const safe=path.normalize(requested).replace(/^(\.\.[/\\])+/, "");
      return serveFile(res,path.join(__dirname,safe));
    }
    json(res,405,{error:"Method not allowed"});
  }catch(err){json(res,500,{error:err.message || "Server error"})}
});
setInterval(()=>{
  const cutoff=Date.now()-8*60*60*1000;
  for(const [token,s] of sessions) if(s.created<cutoff) sessions.delete(token);
},30*60*1000);
server.listen(port,()=>console.log(`Reality Swap Studio: http://localhost:${port}`));
