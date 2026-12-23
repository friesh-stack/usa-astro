/* Pflanzkalender nach dem Mond. Rechnet im Browser mit Astronomy Engine (Don Cross, MIT). Einstellungen kommen aus G (bau/garten.py) */
"use strict";
const A=Astronomy,$=i=>document.getElementById(i),TG=864e5,rev=x=>((x%360)+360)%360,T=G.t,US=G.land==="US";
const lies=(k,d)=>{try{return localStorage.getItem("garten_"+k)||d}catch(e){return d}},merk=(k,v)=>{try{localStorage.setItem("garten_"+k,v)}catch(e){}};
let reg=G.regionen.find(r=>r.id===lies("reg",G.start))||G.regionen.find(r=>r.id===G.start),art=US?"zeichen":lies("art","zeichen"),lfEigen=lies("lf_"+reg.id,""),woche=0,monat=0,wahl=0,grp="";
const tz=()=>reg.tz||"Europe/Berlin";
/* Kalendertage der gewählten Zeitzone */
const teile=(ms,z)=>{const p={};new Intl.DateTimeFormat("en-US",{timeZone:z,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric"}).formatToParts(ms).forEach(x=>p[x.type]=+x.value);return p};
const beginn=u=>{let t=u;for(let k=0;k<3;k++){const p=teile(t,tz());t+=u-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)}return t};
const heuteU=()=>{const p=teile(Date.now(),tz());return Date.UTC(p.year,p.month-1,p.day)};
const dat=(u,o)=>new Date(u).toLocaleDateString(G.lok,{timeZone:"UTC",...o}),uhr=ms=>new Date(ms).toLocaleTimeString(G.lok,{timeZone:tz(),hour:"numeric",minute:"2-digit"});
/* Mond */
const lon=ms=>A.EclipticGeoMoon(new Date(ms)).lon,phase=ms=>A.MoonPhase(new Date(ms)),dek=ms=>A.EquatorFromVector(A.GeoMoon(new Date(ms))).dec;
const STERN=[[28.7,0],[53.4,1],[90.1,2],[118,3],[138,4],[173.9,5],[217.8,6],[241,7],[266.2,8],[299.7,9],[327.5,10],[351.6,11]];/* Grenzen der Sternbilder auf der Ekliptik, J2000 */
const zeichen=ms=>{const l=lon(ms);if(art==="zeichen")return Math.floor(l/30);const x=rev(l-.01397*(new Date(ms).getUTCFullYear()-2000));let z=11;for(const[g,n]of STERN)if(x>=g)z=n;return z};
const TYP=z=>US?[0,2,0,2,0,0,1,2,0,1,0,2][z]:["f","w","b","l"][z%4];
let cache={},NAECHSTE=[];
function tag(u){if(cache[u])return cache[u];const a=beginn(u),b=beginn(u+TG),S=[];let t=a,z=zeichen(a);
 for(let x=a+3*36e5;t<b;x+=3*36e5){const y=Math.min(x,b),n=zeichen(y);if(n!==z){let p=y-3*36e5<a?a:y-3*36e5,q=y;for(let i=0;i<14;i++){const m=(p+q)/2;zeichen(m)===z?p=m:q=m}S.push({a:t,b:q,z});t=q;z=n}if(y===b){S.push({a:t,b,z});break}}
 const hell=s=>Math.max(0,Math.min(s.b,a+20*36e5)-Math.max(s.a,a+6*36e5)),h=S.reduce((m,s)=>hell(s)>hell(m)?s:m),mi=a+12*36e5,ph=phase(mi),p0=phase(a),p1=phase(b);let ev=null;
 for(const w of[0,90,180,270])if(rev(w-p0)<rev(p1-p0)&&rev(p1-p0)<40){const e=A.SearchMoonPhase(w,new Date(a),2);if(e)ev={w,t:e.date.getTime()}}
 return cache[u]={u,S,z:h.z,typ:TYP(h.z),ph,zu:ph<180,ab:dek(mi+36e5*6)<dek(mi-36e5*6),q:Math.floor(ph/90),ev,licht:Math.round((1-Math.cos(ph*Math.PI/180))*50)}}
/* Frosttage und Zeitfenster */
const frost=(j,w)=>{const s=(w==="l"&&lfEigen||reg[w]).split("-").slice(-2).map(Number);return Date.UTC(j,s[0]-1,s[1])};
function fenster(c,j){return c.f.map(([op,w,a,b])=>w==="i"?{op,a:Date.UTC(j,0,1),b:Date.UTC(j,11,31),immer:1}:{op,a:frost(j,w)+a*7*TG,b:frost(j,w)+b*7*TG})}
const alleF=(c,u)=>{const j=new Date(u).getUTCFullYear();return[j-1,j,j+1].flatMap(y=>fenster(c,y))};
const offen=(c,u)=>{const o=alleF(c,u).filter(f=>u>=f.a&&u<=f.b);return o.filter((f,i)=>o.findIndex(x=>x.op===f.op)===i)};
/* Wie gut passt der Mond? 2 sehr gut, 1 gut, 0 nicht */
function guete(c,op,d){if(US){if(d.q===3||!d.typ)return 0;const s={l:0,b:1,f:1,w:2,d:2}[c.v||c.g],g=d.q===s;return g&&d.typ===2?2:g||(s<2&&d.q<2&&d.typ===2)?1:0}
 if(d.typ!==c.g)return 0;if(art==="stern")return op==="p"?(d.ab?2:1):2;const r=c.g==="w"?!d.zu:d.zu;return r||(op==="p"&&d.ab)?2:1}
const dran=d=>G.pflanzen.flatMap(c=>offen(c,d.u).map(f=>({c,op:f.op,q:guete(c,f.op,d),immer:f.immer}))).filter(x=>x.q).sort((a,b)=>b.q-a.q||(a.immer?1:0)-(b.immer?1:0));
function naechster(c,ab){let erst=null;for(let u=ab;u<ab+400*TG;u+=TG){const o=offen(c,u);if(!o.length){if(erst)return erst;continue}const d=tag(u);for(const f of o){const q=guete(c,f.op,d);if(q===2)return{u,op:f.op,q};if(q&&!erst)erst={u,op:f.op,q}}if(erst&&u-erst.u>16*TG)return erst}return erst}
/* Anzeige */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const mondP=(ph,r,cx,cy)=>{const k=Math.cos(ph*Math.PI/180),zu=ph<180,x=Math.abs(k)*r;return`M${cx} ${cy-r}A${r} ${r} 0 0 ${zu?1:0} ${cx} ${cy+r}A${x} ${r} 0 0 ${(k>0)===zu?0:1} ${cx} ${cy-r}Z`};
const mond=(ph,g=34)=>`<svg class="mo" viewBox="0 0 40 40" width="${g}" height="${g}" aria-hidden="true"><circle cx="20" cy="20" r="17" class="md"/><path d="${mondP(ph,17,20,20)}" class="ml"/></svg>`;
const phName=d=>d.ev?T.ph[d.ev.w/90]:d.zu?T.zu:T.ab;
const tk=d=>US?(d.q===3?"r":d.typ===0?"r":["l","f","w"][d.q]):d.typ;
const titelT=d=>US?(d.typ===0?T.tag.r0:d.q===3?T.tag.r3:T.tag[tk(d)+d.typ]):T.tag[d.typ];
const bild=(c,l)=>`<img src="${G.pfad}bild/${c.id}.webp?v=1" alt="${esc(c.n)}" width="720" height="540"${l?' loading="lazy"':""}>`;
const wechsel=d=>d.S.length>1?`<p class="kl">${d.S.map((s,i)=>i<d.S.length-1?T.bis.replace("{u}",uhr(s.b)).replace("{z}",G.zeichen[s.z]):T.dann.replace("{z}",G.zeichen[s.z])).join(" ")}</p>`:"";
const arbeit=d=>{const m=new Date(d.u).getUTCMonth(),L=[];if(d.ev&&T.ev[d.ev.w/90])L.push(T.ev[d.ev.w/90]);L.push(...G.arbeit[m][d.zu?0:1]);if(US){if(tk(d)==="r")L.unshift(T.jaet)}else{if(d.typ==="l")L.push(T.giess);if(!d.zu&&d.z===9)L.unshift(T.jaet)}return L};
function karte(x,mitTag){const c=x.c;return`<li class="pf g-${c.g}">${bild(c,1)}<div><b>${esc(c.n)}</b><span>${T.op[x.op]}</span>${mitTag?`<span class="wann">${dat(x.u,{weekday:"short",day:"numeric",month:"long"})}</span>`:""}<em>${x.q===2?"★★":"★"} ${x.q===2?T.sg:T.gut}</em></div></li>`}
function zeigTag(){const d=tag(wahl),h=wahl===heuteU(),D=dran(d);
 $("tTag").innerHTML=`<div class="tk t-${tk(d)}"><div class="tkopf">${mond(d.ph,84)}<div><p class="dt">${h?T.heute+", ":""}${dat(d.u,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p><h3>${titelT(d)}</h3><p>${T.mondIn} ${G.zeichen[d.z]}, ${phName(d)}${d.ev?` (${uhr(d.ev.t)})`:""}, ${T.licht.replace("{p}",d.licht)}${US?"":`. ${d.ab?T.absteig:T.aufsteig}`}</p>${wechsel(d)}</div></div>
 ${D.length?`<h4>${T.passt}</h4><ul class="pfl">${D.map(x=>karte(x)).join("")}</ul>`:`<p class="leer">${US&&tk(d)==="r"?T.ruhe:T.nichts}</p><h4>${T.dran}</h4><ul class="pfl">${NAECHSTE.slice(0,4).map(x=>karte({c:x.c,...x.n},1)).join("")}</ul>`}<h4>${T.garten}</h4><ul class="arb">${arbeit(d).map(a=>`<li>${a}</li>`).join("")}</ul></div>`;
 document.querySelectorAll("[data-u]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.u===wahl))}
const montag=u=>{const w=new Date(u).getUTCDay();return u-(US?w:(w+6)%7)*TG};
function zeigWoche(){const s=montag(heuteU())+woche*7*TG,D=Array.from({length:7},(_,i)=>tag(s+i*TG));$("wTit").textContent=dat(s,{day:"numeric",month:"long"})+" – "+dat(s+6*TG,{day:"numeric",month:"long",year:"numeric"});
 $("wo").innerHTML=D.map(d=>{const L=dran(d);return`<button type="button" class="wt t-${tk(d)}${d.u===heuteU()?" heute":""}" data-u="${d.u}"><span class="wd">${dat(d.u,{weekday:"short"})}<b>${new Date(d.u).getUTCDate()}</b></span>${mond(d.ph)}<strong>${titelT(d)}</strong><span class="zz">${G.zeichen[d.z]}${d.ev?` · ${T.ph[d.ev.w/90]}`:""}</span><span class="mini">${L.slice(0,4).map(x=>bild(x.c,1)).join("")}</span><span class="zahl">${L.length?(L.length===1?T.eine:T.anz.replace("{n}",L.length)):T.pflege}</span></button>`}).join("");$("wZur").disabled=woche<=0}
function zeigMonat(){const h=new Date(heuteU()),m=new Date(Date.UTC(h.getUTCFullYear(),h.getUTCMonth()+monat,1)),e=new Date(Date.UTC(m.getUTCFullYear(),m.getUTCMonth()+1,0)).getUTCDate(),l=(+m-montag(+m))/TG;$("mTit").textContent=dat(+m,{month:"long",year:"numeric"});const w0=montag(+m);
 $("mo").innerHTML=Array.from({length:7},(_,i)=>`<span class="mw">${dat(w0+i*TG,{weekday:"short"})}</span>`).join("")+"<i></i>".repeat(l)+Array.from({length:e},(_,i)=>{const d=tag(+m+i*TG);return`<button type="button" class="mt t-${tk(d)}${d.u===heuteU()?" heute":""}" data-u="${d.u}" aria-label="${dat(d.u,{day:"numeric",month:"long"})}: ${titelT(d)}"><b>${i+1}</b>${mond(d.ph,22)}<small>${T.kurz[tk(d)]}</small></button>`}).join("");$("mZur").disabled=monat<=0}
function zeigPflanzen(){const h=heuteU(),j=new Date(h).getUTCFullYear(),o={day:"numeric",month:"short"};
 const L=G.pflanzen.map(c=>({c,n:naechster(c,h)}));
 NAECHSTE=L.filter(x=>x.n&&!x.c.f.some(f=>f[1]==="i")).sort((a,b)=>a.n.u-b.n.u);$("naechst").innerHTML=NAECHSTE.slice(0,8).map(x=>karte({c:x.c,...x.n},1)).join("");
 $("alle").innerHTML=L.filter(x=>!grp||x.c.g===grp).map(({c,n})=>{const F=alleF(c,h).filter(f=>f.b>=h&&!f.immer).sort((a,b)=>a.a-b.a),w=[...new Set(c.f.map(f=>f[0]+f[1]+f[2]))].length;
  return`<li class="g-${c.g}">${bild(c,1)}<div><h4>${esc(c.n)}</h4><p class="grp">${T.grp[c.g]}</p><dl>${c.f.some(f=>f[1]==="i")?`<dt>${T.op.v}</dt><dd>${T.immer}</dd>`:F.slice(0,w).map(f=>`<dt>${T.op[f.op]}</dt><dd>${dat(f.a,o)} – ${dat(f.b,o)}</dd>`).join("")}</dl>${n?`<p class="gt">${T.naechst}: <b>${dat(n.u,{weekday:"short",day:"numeric",month:"long"})}</b></p>`:""}</div></li>`}).join("");
 document.querySelectorAll("#gf button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.g===grp))}
function kopf(){const d=tag(heuteU());$("hText").innerHTML=`<b>${titelT(d)}</b> ${T.mondIn} ${G.zeichen[d.z]}, ${phName(d)}.`;const c=$("hm"),x=c.getContext("2d"),b=new Image();b.onload=()=>{const n=c.width,r=n*.47,m=n/2;x.clearRect(0,0,n,n);x.save();x.beginPath();x.arc(m,m,r,0,7);x.clip();x.filter="brightness(1.4) contrast(1.05)";x.drawImage(b,m-r*G.mz,m-r*G.mz,2*r*G.mz,2*r*G.mz);x.filter=`blur(${n*.012}px)`;x.fillStyle="#04060fe8";x.fill(new Path2D(mondP(d.ph+180>=360?d.ph-180:d.ph+180,r*1.02,m,m)));x.restore()};b.src=G.pfad+"mond.webp"}
function alles(){cache={};zeigWoche();zeigMonat();zeigPflanzen();kopf();zeigTag()}
function felder(){$("reg").innerHTML=G.regionen.map(r=>`<option value="${r.id}"${r===reg?" selected":""}>${r.n}</option>`).join("");$("lf").value=new Date(frost(new Date(heuteU()).getUTCFullYear()+(new Date(heuteU()).getUTCMonth()>7?1:0),"l")).toISOString().slice(0,10)}
$("reg").onchange=e=>{reg=G.regionen.find(r=>r.id===e.target.value);merk("reg",reg.id);lfEigen=lies("lf_"+reg.id,"");felder();alles()};
$("lf").onchange=e=>{if(!e.target.value)return;lfEigen=e.target.value.slice(5);merk("lf_"+reg.id,lfEigen);alles()};
if($("art"))document.querySelectorAll("#art button").forEach(b=>{const s=()=>document.querySelectorAll("#art button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.a===art));s();b.onclick=()=>{art=b.dataset.a;merk("art",art);s();alles()}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-u]");if(b){wahl=+b.dataset.u;zeigTag();$("tTag").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:"start"})}});
const blaettern=(id,f)=>$(id).onclick=()=>{f();document.querySelectorAll("[data-u]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.u===wahl))};
blaettern("wZur",()=>{woche--;zeigWoche()});blaettern("wVor",()=>{woche++;zeigWoche()});blaettern("mZur",()=>{monat--;zeigMonat()});blaettern("mVor",()=>{monat++;zeigMonat()});
document.querySelectorAll("#gf button").forEach(b=>b.onclick=()=>{grp=b.dataset.g;zeigPflanzen()});
$("druck").onclick=()=>print();
$("ics").onclick=()=>{const s=montag(heuteU())+woche*7*TG,k=u=>new Date(u).toISOString().slice(0,10).replace(/-/g,""),f=x=>x.replace(/([,;\\])/g,"\\$1"),E=Array.from({length:28},(_,i)=>{const d=tag(s+i*TG),L=dran(d);return["BEGIN:VEVENT","UID:garten-"+G.land+"-"+k(d.u)+"@"+G.host,"DTSTAMP:"+k(heuteU())+"T000000Z","DTSTART;VALUE=DATE:"+k(d.u),"DTEND;VALUE=DATE:"+k(d.u+TG),"SUMMARY:"+f(titelT(d)),"DESCRIPTION:"+f(T.mondIn+" "+G.zeichen[d.z]+", "+phName(d)+(L.length?". "+L.map(x=>x.c.n+" ("+T.op[x.op]+")").join(", "):"")),"TRANSP:TRANSPARENT","END:VEVENT"].join("\r\n")});
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//"+G.host+"//Garten//DE",...E,"END:VCALENDAR"].join("\r\n")],{type:"text/calendar"}));a.download=T.datei;a.click()};
$("halt").onclick=e=>{const a=document.body.classList.toggle("still");e.target.textContent=a?T.weiter:T.halt};
wahl=heuteU();felder();alles();
