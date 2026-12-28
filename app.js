"use strict";

// ---------- Built-in library and canon ----------
const options={
 setting:["a crowded downtown crosswalk at golden hour","an airport terminal moments before boarding","a quiet hospital corridor during the night shift","a boutique just before closing","a rain-soaked street beneath neon signs","a suburban kitchen during a family gathering","a formal gala in a restored hotel","a small-town café during the morning rush"],
 targetRole:["a confident young woman coordinating the room","an exhausted emergency-room nurse","a sharply dressed executive","a bride moments before walking down the aisle","a flight attendant greeting passengers","a local detective studying the crowd","a musician preparing to step onstage","a bookstore owner who knows everyone"],
 trigger:["a deliberate snap of his fingers","a whispered phrase in an unknown language","pressing two fingers against his wrist","closing his eyes and counting backward from three","drawing a small circle in the air","touching a silver coin in his pocket"],
 freezeVisual:["rain hangs motionless and fabric stops mid-sway","sound collapses into silence while dust floats like stars","people become living statues while screens continue glowing","the world loses color except for the Swapper","reflections continue moving a fraction too late","every clock stops at the same second"],
 cost:["memories from the borrowed life begin bleeding into his own","each swap erases one detail from his original life","the displaced Target awakens inside the Swapper's abandoned life","he cannot leave until he understands the role's emotional burden","the longer he stays, the harder it becomes to remember his real name","one person in every life can see the truth"],
 complication:["the Target was expected to make a life-changing decision","someone close to the Target senses a subtle difference","the Swapper inherits an urgent responsibility with no context","the frozen Target begins moving before time resumes","the life looks perfect but contains a hidden danger","the Swapper discovers the Target was planning to disappear"],
 ending:["Someone smiles and says, “There you are. We were waiting for you.”","A loved one takes his hand and calls him by the Target's name.","His phone unlocks to a life he has never seen.","His reflection is the only place his original stature remains.","A stranger whispers, “You do not belong here.”","The displaced Target opens their eyes somewhere else."],
 tone:["dreamlike and emotionally intimate","mysterious urban fantasy","tense psychological suspense","playful magical realism","melancholy and reflective","romantic, uncanny, and quietly dangerous"],
 camera:["smooth handheld tracking with subtle smartphone realism","a slow cinematic push-in with shallow depth of field","a continuous Steadicam move through frozen time","restrained 35mm film texture with soft grain","intimate close-ups followed by one wide reveal","a floating camera circling the frozen subjects"],
 duration:["10-second vertical video","15-second vertical video","20-second cinematic short","30-second micro-scene","60-second proof-of-concept sequence"]
};
const labels={setting:"Setting",targetRole:"Target Role",trigger:"Freeze Trigger",freezeVisual:"Frozen World",cost:"Magical Cost",complication:"Complication",ending:"Final Beat",tone:"Tone",camera:"Camera",duration:"Duration"};
const rules=[
 ["Identity continuity","The Swapper retains his own recognizable face, expressions, voice identity, and inner consciousness."],
 ["Physical footprint","The spell recalibrates height, eye line, frame, proportions, limb length, hands, feet, posture, and weight distribution to the Target's spatial footprint."],
 ["No exact body copy","The calibrated body remains a scaled, life-compatible version of the Swapper rather than an anatomical duplicate of the Target."],
 ["Wardrobe continuity","The complete Target wardrobe and personal styling fit the calibrated Swapper naturally, including footwear, jewelry, glasses, hosiery, accessories, and carried items."],
 ["Movement familiarity","The spell grants balance, walking mechanics, dominant-hand adaptation, and practical familiarity with the Target's clothing and footwear."],
 ["No personal knowledge","The spell does not automatically grant names, passwords, relationships, memories, emotional history, or professional knowledge."],
 ["Reality rewrite","Only after time resumes, records, relationships, photographs, and collective memory accept the Swapper as the Target."],
 ["Audience rule","The audience may see the Swapper's preserved identity while characters perceive the original Target, according to the selected visual treatment."],
 ["Physical exchange","The Swapper must physically occupy the exact position and role of the frozen Target. No teleportation shortcut."],
 ["Target displacement","The Target is physically moved out of position and remains part of the story's magical consequence."]
];
const beats=[
 ["Notice","The Swapper notices a life that draws his attention."],["Freeze","He performs the trigger. Motion and sound collapse."],
 ["Approach","He moves alone through the suspended world and studies the Target."],["Exchange","He moves the Target aside and occupies the exact position."],
 ["Wardrobe","The clothing and personal items transfer through physical exchange or controlled magic."],["Calibration","His body quietly restructures to the Target's physical footprint while his identity remains recognizable."],
 ["Resume","Time restarts. Reality rewrites itself without spectacle."],["First Contact","Someone immediately treats him as the Target."],
 ["Consequence","The new life's complication or magical cost surfaces."]
];
const sliderDefs=[["height","Height & eye line",100],["proportions","Body proportions",100],["wardrobe","Wardrobe fit",100],["posture","Posture & weight distribution",100],["movement","Walking & balance",85],["muscle","Practical muscle memory",75],["memories","Target memories",0],["personality","Target personality",0],["knowledge","Target knowledge",0]];
const wardrobeMethods=[
 "Physical clothing exchange during frozen time, followed by magical tailoring",
 "Wardrobe transfers in a restrained pulse of magic during calibration",
 "The Swapper dresses in the Target's clothing before occupying the exact footprint"
];
const groups=[["The moment",["setting","targetRole"]],["The magic",["trigger","freezeVisual","cost"]],["The fallout",["complication","ending"]],["The film",["tone","camera","duration"]]];
const steps=["cast","scene","swap","prompt"];
const stepNames={cast:"Cast",scene:"Scene",swap:"Swap",prompt:"Prompt"};

