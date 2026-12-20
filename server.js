import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";
dotenv.config();
const app=express();
app.use(cors());
app.use(express.json({limit:"2mb"}));
const __dirname=path.dirname(fileURLToPath(import.meta.url));
const client=process.env.OPENAI_API_KEY ? new OpenAI({apiKey:process.env.OPENAI_API_KEY}) : null;

app.get("/api/health",(req,res)=>res.json({ok:true,configured:!!client}));
app.post("/api/generate-illustration",async(req,res)=>{
  try{
    if(!client) return res.status(503).json({error:"لم تتم إضافة مفتاح API إلى الخادم بعد."});
    const {text="",title="موضوع علمي",style="parchment"}=req.body||{};
    if(!text.trim()) return res.status(400).json({error:"أرسل النص المستخرج أولاً."});
    const excerpt=text.trim().slice(0,6500);
    const prompt=`Create one high-quality educational biology textbook illustration/infographic visual asset based on this source content. Topic: ${title}. Source content (use only as factual context): ${excerpt}. Style: ${style==="parchment"?"warm antique parchment, subtle paper texture, elegant dark brown and muted burgundy scientific textbook aesthetic":"clean modern school textbook infographic, warm cream background, restrained green and gold accents"}. Compose a clear central scientifically accurate subject with supporting small visual elements and simple diagram structure. Do NOT include any words, letters, labels, captions, numbers, watermarks, logos, or fake text; the website will typeset Arabic text separately. Portrait A4-friendly composition, generous safe margins, print-ready, crisp detailed educational illustration.`;
    const result=await client.images.generate({model:"gpt-image-2.5-flare",prompt,size:"1024x1536",quality:"medium"});
    const b64=result.data?.[0]?.b64_json;
    if(!b64) throw new Error("لم تُرجع خدمة الصور صورة.");
    res.json({image:`data:image/png;base64,${b64}`});
  }catch(e){console.error(e);res.status(500).json({error:e.message||"تعذر توليد الصورة."});}
});
app.use(express.static(path.join(__dirname,"dist")));
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"dist","index.html")));
const port=process.env.PORT||3000;
app.listen(port,"0.0.0.0",()=>console.log(`BioGraph AI server on ${port}`));
