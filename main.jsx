import React,{useState} from "react";
import{createRoot}from"react-dom/client";
import{createWorker}from"tesseract.js";
import*as pdfjsLib from"pdfjs-dist";
import"pdfjs-dist/build/pdf.worker.mjs";
import"./style.css";

const palettes={
 parchment:{bg:"#eadcbd",ink:"#382b1c",accent:"#7b302d",line:"#a58a56",soft:"#f5ebd6"},
 ivory:{bg:"#f7f3e8",ink:"#263238",accent:"#315b52",line:"#9eaa9d",soft:"#fffdf6"},
 blue:{bg:"#eaf1f7",ink:"#203247",accent:"#245a88",line:"#8aa9c3",soft:"#f8fbff"},
 green:{bg:"#edf2e7",ink:"#263b2c",accent:"#426b45",line:"#9ab18d",soft:"#fbfff8"},
 rose:{bg:"#f7e9e7",ink:"#422b2b",accent:"#9b414b",line:"#c99a98",soft:"#fff8f6"},
 dark:{bg:"#242629",ink:"#f1eee7",accent:"#e0b96d",line:"#786746",soft:"#303337"}
};
const frameOptions={
 classic:"double",simple:"solid",ornate:"ornate",none:"none"
};
function App(){
 const[files,setFiles]=useState([]),[text,setText]=useState(""),[title,setTitle]=useState("مراحل تطور علم الخلية");
 const[subject,setSubject]=useState("الأحياء"),[teacher,setTeacher]=useState("اسم المدرس"),[stage,setStage]=useState("السادس العلمي");
 const[school,setSchool]=useState(""),[term,setTerm]=useState(""),[style,setStyle]=useState("parchment");
 const[size,setSize]=useState("A4"),[orientation,setOrientation]=useState("portrait"),[customW,setCustomW]=useState("210"),[customH,setCustomH]=useState("297");
 const[margin,setMargin]=useState("12"),[frame,setFrame]=useState("classic"),[accent,setAccent]=useState("#7b302d"),[bg,setBg]=useState("#eadcbd"),[ink,setInk]=useState("#382b1c");
 const[busy,setBusy]=useState(false),[image,setImage]=useState(""),[status,setStatus]=useState("ارفع صفحات كتابك للبدء.");
 const preset=palettes[style]||palettes.parchment;
 const dimensions=()=>{let w=size==="custom"?Number(customW):({A4:210,A3:297,A5:148,"Letter":216,"Legal":216}[size]||210),h=size==="custom"?Number(customH):({A4:297,A3:420,A5:210,"Letter":279,"Legal":356}[size]||297);return orientation==="landscape"?[h,w]:[w,h]};
 const [pageW,pageH]=dimensions();
 async function getPages(file){
  if(file.type.startsWith("image/"))return[file];
  if(file.type==="application/pdf"||file.name.toLowerCase().endsWith(".pdf")){
   const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;const pages=[];
   for(let n=1;n<=pdf.numPages;n++){const p=await pdf.getPage(n),v=p.getViewport({scale:1.6}),c=document.createElement("canvas");c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext("2d"),viewport:v}).promise;pages.push(c);}
   return pages;
  } throw Error("نوع الملف غير مدعوم");
 }
 async function runOCR(){
  if(!files.length)return setStatus("اختر ملفات أولاً.");setBusy(true);setText("");
  try{setStatus("تحميل محرك OCR...");const worker=await createWorker("ara+eng",1,{logger:m=>{if(m.status==="recognizing text")setStatus("استخراج النصوص "+Math.round(m.progress*100)+"%")}});
   let out="";for(const f of files){const pages=await getPages(f);for(let i=0;i<pages.length;i++){setStatus(`قراءة ${f.name} — ${i+1}/${pages.length}`);const r=await worker.recognize(pages[i]);out+="\n\n"+r.data.text;}}
   await worker.terminate();setText(out.trim());setStatus("اكتمل OCR. راجع النص ثم أنشئ التصميم.");
  }catch(e){setStatus("خطأ OCR: "+e.message)}finally{setBusy(false)}
 }
 async function generate(){
  if(!text.trim())return setStatus("استخرج النص أولاً.");setBusy(true);setStatus("يجري توليد الرسمة العلمية...");
  try{const r=await fetch("/api/generate-illustration",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,title,style})});const d=await r.json();if(!r.ok)throw Error(d.error||"تعذر التوليد");setImage(d.image);setStatus("تم توليد الرسمة. راجع الصفحة قبل الطباعة.");}
  catch(e){setStatus(e.message+" تأكد من إعداد الخادم ومفتاح API.");}finally{setBusy(false)}
 }
 function updatePalette(v){setStyle(v);const p=palettes[v];setBg(p.bg);setInk(p.ink);setAccent(p.accent)}
 const safe=s=>s;
 return <main className="wrap">
 <header><div><b className="logo">BioGraph <span>AI</span></b><small>مختبر التصميم العلمي الذكي</small></div><b>الأحياء • العلوم</b></header>
 <h1>حوّل كتابك إلى <em>تحفة علمية</em></h1><p className="intro">ارفع كتابك، استخرج نصوصه، وأنشئ رسومات علمية ثم صمّم صفحاتك بقياسات وألوان وإطارات قابلة للتخصيص.</p>
 <section className="panel"><h2>١ ـ بيانات الملزمة</h2><div className="grid">
 <label>عنوان الدرس<input value={title} onChange={e=>setTitle(e.target.value)}/></label>
 <label>اسم المدرس<input value={teacher} onChange={e=>setTeacher(e.target.value)} placeholder="اكتب اسم المدرس"/></label>
 <label>المادة الدراسية<input value={subject} onChange={e=>setSubject(e.target.value)}/></label>
 <label>المرحلة الدراسية<input value={stage} onChange={e=>setStage(e.target.value)} placeholder="مثلاً: السادس العلمي"/></label>
 <label>اسم المدرسة / المؤسسة<input value={school} onChange={e=>setSchool(e.target.value)} placeholder="اختياري"/></label>
 <label>الفصل أو الجزء<input value={term} onChange={e=>setTerm(e.target.value)} placeholder="مثلاً: الفصل الأول"/></label>
 </div></section>
 <section className="panel"><h2>٢ ـ قياسات الصفحة والطباعة</h2><div className="grid">
 <label>حجم الورق<select value={size} onChange={e=>setSize(e.target.value)}><option value="A4">A4 — 210 × 297 mm</option><option value="A3">A3 — 297 × 420 mm</option><option value="A5">A5 — 148 × 210 mm</option><option value="Letter">Letter — 216 × 279 mm</option><option value="Legal">Legal — 216 × 356 mm</option><option value="custom">قياس مخصص</option></select></label>
 <label>اتجاه الصفحة<select value={orientation} onChange={e=>setOrientation(e.target.value)}><option value="portrait">عمودي</option><option value="landscape">أفقي</option></select></label>
 <label>الهامش (mm)<input type="number" min="0" max="40" value={margin} onChange={e=>setMargin(e.target.value)}/></label>
 {size==="custom"&&<><label>العرض (mm)<input type="number" min="80" max="600" value={customW} onChange={e=>setCustomW(e.target.value)}/></label><label>الارتفاع (mm)<input type="number" min="100" max="900" value={customH} onChange={e=>setCustomH(e.target.value)}/></label></>}
 </div><p className="hint">المقاسات قابلة للتغيير، ويمكن حفظ النتيجة PDF من نافذة الطباعة. تأكد من اختيار نفس حجم الورق في إعدادات الطابعة.</p></section>
 <section className="panel"><h2>٣ ـ الألوان والإطار</h2><div className="grid">
 <label>قالب الألوان<select value={style} onChange={e=>updatePalette(e.target.value)}><option value="parchment">ورق قديم كلاسيكي</option><option value="ivory">عاجي هادئ</option><option value="blue">أزرق علمي</option><option value="green">أخضر نباتي</option><option value="rose">وردي هادئ</option><option value="dark">داكن ذهبي</option></select></label>
 <label>نوع الإطار<select value={frame} onChange={e=>setFrame(e.target.value)}><option value="classic">كلاسيكي مزدوج</option><option value="simple">إطار بسيط</option><option value="ornate">إطار مزخرف</option><option value="none">بدون إطار</option></select></label>
 <label>لون الخلفية<input type="color" value={bg} onChange={e=>setBg(e.target.value)}/></label>
 <label>لون النص<input type="color" value={ink} onChange={e=>setInk(e.target.value)}/></label>
 <label>لون العناوين والإطار<input type="color" value={accent} onChange={e=>setAccent(e.target.value)}/></label>
 </div></section>
 <section className="panel"><h2>٤ ـ رفع الكتاب واستخراج OCR</h2><input type="file" multiple accept="image/*,.pdf,application/pdf" onChange={e=>setFiles([...e.target.files])}/><p className="hint">يدعم صور JPG وPNG وملفات PDF، مع OCR عربي وإنجليزي.</p><button disabled={busy} onClick={runOCR}>استخراج النصوص OCR</button><textarea value={text} onChange={e=>setText(e.target.value)} placeholder="النص المستخرج يظهر هنا ويمكنك تعديله..."/></section>
 <section className="panel"><h2>٥ ـ توليد الرسومات العلمية</h2><button disabled={busy} onClick={generate}>توليد رسمة علمية بالذكاء الاصطناعي</button><p className="status">{status}</p></section>
 <section className="paper" style={{"--paper-bg":bg,"--paper-ink":ink,"--paper-accent":accent,"--paper-line":accent,"--paper-margin":`${Math.max(0,Number(margin)||0)}mm`,"--page-w":`${pageW}mm`,"--page-h":`${pageH}mm`,"--frame-style":frame}}>
 <div className="paper-border"><div className="paperhead"><b>{subject}</b><span>{school}</span><b>{stage}</b></div>
 <div className="teacher">إعداد المدرس: {teacher} {term&&" • "+term}</div>
 <h2>{title}</h2>{image&&<img className="generated" src={image} alt="رسمة علمية مولدة"/>}
 <div className="bodytext">{text||"سيظهر النص التعليمي هنا بعد استخراج OCR."}</div>
 <footer>{teacher} • {subject} • {stage}</footer></div></section>
 <button onClick={()=>window.print()}>طباعة / حفظ PDF</button>
 <p className="hint">المعاينة تقريبية على الشاشة. عند الطباعة اختر قياس الورق والاتجاه نفسيهما، وفعّل طباعة الخلفيات للحصول على الألوان.</p>
 </main>
}
createRoot(document.getElementById("root")).render(<App/>);