// ---------- State ----------
const $=id=>document.getElementById(id);
const store={
 get(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}},
 set(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{/* storage unavailable */}}
};
function freshState(){
 return {
  premise:"",custom:"",
  swapper:{name:"The Swapper",stature:"",notes:""},target:{name:"",stature:"",notes:""},
  story:Object.fromEntries(Object.keys(options).map(k=>[k,options[k][0]])),locked:{},
  calibration:Object.fromEntries(sliderDefs.map(([,label,value])=>[label,value])),
  wardrobeMethod:wardrobeMethods[0],
  wardrobeItems:"Complete visible outfit, underlayers where relevant, shoes, hosiery, jewelry, glasses, watch, handbag, hair accessories, and carried personal items.",
  rules:rules.map(r=>r[1]),
  beats:null // null means the default storyboard
 };
}
// Accepts autosaves and project files, including ones saved by version 1.
function parseProject(p){
 if(!p||typeof p!=="object"||Array.isArray(p)||!p.story)throw new Error("Not a project file");
 const s=freshState(),text=(v,d)=>typeof v==="string"?v:d;
 for(const k of ["premise","custom","wardrobeMethod","wardrobeItems"])s[k]=text(p[k],s[k]);
 for(const who of ["swapper","target"])for(const k of ["name","stature","notes"])s[who][k]=text(p[who]?.[k],s[who][k]);
 // Version 1 saved the role as the name when the name was blank.
 if(s.target.name===p.story.targetRole)s.target.name="";
 for(const k of Object.keys(options)){s.story[k]=text(p.story[k],s.story[k]);if(p.locked?.[k]===true)s.locked[k]=true}
 for(const k of Object.keys(s.calibration)){const n=p.calibration?.[k];if(typeof n==="number"&&n>=0&&n<=100)s.calibration[k]=n}
 if(Array.isArray(p.rules))s.rules=s.rules.filter(r=>p.rules.includes(r));
 if(Array.isArray(p.beats)){const b=p.beats.filter(x=>Array.isArray(x)&&typeof x[0]==="string"&&typeof x[1]==="string").map(x=>[x[0],x[1]]);if(b.length)s.beats=b}
 return s;
}
let state;
try{state=parseProject(store.get("rssProject",null))}catch{state=freshState()}
const loadIdeas=()=>{const all=store.get("rssIdeas",[]);return Array.isArray(all)?all.filter(i=>i&&typeof i.text==="string"&&options[i.category]):[]};
let ideas=loadIdeas();
let format="cinematic",step="cast",openField="",draft=null,showDraft=false;
let ai="none",defaultModel="",sessionToken="";
try{sessionToken=sessionStorage.getItem("rssToken")||""}catch{/* storage unavailable */}
const photos={swapper:"",target:""};
let projectId=0,lastProjectId=0; // lets a late AI answer be matched to the project it was for

