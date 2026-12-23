/* Himmelsrechnung mit Astronomy Engine (Don Cross, MIT) */
"use strict";
const A=Astronomy,RD=Math.PI/180,rev=x=>((x%360)+360)%360,KOERPER=["Sun","Moon","Mercury","Venus","Mars","Jupiter","Saturn","Uranus","Neptune","Pluto"];
const laenge=(k,t)=>rev(A.Ecliptic(A.GeoVector(k,t,true)).elon),dist=(a,b)=>Math.abs(rev(a-b+180)-180);
/* Alle zehn Körper: Länge im Tierkreis, Rektaszension, Deklination, rückläufig */
function himmel(ms){const t=A.MakeTime(new Date(ms)),r=A.Rotation_EQJ_EQD(t),t2=t.AddDays(.25);return KOERPER.map(k=>{const v=A.GeoVector(k,t,true),q=A.EquatorFromVector(A.RotateVector(r,v)),l=rev(A.Ecliptic(v).elon);return{l,z:Math.floor(l/30),ra:q.ra*15,de:q.dec,r:k!=="Sun"&&k!=="Moon"&&rev(laenge(k,t2)-l+180)<180}})}
const gst=ms=>A.SiderealTime(new Date(ms))*15;
/* Linie: Längengrad, auf dem der Körper bei Breite b am höchsten steht (mc), unten (ic), aufgeht (ac), untergeht (dc) */
function linie(q,s,art,b){if(art==="mc")return rev(q.ra-s+180)-180;if(art==="ic")return rev(q.ra-s)-180;const c=-Math.tan(b*RD)*Math.tan(q.de*RD);if(Math.abs(c)>1)return null;const h=Math.acos(c)/RD;return rev(q.ra+(art==="ac"?-h:h)-s+180)-180}
const km=(a,b,c,d)=>{const x=Math.sin((d-b)*RD/2)**2+Math.cos(b*RD)*Math.cos(d*RD)*Math.sin((c-a)*RD/2)**2;return 12742*Math.asin(Math.sqrt(x))};
function abstand(q,s,art,lo,la){let m=1e9;for(let b=Math.max(-65,la-14);b<=Math.min(68,la+14);b+=.25){const l=linie(q,s,art,b);if(l!==null){const d=km(lo,la,l,b);if(d<m)m=d}}return m}
/* Aszendent und Himmelsmitte */
function winkel(ms,lo,la){const t=(ms/864e5+2440587.5-2451545)/36525,e=(23.4393-.0130042*t)*RD,q=rev(gst(ms)+lo)*RD;return{asc:rev(Math.atan2(Math.cos(q),-(Math.sin(q)*Math.cos(e)+Math.tan(la*RD)*Math.sin(e)))/RD),mc:rev(Math.atan2(Math.sin(q),Math.cos(q)*Math.cos(e))/RD)}}
const USA_MS=Date.UTC(1776,6,4,22,10,40);/* 17:10 Ortszeit Philadelphia, 75°10' West */
/* Uranus-Wiederkehr: genaue Zeitpunkte */
function wiederkehr(k,ziel,von,bis){const o=[],f=ms=>rev(laenge(k,new Date(ms))-ziel+180)-180;let a=von,fa=f(a);for(let b=von+4*864e5;b<bis;b+=4*864e5){const fb=f(b);if(fa*fb<0&&Math.abs(fa)<20){let x=a,y=b,fx=fa;for(let i=0;i<30;i++){const m=(x+y)/2,fm=f(m);if(fx*fm<=0)y=m;else{x=m;fx=fm}}o.push((x+y)/2)}a=b;fa=fb}return o}
/* Nächste Vollmonde mit Namen; Monat nach US-Ostküstenzeit */
function vollmonde(ms,n){const O=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"numeric",day:"numeric"}),teil=t=>{const p={};O.formatToParts(t).forEach(x=>p[x.type]=+x.value);return p},o=[];let t=new Date(ms-20*864e5),letzter="";
 while(o.length<n){const v=A.SearchMoonPhase(180,t,40).date,p=teil(v),mon=p.year+"-"+p.month;let k=["wolf","snow","worm","pink","flower","straw","buck","stur","corn","harv","beav","cold"][p.month-1];
  if(p.month===9||p.month===10){const eq=A.Seasons(p.year).sep_equinox.date.getTime(),nah=Math.abs(v-eq)<=14.8*864e5;k=nah?"harv":p.month===9?"corn":"hunt"}
  if(mon===letzter)k="blue";letzter=mon;if(+v>ms-864e5)o.push({t:v,k});t=new Date(+v+20*864e5)}return o}
function zoned(ds,ts,tz){const[y,m,d]=ds.split("-").map(Number),[h,n]=ts.split(":").map(Number),soll=Date.UTC(y,m-1,d,h,n),f=new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric"});let t=soll;for(let k=0;k<3;k++){const p={};f.formatToParts(t).forEach(x=>p[x.type]=+x.value);t+=soll-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)}return t}
/* Kartenprojektion: Albers wie im Kartenbild, Alaska und Hawaii in eigenen Feldern */
const albers=(p1,p2,p0,l0,sc,tx,ty)=>{const n=(Math.sin(p1*RD)+Math.sin(p2*RD))/2,c=Math.cos(p1*RD)**2+2*n*Math.sin(p1*RD),r0=Math.sqrt(c-2*n*Math.sin(p0*RD))/n;return(lo,la)=>{const r=Math.sqrt(Math.max(0,c-2*n*Math.sin(la*RD)))/n,t=n*(rev(lo-l0+180)-180)*RD;return[tx+sc*r*Math.sin(t),ty+sc*(r*Math.cos(t)-r0)]}};
const pUS=albers(29.5,45.5,38.7,-96.6,KBOX.S,...KBOX.T),pA=albers(55,65,63.5,-153,910,190,150),pH=albers(8,18,20.6,-157.4,2600,110,70),
pAK=(lo,la)=>{const[x,y]=pA(lo,la),b=KBOX.ak;return[b[0]+x*b[2]/b[4],b[1]+y*b[3]/b[5]]},pHI=(lo,la)=>{const[x,y]=pH(lo,la),b=KBOX.hi;return[b[0]+x*b[2]/b[4],b[1]+y*b[3]/b[5]]},proj=(lo,la)=>la<24&&lo<-150?pHI(lo,la):la>51?pAK(lo,la):pUS(lo,la);
