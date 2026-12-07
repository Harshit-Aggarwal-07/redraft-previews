'use strict';
const $=i=>document.getElementById(i),NS='http://www.w3.org/2000/svg';
const S=[{n:'One question',m:30,p:1500,d:'One worry, answered from your chart'},{n:'Full kundli reading',m:60,p:3100,d:'Career, money, family and the year ahead'},{n:'Kundli milan for two',m:75,p:4500,d:'Both charts read together'}];
const H=[['You','200,0 300,100 200,200 100,100',200,108,1,'Temperament, strengths and how others see you.',1],['Money','0,0 200,0 100,100',100,42,0,'Savings, family wealth and the way you speak.',1],['Siblings','0,0 100,100 0,200',38,105,0,'Brothers and sisters, courage and short trips.',0],['Home','0,200 100,100 200,200 100,300',100,208,1,'Your mother, property and peace at home.',0],['Children','0,200 100,300 0,400',38,305,0,'Children, studies and creative work.',0],['Debts','0,400 100,300 200,400',100,370,0,'Loans, rivals and everyday struggles.',0],['Marriage','200,400 100,300 200,200 300,300',200,308,1,'Your partner, timing, and how two charts sit together.',2],['Change','200,400 300,300 400,400',300,370,0,'Sudden turns, inheritance and hidden matters.',0],['Luck','400,400 300,300 400,200',366,305,0,'Fortune, teachers, faith and long journeys.',1],['Career','400,200 300,300 200,200 300,100',300,208,1,'Your work, reputation and when to make a move.',1],['Gains','400,200 300,100 400,0',366,105,0,'Income, friends and wishes that come through.',1],['Abroad','400,0 300,100 200,0',300,42,0,'Foreign lands, expenses and letting go.',0]];
let sess=1,day=0,slot=null,cur=6;
const inr=n=>'₹'+n.toLocaleString('en-IN');
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
// chart
H.forEach((h,i)=>{const g=document.createElementNS(NS,'g'),p=document.createElementNS(NS,'polygon'),t=document.createElementNS(NS,'text');
 g.setAttribute('class','house'+(h[4]?' k':''));g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('aria-label',`House ${i+1}: ${h[0]}`);
 p.setAttribute('points',h[1]);t.setAttribute('x',h[2]);t.setAttribute('y',h[3]);t.textContent=h[0];g.append(p,t);
 g.addEventListener('click',()=>house(i));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();house(i)}});$('chart').append(g)});
function house(i){cur=i;[...$('chart').children].forEach((g,j)=>g.setAttribute('aria-pressed',j===i));const h=H[i],s=S[h[6]];$('aT').textContent=h[0];$('aP').textContent=h[5]+` Best read in a ${s.m}-minute session.`;$('aB').textContent=`Book ${s.n.toLowerCase()}, ${inr(s.p)}`}
$('aB').addEventListener('click',()=>{sess=H[cur][6];drawS();sum();$('book').scrollIntoView()});
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)document.querySelectorAll('.house polygon').forEach((p,i)=>{const L=p.getTotalLength();p.animate([{strokeDasharray:L,strokeDashoffset:L},{strokeDasharray:L,strokeDashoffset:0}],{duration:900,delay:i*55,fill:'backwards',easing:'ease-out'})});
// panchang: truncated Meeus series, Lahiri ayanamsa
const R=Math.PI/180,m360=x=>((x%360)+360)%360,sn=x=>Math.sin(x*R);
function sky(ms){const T=(ms/864e5+2440587.5+70/86400-2451545)/36525,L=218.3164477+481267.88123421*T,D=297.8501921+445267.1114034*T,M=357.5291092+35999.0502909*T,A=134.9633964+477198.8675055*T,F=93.272095+483202.0175233*T;
 const moon=L+6.288774*sn(A)+1.274027*sn(2*D-A)+.658314*sn(2*D)+.213618*sn(2*A)-.185116*sn(M)-.114332*sn(2*F)+.058793*sn(2*D-2*A)+.057066*sn(2*D-M-A)+.053322*sn(2*D+A)+.045758*sn(2*D-M)-.040923*sn(M-A)-.03472*sn(D)-.030383*sn(M+A)+.015327*sn(2*D-2*F)-.012528*sn(A+2*F)+.01098*sn(A-2*F)+.010675*sn(4*D-A)+.010034*sn(3*A);
 const sun=280.46646+36000.76983*T+(1.914602-.004817*T)*sn(M)+.019993*sn(2*M)+.000289*sn(3*M)-.00569;
 const sid=m360(moon-(23.85306+1.39722*T));return{tithi:Math.floor(m360(moon-sun)/12),nak:Math.floor(sid/(360/27)),rashi:Math.floor(sid/30)}}