const getPath=path=>path.split(".").reduce((o,k)=>o[k],state);
function setPath(path,value){const keys=path.split("."),last=keys.pop();keys.reduce((o,k)=>o[k],state)[last]=value}

// Applies a set of changes and offers one-click undo for just those fields.
function applyPatch(patch,message){
 const before=Object.fromEntries(Object.keys(patch).map(p=>[p,getPath(p)]));
 Object.entries(patch).forEach(([p,v])=>setPath(p,v));
 sync();renderBeats();
 toast(message,()=>{Object.entries(before).forEach(([p,v])=>setPath(p,v));sync();renderBeats()});
}

// ---------- Rendering ----------
function choicesFor(field){
 return [...ideas.filter(i=>i.category===field).map(i=>({text:i.text,ai:true})),...options[field].map(text=>({text}))];
}
function renderStory(){
 $("storyGroups").innerHTML=groups.map(([title,fields])=>`<div class="group"><h3>${title}</h3>${fields.map(k=>`
  <div class="story" id="row_${k}">
   <label for="story_${k}">${labels[k]}</label>
   <textarea id="story_${k}" data-bind="story.${k}" rows="1"></textarea>
   <div class="tools"><button data-action="toggle-choices" data-field="${k}" aria-expanded="false" aria-label="Ideas for ${labels[k]}">Ideas</button><button data-action="shuffle" data-field="${k}" aria-label="Shuffle ${labels[k]}">Shuffle</button><button data-action="lock" data-field="${k}" aria-pressed="false" aria-label="Lock ${labels[k]}">Lock</button></div>
   <div class="choices" hidden></div>
  </div>`).join("")}</div>`).join("");
}
function renderChoices(){
 for(const k of Object.keys(options)){
  const row=$("row_"+k),open=openField===k,host=row.querySelector(".choices");
  row.querySelector("[data-action=toggle-choices]").setAttribute("aria-expanded",open);
  host.hidden=!open;
  host.innerHTML=open?`<button class="btn ai" data-ai="options" data-field="${k}">Get new ideas from AI</button>`+choicesFor(k).map((c,i)=>`<button class="pick" data-action="pick" data-field="${k}" data-index="${i}">${escapeHtml(c.text)}${c.ai?"<small>AI</small>":""}</button>`).join(""):"";
 }
}
function renderSwap(){
 $("wardrobeMethod").innerHTML=wardrobeMethods.map(m=>`<option>${escapeHtml(m)}</option>`).join("");
 $("sliders").innerHTML=sliderDefs.map(([id,label])=>`<div class="slider"><label for="cal_${id}">${label}<output id="val_${id}"></output></label><input id="cal_${id}" type="range" min="0" max="100" data-cal="${label}"></div>`).join("");
 $("ruleList").innerHTML=rules.map((r,i)=>`<label class="rule"><input id="rule_${i}" type="checkbox" data-rule="${i}"><div>${r[0]}<span>${r[1]}</span></div></label>`).join("");
}
function renderBeats(){
 $("beats").innerHTML=(state.beats||beats).map((b,i)=>`<div class="beat"><span>${i+1}</span><input data-beat="${i}" data-part="0" aria-label="Beat ${i+1} title" value="${escapeHtml(b[0])}"><textarea data-beat="${i}" data-part="1" rows="1" aria-label="Beat ${i+1} description">${escapeHtml(b[1])}</textarea></div>`).join("");
}
function renderSummary(){
 const s=state.story,name=(v,fallback,cls)=>`<span class="${cls}">${escapeHtml(v||fallback)}</span>`;
 $("summary").innerHTML=`<p>In ${escapeHtml(s.setting)}, ${name(state.swapper.name,"the Swapper","c-swapper")} trades places with ${name(state.target.name||s.targetRole,"the Target","c-target")}.</p><p>But ${escapeHtml(s.complication)}, and ${escapeHtml(s.cost)}.</p><p>${escapeHtml(s.ending)}</p><p class="meta">${escapeHtml(s.duration)}, ${escapeHtml(s.tone)}</p>`;
}
function currentPrompt(){
 const base=buildPrompt(format);
 const fresh=!!draft&&draft.format===format&&draft.base===base;
 return {base,fresh,text:fresh&&showDraft?draft.text:base};
}
function renderPrompt(){
 const p=currentPrompt(),note=$("draftNote");
 $("promptOutput").textContent=p.text;
 $("polishBtn").hidden=format==="json";
 note.hidden=!draft||draft.format!==format;
 if(note.hidden)return;
 note.innerHTML=p.fresh
  ?`${showDraft?"Showing the AI rewrite. Check that nothing you need was dropped.":"Showing the original."} <button class="link" data-action="toggle-draft">${showDraft?"Show original":"Show AI rewrite"}</button>`
  :"The project changed after the last AI rewrite, so this is the original. Rewrite again to refresh it.";
}
function sync(){
 document.querySelectorAll("[data-bind]").forEach(el=>{const v=getPath(el.dataset.bind);if(el.value!==v)el.value=v});
 for(const [id,label] of sliderDefs){$("cal_"+id).value=state.calibration[label];$("val_"+id).textContent=state.calibration[label]+"%"}
 rules.forEach((r,i)=>$("rule_"+i).checked=state.rules.includes(r[1]));
 $("ruleCount").textContent=`${state.rules.length} of ${rules.length} on`;
 $("beatCount").textContent=`${(state.beats||beats).length} beats, ${state.beats?"customized":"default"}`;
 for(const k of Object.keys(options)){
  const locked=!!state.locked[k],row=$("row_"+k),lock=row.querySelector("[data-action=lock]");
  row.classList.toggle("locked",locked);$("story_"+k).readOnly=locked;
  lock.textContent=locked?"Locked":"Lock";lock.setAttribute("aria-pressed",locked);
  row.querySelector("[data-action=shuffle]").disabled=locked;
 }
 renderSummary();renderPrompt();store.set("rssProject",state);
}
function showStep(id,scroll=true){
 step=steps.includes(id)?id:"cast";
 document.querySelectorAll(".step").forEach(s=>s.classList.toggle("active",s.id===step));
 document.querySelectorAll("[data-step]").forEach(b=>b.dataset.step===step?b.setAttribute("aria-current","step"):b.removeAttribute("aria-current"));
 const i=steps.indexOf(step),next=document.querySelector("[data-action=next]"),back=document.querySelector("[data-action=back]");
 back.style.visibility=i?"visible":"hidden";next.hidden=i===steps.length-1;
 if(!next.hidden)next.textContent=`Next: ${stepNames[steps[i+1]]}`;
 if(scroll)window.scrollTo(0,0);
}
function renderAi(){
 $("aiDot").classList.toggle("on",ai!=="none");
 $("aiLabel").textContent=ai==="none"?"Connect AI":"AI connected";
 $("aiDetail").textContent=ai==="server"?"Using the key configured on the server. You can connect a different key for this tab.":ai==="session"?"Using the key you connected in this tab.":"Add a key to turn on the AI buttons. Everything else works without one.";
 if(!$("model").value)$("model").value=store.get("rssModel","")||defaultModel;
}

// ---------- AI ----------
async function api(path,payload){
 let r;
 try{r=await fetch(path,{method:payload?"POST":"GET",headers:{...(payload&&{"Content-Type":"application/json"}),"X-Session-Token":sessionToken},body:payload&&JSON.stringify(payload)})}
 catch{throw new Error("The studio server is not running. Start it with npm start.")}
 const j=await r.json().catch(()=>null);
 if(!r.ok||!j)throw Object.assign(new Error(j?.error||"The request failed. Try again."),{status:r.status});
 return j;
}
async function refreshStatus(){
 try{const s=await api("/api/status");ai=s.ai;defaultModel=s.defaultModel}
 // GitHub Pages serves the files without server.mjs, so AI cannot be connected there.
 catch(e){ai=e.status===404?"unavailable":"none"}
 $("staticNote").hidden=ai!=="unavailable";
 $("aiButton").hidden=ai==="unavailable";
 renderAi();
}
// What the AI sees. Photos never leave the browser.
function projectForAi(){
 const {premise,custom,swapper,target,story,wardrobeItems,wardrobeMethod,calibration,rules}=state;
 return structuredClone({premise,custom,swapper,target,story,wardrobeItems,wardrobeMethod,calibration,rules});
}
// Drops any field the user edited or locked while the request was running.
function keepUntouched(patch,before){
 return Object.fromEntries(Object.entries(patch).filter(([p])=>getPath(p)===before[p]&&!(p.startsWith("story.")&&state.locked[p.slice(6)])));
}
const aiTasks={
 character(btn){
  const who=btn.dataset.who;
  return {input:{who,project:projectForAi()},paths:[`${who}.stature`,`${who}.notes`],
   patch:o=>({[`${who}.stature`]:o.stature,[`${who}.notes`]:o.notes}),done:`${who==="swapper"?"Swapper":"Target"} developed.`};
 },
 scene(){
  const fields=Object.keys(options).filter(k=>!state.locked[k]);
  return {input:{fields,project:projectForAi()},paths:fields.map(k=>"story."+k),
   patch:o=>Object.fromEntries(fields.map(k=>["story."+k,o.story[k]])),done:"Scene written."};
 },
 wardrobe(){return {input:{project:projectForAi()},paths:["wardrobeItems"],patch:o=>({wardrobeItems:o.items}),done:"Outfit designed."}},
 storyboard(){return {input:{project:projectForAi()},paths:["beats"],patch:o=>({beats:o.beats}),done:"Storyboard tailored to this scene."}},
 options(btn){
  const field=btn.dataset.field;
  return {input:{field,project:projectForAi(),avoid:choicesFor(field).map(c=>c.text)},apply(o){
   const known=new Set(choicesFor(field).map(c=>c.text)),added=o.ideas.filter(t=>!known.has(t));
   ideas=[...added.map(text=>({category:field,text})),...loadIdeas()].slice(0,300);
   store.set("rssIdeas",ideas);renderChoices();
   toast(added.length?`${added.length} new ideas for ${labels[field].toLowerCase()}.`:"No new ideas this time. Try again.");
  }};
 },
 polish(){
  const base=buildPrompt(format),at=format;
  return {input:{text:base},apply(o){draft={format:at,base,text:o.prompt};showDraft=true;renderPrompt();toast("Prompt rewritten.")}};
 }
};
const running=new Set();
async function runAi(btn){
 if(ai==="unavailable")return toast("AI works in the live studio, linked at the top of this page.");
 if(ai==="none"){$("settings").showModal();return}
 const name=btn.dataset.ai,id=[name,btn.dataset.who,btn.dataset.field].join(":");
 if(running.has(id))return;
 const task=aiTasks[name](btn),label=btn.textContent,forProject=projectId;
 const before=Object.fromEntries((task.paths||[]).map(p=>[p,getPath(p)]));
 running.add(id);btn.disabled=true;btn.textContent="Writing…";
 try{
  const out=await api("/api/ai",{task:name,input:task.input,model:$("model").value.trim()});
  // New ideas go to the shared library, so they are still useful in another project.
  if(projectId!==forProject&&name!=="options")toast("The AI answer was for the previous project, so it was not used.");
  else if(task.apply)task.apply(out);
  else{
   const all=task.patch(out),patch=keepUntouched(all,before),skipped=Object.keys(all).length-Object.keys(patch).length;
   applyPatch(patch,task.done+(skipped?" Your edits made meanwhile were kept.":""));
  }
 }catch(e){toast(e.message);refreshStatus()}
 finally{running.delete(id);btn.disabled=false;btn.textContent=label}
}