const TI='Pratipada,Dwitiya,Tritiya,Chaturthi,Panchami,Shashthi,Saptami,Ashtami,Navami,Dashami,Ekadashi,Dwadashi,Trayodashi,Chaturdashi'.split(','),NK='Ashwini,Bharani,Krittika,Rohini,Mrigashira,Ardra,Punarvasu,Pushya,Ashlesha,Magha,Purva Phalguni,Uttara Phalguni,Hasta,Chitra,Swati,Vishakha,Anuradha,Jyeshtha,Mula,Purva Ashadha,Uttara Ashadha,Shravana,Dhanishta,Shatabhisha,Purva Bhadrapada,Uttara Bhadrapada,Revati'.split(','),RA='Mesha,Vrishabha,Mithuna,Karka,Simha,Kanya,Tula,Vrishchika,Dhanu,Makara,Kumbha,Meena'.split(',');
const tn=t=>t===14?'Purnima':t===29?'Amavasya':(t<15?'Shukla ':'Krishna ')+TI[t%15];
const today=new Date(Date.now()+198e5).toISOString().slice(0,10),at=o=>Date.parse(today+'T01:00:00Z')+o*864e5,fmt=(ms,o)=>new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',...o}).format(ms);
let off=0;function leaf(){const ms=at(off),s=sky(ms);$('lM').textContent=fmt(ms,{month:'long',year:'numeric'});$('lN').textContent=fmt(ms,{day:'numeric'});$('lD').textContent=fmt(ms,{weekday:'long'});$('lT').textContent=tn(s.tithi);$('lK').textContent=NK[s.nak];$('lR').textContent=RA[s.rashi];$('tear').textContent=off===0?'Tear to tomorrow':off<6?'Tear another page':'Back to today'}
let busy=false;$('tear').addEventListener('click',()=>{if(busy)return;$('shareNote').textContent='';if(off>=6){off=0;leaf();return}busy=true;const l=$('leaf');l.classList.add('off');setTimeout(()=>{off++;leaf();l.classList.remove('off');busy=false},500)});
$('share').addEventListener('click',async()=>{const s=sky(at(off)),text=`${fmt(at(off),{day:'numeric',month:'long'})}: ${tn(s.tithi)}, ${NK[s.nak]} nakshatra, moon in ${RA[s.rashi]}.`;try{if(navigator.share)await navigator.share({text,url:location.href});else{await navigator.clipboard.writeText(text+' '+location.href);$('shareNote').textContent='Copied. Paste it anywhere.'}}catch(e){if(e.name!=='AbortError')$('shareNote').textContent='Couldn’t share from this browser. Copy the address bar link instead.'}});
// booking
function drawS(){$('sess').replaceChildren(...S.map((s,i)=>{const l=el('label'),r=el('input');r.type='radio';r.name='s';r.checked=i===sess;r.addEventListener('change',()=>{sess=i;sum()});const b=el('span');b.append(el('b','',`${s.n}, ${s.m} min`),s.d);l.append(r,b,el('span','p',inr(s.p)));return l}))}
const days=[];for(let i=1;days.length<5;i++)if(new Date(at(i)).getUTCDay()!==0)days.push(i);
const SL=[['11:00 am','1:00 pm','6:30 pm'],['10:00 am','4:00 pm'],['12:00 pm','5:30 pm','8:00 pm'],['11:00 am','7:00 pm'],['10:00 am','1:00 pm','4:00 pm']];
const pick=(t,on,f)=>{const b=el('button','pick',t);b.type='button';b.setAttribute('aria-pressed',on);b.addEventListener('click',f);return b};
const focusIn=(id,i)=>$(id).children[i].focus();
function drawD(){$('days').replaceChildren(...days.map((d,i)=>pick(fmt(at(d),{weekday:'short',day:'numeric',month:'short'}),i===day,()=>{day=i;slot=null;drawD();sum();focusIn('days',i)})));$('slots').replaceChildren(...SL[day].map((s,i)=>pick(s,s===slot,()=>{slot=s;drawD();sum();focusIn('slots',i)})))}
const when=()=>fmt(at(days[day]),{weekday:'long',day:'numeric',month:'long'})+' at '+slot;
function sum(){$('sum').textContent=`${S[sess].n}${slot?', '+when():''}`;$('go').textContent=`Pay ${inr(S[sess].p)} and book`}
$('d').max=today;$('u').addEventListener('change',e=>{$('t').disabled=e.target.checked;if(e.target.checked){$('t').value='';$('t').removeAttribute('aria-invalid')}});
$('f').addEventListener('submit',e=>{e.preventDefault();$('err').textContent='';const bad=[];const ck=(i,ok,msg)=>{$(i).setAttribute('aria-invalid',!ok);if(!ok)bad.push([i,msg])};
 ck('n',$('n').value.trim().length>1,'Enter your name.');ck('w',/^\+?\d{10,14}$/.test($('w').value.replace(/[\s-]/g,'')),'Enter a WhatsApp number with at least 10 digits.');ck('d',$('d').value&&$('d').value<=today&&$('d').value>='1920-01-01','Enter your date of birth.');ck('t',$('u').checked||$('t').value,'Enter your birth time, or tick the box if you don’t know it.');ck('c',$('c').value.trim().length>1,'Enter your city of birth.');
 if(!slot){$('err').textContent='Pick a time for your call.';$('slots').firstChild.focus();return}
 if(bad.length){$('err').textContent=bad[0][1];$(bad[0][0]).focus();return}
 $('doneP').textContent=`${$('n').value.trim()}, Ira will call you on ${when()} for your ${S[sess].m}-minute session.`;$('f').hidden=true;$('done').hidden=false;$('done').focus()});
$('again').addEventListener('click',()=>{$('f').reset();$('t').disabled=false;slot=null;$('f').hidden=false;$('done').hidden=true;drawS();drawD();sum();$('book').scrollIntoView();$('sess').querySelector('input:checked').focus({preventScroll:true})});
house(6);leaf();drawS();drawD();sum();