// ---------- Actions ----------
function shuffled(field){
 const pool=choicesFor(field).map(c=>c.text).filter(t=>t!==state.story[field]);
 return pool[Math.floor(Math.random()*pool.length)];
}
function save(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function clearPhotos(){document.querySelectorAll(".drop img").forEach(i=>{URL.revokeObjectURL(i.src);i.remove()});document.querySelectorAll(".drop input").forEach(i=>i.value="");photos.swapper=photos.target="";renderPrompt()}
// Photos belong to the project being replaced, so they leave and return with it.
function replaceState(next,message){
 const old={state,projectId,photos:{...photos},images:[...document.querySelectorAll(".drop img")].map(img=>[img.parentElement,img])};
 const swapIn=(nextState,id,names,images)=>{
  state=nextState;projectId=id;Object.assign(photos,names);
  document.querySelectorAll(".drop img").forEach(i=>i.remove());
  document.querySelectorAll(".drop input").forEach(i=>i.value="");
  images.forEach(([drop,img])=>drop.appendChild(img));
  sync();renderBeats();
 };
 swapIn(next,++lastProjectId,{swapper:"",target:""},[]);
 toast(message,()=>swapIn(old.state,old.projectId,old.photos,old.images));
}
const actions={
 "open-settings":()=>$("settings").showModal(),
 back:()=>showStep(steps[steps.indexOf(step)-1]),
 next:()=>showStep(steps[steps.indexOf(step)+1]),
 "clear-photos":clearPhotos,
 "toggle-choices":b=>{openField=openField===b.dataset.field?"":b.dataset.field;renderChoices()},
 pick:b=>{
  const k=b.dataset.field;
  if(state.locked[k])return toast(`Unlock ${labels[k].toLowerCase()} to change it.`);
  setPath("story."+k,choicesFor(k)[b.dataset.index].text);openField="";renderChoices();sync();$("story_"+k).focus();
 },
 shuffle:b=>{setPath("story."+b.dataset.field,shuffled(b.dataset.field));sync()},
 lock:b=>{const k=b.dataset.field;if(state.locked[k])delete state.locked[k];else state.locked[k]=true;sync()},
 "shuffle-all":()=>{
  const free=Object.keys(options).filter(k=>!state.locked[k]);
  if(!free.length)return toast("Every part is locked. Unlock one to shuffle.");
  applyPatch(Object.fromEntries(free.map(k=>["story."+k,shuffled(k)])),"Scene shuffled.");
 },
 "reset-beats":()=>applyPatch({beats:null},"Default beats restored."),
 "toggle-draft":()=>{showDraft=!showDraft;renderPrompt()},
 copy:async()=>{try{await navigator.clipboard.writeText(currentPrompt().text);toast("Prompt copied.")}catch{toast("Copy was blocked. Select the prompt text and copy it.")}},
 download:()=>save("reality-swap-prompt.txt",currentPrompt().text,"text/plain"),
 save:()=>save("reality-swap-project.json",JSON.stringify(state,null,2),"application/json"),
 new:()=>replaceState(freshState(),"Started a new project."),
 "clear-ideas":()=>{ideas=[];store.set("rssIdeas",ideas);renderChoices();toast("Saved AI ideas deleted.")},
 connect:async()=>{
  const key=$("apiKey").value.trim();
  if(!key)return toast("Paste a key first.");
  try{
   sessionToken=(await api("/api/session-key",{key})).sessionToken;
   try{sessionStorage.setItem("rssToken",sessionToken)}catch{/* storage unavailable */}
   $("apiKey").value="";await refreshStatus();$("settings").close();toast("Key connected. It is checked on first use.");
  }catch(e){toast(e.message)}
 }
};
let toastTimer;
function toast(message,undo){
 const t=$("toast"),b=t.querySelector("button");
 // An open dialog covers the page, so the message has to live inside it.
 ($("settings").open?$("settings"):document.body).appendChild(t);
 t.querySelector("span").textContent=message;b.hidden=!undo;
 b.onclick=()=>{undo();t.classList.remove("show")};
 t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),undo?8000:3500);
}
function showPhoto(who,file,drop){
 if(!file)return;
 if(!file.type.startsWith("image/"))return toast("Choose an image file.");
 drop.querySelectorAll("img").forEach(i=>{URL.revokeObjectURL(i.src);i.remove()});
 const img=document.createElement("img");img.src=URL.createObjectURL(file);img.alt=`${who==="swapper"?"Swapper":"Target"} photo`;drop.appendChild(img);
 photos[who]=file.name;renderPrompt();
}

// ---------- Events ----------
function bind(){
 document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.step)showStep(b.dataset.step);
  else if(b.dataset.ai)runAi(b);
  else if(b.dataset.format){format=b.dataset.format;renderFormat();renderPrompt()}
  else if(b.dataset.action)actions[b.dataset.action](b);
 });
 document.addEventListener("input",e=>{
  const d=e.target.dataset;
  if(d.bind)setPath(d.bind,e.target.value);
  else if(d.cal)state.calibration[d.cal]=Number(e.target.value);
  else if(d.rule){const on=new Set(state.rules),r=rules[d.rule][1];e.target.checked?on.add(r):on.delete(r);state.rules=rules.map(x=>x[1]).filter(x=>on.has(x))}
  else if(d.beat){state.beats=(state.beats||beats).map(b=>[...b]);state.beats[d.beat][d.part]=e.target.value}
  else return;
  sync();
 });
 document.querySelectorAll("[data-drop]").forEach(drop=>{
  const who=drop.dataset.drop,input=drop.querySelector("input");
  input.onchange=()=>showPhoto(who,input.files[0],drop);
  ["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("drag")}));
  ["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("drag")}));
  drop.addEventListener("drop",e=>showPhoto(who,e.dataTransfer.files[0],drop));
 });
 $("loadProject").onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{replaceState(parseProject(JSON.parse(await file.text())),"Project loaded.")}catch{toast("That file is not a Reality Swap project.")}
  e.target.value="";
 };
 $("model").onchange=e=>store.set("rssModel",e.target.value.trim());
 $("settings").querySelector("form").onsubmit=e=>{if(e.submitter?.value!=="close"){e.preventDefault();actions.connect()}};
 $("apiKey").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();actions.connect()}};
}
function renderFormat(){document.querySelectorAll("[data-format]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.format===format))}

// ---------- Prompt templates ----------
function context(){
 const {swapper,target,story}=state;
 return {
  swapper:{...swapper,name:swapper.name||"The Swapper",cref:photos.swapper||"REFERENCE A"},
  target:{...target,name:target.name||story.targetRole,cref:photos.target||"REFERENCE B"},
  story,calibration:state.calibration,wardrobeMethod:state.wardrobeMethod,wardrobeItems:state.wardrobeItems,
  rules:state.rules,custom:state.custom,storyboard:state.beats||beats
 };
}
function capitalize(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function escapeHtml(s){return s.replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function buildPrompt(format){
 const c=context(),s=c.story;
 const board=c.storyboard.map((b,i)=>`${i+1}. ${b[0]}: ${b[1]}`).join("\n");
 const cref=`Use attached ${c.swapper.cref} as SWAPPER CREF and attached ${c.target.cref} as TARGET CREF.

SWAPPER CREF ROLE
Preserve ${c.swapper.name}'s recognizable facial identity, expressions, voice identity, and inner consciousness.${c.swapper.stature?` Original stature: ${c.swapper.stature}.`:""}${c.swapper.notes?` Identity notes: ${c.swapper.notes}`:""}

TARGET CREF ROLE
Use the Target as the source for social identity, height, physical footprint, wardrobe, styling, hairstyle, accessories, posture, environment, and life context.${c.target.stature?` Target stature: ${c.target.stature}.`:""}${c.target.notes?` Target notes: ${c.target.notes}`:""}`;
 const cal=`PHYSICAL CALIBRATION
Rebuild the Swapper as a scaled, life-compatible version of himself inside the Target's physical footprint. Match the Target's height and eye line, frame scale, limb length, hand and foot size, posture, center of gravity, weight distribution, and spatial presence. Preserve the Swapper's own recognizable face and identity. Do not create an exact anatomical duplicate of the Target.

Calibration settings:
${Object.entries(c.calibration).map(([k,v])=>`- ${k}: ${v}%`).join("\n")}

WARDROBE
${c.wardrobeMethod}. Transfer and naturally fit: ${c.wardrobeItems}
All seams, hems, waistbands, sleeves, shoes, hosiery, jewelry, glasses, and accessories must fit the calibrated body correctly. No stretching, clipping, floating fabric, oversized footwear, incorrect hem lengths, or anatomy conflicts.`;
 const universe=`CANONICAL RULES
${c.rules.map(x=>"- "+x).join("\n")}`;
 let out="";
 if(format==="cinematic"){
 out=`Create a ${s.duration} with a ${s.tone} atmosphere.

${cref}

SCENE
The scene takes place in ${s.setting}. The Swapper notices ${state.target.name?`${c.target.name}, ${s.targetRole}`:s.targetRole}. He freezes time using ${s.trigger}. ${capitalize(s.freezeVisual)}.

He moves through the silent frozen environment, physically relocates the Target, transfers the Target's clothing and personal items, and occupies the exact footprint they left behind.

${cal}

Time resumes. Everyone instantly accepts the Swapper as the Target and remembers him as having always occupied this life. The immediate complication is that ${s.complication}. The magical cost is that ${s.cost}.

Film with ${s.camera}. Show the physical exchange and calibration clearly but elegantly. The calibration should feel quiet, precise, and uncanny rather than grotesque or explosive.

FINAL BEAT
${s.ending}${state.beats?`\n\nSTORYBOARD\n${board}`:""}

${universe}

NEGATIVE CONSTRAINTS
No face swap that replaces the Swapper's identity. No full transformation into an exact copy of the Target. No preserved original height when calibration is active. No mismatched clothing scale. No instant unexplained teleportation. No missing Target. No accidental duplication of either person.${c.custom?`\n\nCUSTOM DIRECTION\n${c.custom}`:""}`;
 } else if(format==="structured"){
 out=`REALITY SWAP PRODUCTION PROMPT

FORMAT
- ${s.duration}
- Tone: ${s.tone}
- Camera: ${s.camera}

REFERENCES
${cref}

STORY ACTION
1. Location: ${s.setting}
2. Target role: ${s.targetRole}
3. Freeze trigger: ${s.trigger}
4. Frozen visual: ${s.freezeVisual}
5. Physical exchange: move Target aside, transfer wardrobe and items, occupy exact footprint
6. Calibration: apply the settings below before time resumes
7. Reality rewrite: everyone accepts the Swapper as the Target
8. Complication: ${s.complication}
9. Cost: ${s.cost}
10. Ending: ${s.ending}

STORYBOARD
${board}

${cal}

${universe}

PROHIBITIONS
- No replacement of the Swapper's recognizable face
- No exact anatomical duplication of the Target
- No incorrect eye line, footwear size, garment fit, or environmental scale
- No body horror
- No teleportation shortcut
- No vanished or duplicated Target${c.custom?`\n\nCUSTOM DIRECTION\n${c.custom}`:""}`;
 } else if(format==="image"){
 out=`Create a single cinematic still from the Reality Swap sequence.

${cref}

MOMENT
Show the instant immediately after physical calibration but before time resumes in ${s.setting}. The displaced Target remains frozen nearby. The Swapper stands in the Target's exact former position, wearing the Target's complete wardrobe and accessories.

${cal}

The Swapper must retain his own recognizable face while matching the Target's height, eye line, body scale, posture, shoe size, and spatial footprint. ${capitalize(s.freezeVisual)}. Visual tone: ${s.tone}. Camera treatment: ${s.camera}.

The image must communicate that the wardrobe belongs to the Target yet now fits the calibrated Swapper perfectly. No text, labels, split screen, diagrams, body horror, face replacement, floating clothing, or duplicate people.${c.custom?`\n\nAdditional direction: ${c.custom}`:""}`;
 } else {
 out=JSON.stringify({title:"Reality Swap Studio Prompt",references:{swapper:c.swapper,target:c.target},scene:s,storyboard:c.storyboard.map(([title,description])=>({title,description})),physical_calibration:c.calibration,wardrobe:{method:c.wardrobeMethod,items:c.wardrobeItems},canonical_rules:c.rules,custom_direction:c.custom,negative_constraints:["Preserve Swapper facial identity","Do not exact-copy Target anatomy","No mismatched eye line or wardrobe fit","No body horror","No teleportation shortcut","No duplicated or missing Target"]},null,2);
 }
 return out;
}

renderStory();renderChoices();renderSwap();renderBeats();renderFormat();bind();sync();showStep("cast",false);refreshStatus();
