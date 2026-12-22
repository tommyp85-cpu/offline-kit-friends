/* Turns a household's answers into a kit. A = answers, L = local facts found by the person's own Claude, M = map and routes, T = general pages and photos */
var KitContent=(function(){'use strict';
var arr=function(x){return Array.isArray(x)?x:x==null||x===''?[]:[x]};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}).replace(/[\[\]*@|{}]/g,function(c){return '&#'+c.charCodeAt(0)+';'}).replace(/\s+/g,' ').trim()}
function digits(s){return String(s||'').replace(/[^\d+]/g,'')}
function phoneOk(s){var d=digits(s);return /^(999|112|111|101|105|150|\+?\d{9,14}|0800\d{4,7}|\d{4,6})$/.test(d)}
function tl(s){return phoneOk(s)?'<a href="tel:'+digits(s)+'">'+esc(s)+'</a>':esc(s)}
function link(u){return u.charAt(0)==='g'||/^(now|fa|map|stock|people|jobs|checks|settings|print|cpr|gaps)/.test(u)?'#/'+u:u}
function inl(s){return s.replace(/@([+\d][\d ]*\d)@/g,function(m,n){return '<a href="tel:'+digits(n)+'">'+n+'</a>'}).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\[([^\]]+)\]\(([^)]+)\)/g,function(m,t,u){return '<a href="'+link(u)+'">'+t+'</a>'}).replace(/\(\?\)/g,'<i class="uc">(not confirmed)</i>')}
/* tiny markup: "- " list, "+ " numbered, "## " heading, "| a | b" table (first row is the header), "[] " tick list */
function md(){var L=[],o='',mode='',head=null;(function f(a){for(var i=0;i<a.length;i++){if(Array.isArray(a[i]))f(a[i]);else if(a[i])String(a[i]).split('\n').forEach(function(x){L.push(x)})}})(arguments);
 var CL={ul:'</ul>',ol:'</ol>',tk:'</ol>',tb:'</tbody></table></div>'};
 function to(m,open){if(mode!==m){o+=CL[mode]||'';mode=m;if(open)o+=open}}
 L.forEach(function(s){s=s.trim();if(!s)return;var c;
  if(s.slice(0,3)==='## '){to('');o+='<h3>'+inl(s.slice(3))+'</h3>'}
  else if(s.slice(0,2)==='- '){to('ul','<ul>');o+='<li>'+inl(s.slice(2))+'</li>'}
  else if(s.slice(0,2)==='+ '){to('ol','<ol>');o+='<li>'+inl(s.slice(2))+'</li>'}
  else if(s.slice(0,3)==='[] '){to('tk','<ol data-tick="'+(md.tick||'t')+'">');o+='<li>'+inl(s.slice(3))+'</li>'}
  else if(s.charAt(0)==='|'){c=s.slice(1).split('|').map(function(x){return inl(x.trim())});if(mode!=='tb'){to('tb','<div class="tw"><table><thead><tr>'+c.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr></thead><tbody>');head=c}else o+='<tr>'+head.map(function(h,i){return '<td data-label="'+h.replace(/<[^>]+>/g,'')+'">'+(c[i]||'')+'</td>'}).join('')+'</tr>'}
  else if(s.charAt(0)==='<'){to('');o+=inl(s)}
  else{to('');o+='<p>'+inl(s)+'</p>'}});to('');return o}
function list(a,w){a=a.filter(Boolean);return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' '+(w||'and')+' '+a[a.length-1]}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
var PLACEW='The Our My In On Under By Next Behind Inside Outside Above Beside Near Downstairs Upstairs Understairs Hall Hallway Kitchen Bedroom Bedside Front Back Top Bottom Cupboard Garage Utility Spare Living Lounge Dining Loft Meter Box Hook Shelf Shelves Drawer Desk Wardrobe Landing Porch Shed Office Study Coat Airing Cellar Basement First Main Master Small Big Large Green Black White Red Blue Wall Table Worktop Sideboard Bathroom Toilet Cloakroom Rucksack Stairs Corner Lamp Bus Post'.split(' ');
function lc(s){var w=s.match(/^[A-Z][a-z]+(?![\w’'])/);return w&&PLACEW.indexOf(w[0])>=0?s.charAt(0).toLowerCase()+s.slice(1):s}
function poss(s){s=s.trim();return /\d|,|(house|home|place|farm|cottage|hall|pub|’s|'s)$/i.test(s)?s:s+(/s$/.test(s)&&!/ss$/.test(s)?'’':'’s')}
function num(n){n=Math.round(n*10)/10;return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function mins(m){m=Math.round(m);return m<60?m+' min':Math.floor(m/60)+' hr'+(m%60?' '+m%60:'')}
var WORDS=['no','one','two','three','four','five','six','seven','eight','nine','ten'];

/* what can be left blank and filled in later, inside the app */
var GAPS={
 torches:['Where things live','Where are the torches?','e.g. kitchen drawer and bedside table'],banks:['Where things live','Where are the power banks?',''],radio:['Where things live','Where is the main FM radio?',''],stove:['Where things live','Where are the camping stove and gas?',''],fakit:['Where things live','Where is the house first aid kit?',''],medbox:['Where things live','Where is the medicine box?',''],
 gobox:['Where things live','Where does the go box live?','e.g. hall cupboard'],papers:['Where things live','Where is the paperwork bag?',''],stores:['Where things live','Where are the main food and water stores?',''],key:['Where things live','Where does the house key live at night?',''],notein:['Where things live','Where do you leave a note indoors?','e.g. kitchen worktop'],noteout:['Where things live','Where do you leave a note outside, if home can’t be entered?','e.g. in the recycling box'],petbag:['Where things live','Where is the pet bag?',''],petstore:['Where things live','Where is the pet food kept?',''],
 fuse:['The house','Where is the fuse board and main switch?',''],gasoff:['The house','Where is the gas lever?','Usually by the meter'],stop:['The house','Where is the inside stop tap?','Often under the kitchen sink'],outsidetap:['The house','Is there an outside stop tap? Where?','Small cover near the boundary'],boiler:['The house','Boiler or heating: make, model, how to reset it',''],hob:['The house','Does the gas hob light with a match when the power is off?','Yes or no. Some hobs cut the gas off'],loadblock:['The house','What is your load block letter?','On the electricity bill, or powercut105.com'],defib:['The house','Where is the nearest defibrillator to home?','defibfinder.uk'],smokedate:['The house','Smoke alarms: replace-by dates',''],codate:['The house','Carbon monoxide alarms: replace-by dates',''],room:['The house','Which room would you all live and sleep in?','Easiest to keep warm'],firespot:['The house','Where do you meet outside if there is a fire?','A spot everyone can see'],canister:['The house','How many days of cooking from one gas canister?','A number. Boil a litre outside, time it, then estimate','num'],
 meet2:['Meeting plan','If home is unsafe, where nearby do you meet?','Easy to find, open, not in a flood zone'],meet3:['Meeting plan','If you can’t get into the area, whose house do you go to?','A few miles away'],key1:['Meeting plan','Who do you both text if you can’t reach each other? Name and number','Someone outside your home','tel'],
 gp:['Numbers','GP surgery and number','','tel'],vet:['Numbers','Vet, and the number for nights and weekends','','tel'],insurer:['Numbers','Home insurer: claims number','','tel'],breakdown:['Numbers','Car breakdown number','','tel'],carins:['Numbers','Car insurer: claims number','','tel'],energy:['Numbers','Energy supplier and number','','tel'],
 scoop:['Pets','How much dry food in a day, for all the pets together?','Grams. A number','num'],chip:['Pets','Microchip number, and which database','','tel'],petcarer:['Pets','Who could look after the pets, and their number?','','tel']};

/* Northern Ireland has different power, gas and flood numbers, so work the nation out even if no map was drawn */
function nation(pc){var a=(String(pc||'').trim().toUpperCase().match(/^[A-Z]{1,2}/)||[''])[0];return a==='BT'?'Northern Ireland':/^(AB|DD|DG|EH|FK|G|HS|IV|KA|KW|KY|ML|PA|PH|TD|ZE)$/.test(a)?'Scotland':/^(CF|LD|LL|NP|SA)$/.test(a)?'Wales':'England'}
function build(A,L,M,T){
 L=L||{};M=M||{};A=A||{};var used={},pre={};
 function G(id){used[id]=1;return '<span data-gap="'+id+'">not filled in yet</span>'}
 function V(v,id){v=(v==null?'':String(v)).trim();return v?esc(v):G(id)}
 function V2(v,id){v=(v==null?'':String(v)).trim();return v?lc(esc(v)):G(id)}
 var H=A.home||{},ppl=(A.people||[]).filter(function(p){return p&&p.n}),pets=(A.pets||[]).filter(function(p){return p&&p.n}),con=(A.contacts||[]).filter(function(p){return p&&p.n}),fam=(A.fam||[]).filter(function(p){return p&&p.n}),N=A.nums||{},R=M.routes||{},PT=M.pts||{};
 var adults=ppl.filter(function(p){return p.type!=='child'&&p.type!=='baby'}),kids=ppl.filter(function(p){return p.type==='child'}),babies=ppl.filter(function(p){return p.type==='baby'}),young=kids.concat(babies),n=ppl.length||1,solo=n===1;
 var nm=function(p){return esc(p.n)},names=list(ppl.map(nm)),our=solo?'my':'our',we=solo?'I':'we',us=solo?'me':'us';
 var dogs=pets.filter(function(p){return p.kind==='dog'}),cats=pets.filter(function(p){return p.kind==='cat'}),oth=pets.filter(function(p){return p.kind!=='dog'&&p.kind!=='cat'}),PET=pets.length?(pets.length>3?'the pets':list(pets.map(nm))):'',one=pets.length===1;
 var hasPet=!!pets.length,isf=function(c,s,t){return c?s:(t||'')};
 var flat=H.kind==='flat',stairs=H.kind!=='bungalow'&&!flat,gas=H.gas!=='n',car=H.car&&H.car!=='none',ev=H.car==='electric',outdoor=H.outdoor!=='n';
 var place=esc(M.place||H.town||'home'),ctry=M.country||nation(H.pc),NI=ctry==='Northern Ireland',ENG=ctry==='England';
 var addr=esc([H.addr,H.pc].filter(Boolean).join(', '))||'home';
 var num105=NI?'03457 643 643':'105',numgas=NI?'0800 002 001':'0800 111 999',numflood=NI?'0300 2000 100':'0345 988 1188',floodn=NI?'Flooding Incident Line':'Floodline';
 var room=V2(H.room,'room'),fuse=V2(H.fuse,'fuse'),stop=V2(H.stop,'stop'),gasoff=V2(H.gasoff,'gasoff'),gobox=V2(H.gobox,'gobox'),papers=V2(H.papers,'papers'),stores=V2(H.stores,'stores'),notein=V2(H.notein,'notein'),noteout=V2(H.noteout,'noteout'),fire=V2(H.firespot,'firespot'),key=V2(H.key,'key');
 var m2=A.meet2&&A.meet2.n?A.meet2:null,m3=A.meet3&&A.meet3.n?A.meet3:null,go=fam.filter(function(f){return f.go==='y'}),m4=go[0]||null;
 var K1=con.filter(function(c){return c.key})[0]||con[0]||null,K2=(m3&&m3.ph?m3:null)||go.filter(function(f){return f.ph})[0]||fam.filter(function(f){return f.ph})[0]||null;if(K1&&K2&&K1.n===K2.n)K2=null;
 var k1=K1?nm(K1)+(K1.ph?' ('+tl(K1.ph)+')':''):G('key1'),k2=K2?nm(K2)+(K2.ph?' ('+tl(K2.ph)+')':''):'';
 var chain=k1+(k2?', then '+k2:'');
 var away=ppl.map(function(p,i){return{p:p,i:i,a:p.away||{}}}).filter(function(x){return x.a.name}),awA=away.filter(function(x){return adults.indexOf(x.p)>=0}),awK=away.filter(function(x){return adults.indexOf(x.p)<0});
 var vet=A.vet||{},vetnight=vet.night||(L.vet_night&&L.vet_night.phone)||vet.ph||'';
 var wPet=pets.reduce(function(s,p){var kg=parseFloat(p.kg);return s+(p.kind==='dog'?(kg>0?kg*.06:.8):p.kind==='cat'?.25:.2)},0),wDay=3*n+wPet,w3=Math.ceil(wDay*3),w10=Math.ceil(wDay*10),kcal=adults.length*2250+kids.length*1800;if(!kcal)kcal=2250;
 var r4=arr((L.radio||{}).r4).filter(function(x){return x&&x.f}),r2=arr((L.radio||{}).r2).filter(function(x){return x&&x.f}),rl=arr((L.radio||{}).local).filter(function(x){return x&&x.f}),fr=function(a,k){return a.slice(0,k||2).map(function(x){return esc(x.f)}).join(', then ')};
 var r4t=r4.length?fr(r4):'somewhere between 92 and 96',r2t=r2.length?fr(r2):'somewhere between 88 and 91';
 var ae=arr(L.ae).filter(function(x){return x&&x.name}),miu=arr(L.miu).filter(function(x){return x&&x.name}),ph=arr(L.pharmacy).filter(function(x){return x&&x.name}),W=L.water||{},D=L.dno||{},CO=L.council||{};
 var notyet='Not looked up yet. Do the “Ask Claude” step in the Kit Maker, then load the new kit file here.';
 var rt=function(k){var r=R[k];return r?num(r.mi)+' miles, about '+mins(r.min)+' by car on clear roads':''};
 var via=function(k){var r=R[k];return r&&r.via&&r.via.length?list(r.via.map(esc),'then'):''};
 var mps=[],MP=function(o){mps.push(o);return mps.length};
 MP({n:'Home, always first.',d:solo?'':'Whoever is home'+(hasPet?' with '+PET:'')+' stays there.',when:'Always first',where:'Home, '+addr,wait:'Stay. Leave a note if you go'});
 var i2=MP({n:m2?esc(m2.n)+',':G('meet2')+',',d:'if home is unsafe. Wait an hour, then be there at 09:00, 12:00 and 15:00.',when:'Home is unsafe or cordoned off',where:m2?esc([m2.n,m2.pc].filter(Boolean).join(', '))+(m2.note?'. '+esc(m2.note):''):G('meet2'),wait:'Wait 1 hour on arrival. Then be there at 09:00, 12:00 and 15:00, for 30 minutes each time'});
 var i3=MP({n:m3?esc(poss(m3.n))+',':G('meet3')+',',d:(m3&&m3.pc?esc(m3.pc)+'. ':'')+'If you can’t get into the area'+(A.m2flood==='y'?', or in a flood':'')+'.',when:'Can’t get into '+place+(A.m2flood==='y'?', or a flood':''),where:m3?esc([poss(m3.n),m3.pc].filter(Boolean).join(', '))+(m3.ph?'. '+tl(m3.ph):''):G('meet3'),wait:'Same times: 09:00, 12:00, 15:00, for 30 minutes'});
 var i4=m4?MP({n:nm(m4)+', '+esc(m4.place)+',',d:'if you have to leave the area.',when:'The whole area is unsafe, or told to leave the region',where:nm(m4)+', '+esc(m4.place)+(m4.ph?'. '+tl(m4.ph):''),wait:'Go there. Ring or text that you are on the way'}):0;
 var flp=A.m2flood==='y'?i3:i2,flplace=A.m2flood==='y'?(m3?esc(poss(m3.n)):G('meet3')):(m2?esc(m2.n):G('meet2')),m2name=m2?esc(m2.n):G('meet2');
 var sep='<div>'+mps.map(function(p,i){return '<div class="mp"><span class="dot">'+(i+1)+'</span><div><b>'+p.n+'</b> '+p.d+'</div></div>'}).join('')+'</div><p style="margin:12px 0 14px">Phones on for 5 minutes on the hour, 07:00 to 22:00. Text first. '+(solo?'Tell someone where you are: ':'Can’t reach each other: ')+chain+'.</p>';
 var hosp=(miu[0]?'Minor injuries: '+esc(miu[0].name)+(miu[0].open?' ('+esc(miu[0].open)+')':'')+(miu[0].phone?', '+tl(miu[0].phone):'')+'. ':'')+(ae[0]?'Nearest 24-hour A&amp;E: '+esc(ae[0].name)+(R.ae0?', '+rt('ae0'):'')+'.'+(ae[1]?' Then '+esc(ae[1].name)+'.':''):'');
 var allerg=ppl.filter(function(p){return p.allergy&&!/^(none|no|n\/a|nil)\b/i.test(p.allergy.trim())});
 var allergt=allerg.length?'**Allergies:** '+allerg.map(function(p){return nm(p)+': '+esc(p.allergy)}).join('. ')+'.':'';
 var petlead=dogs.length?'lead on':'in the carrier',petgrab=!hasPet?'':(dogs.length?list(dogs.map(nm))+': lead on first. ':'')+(cats.length||oth.length?list(cats.concat(oth).map(nm))+': into the carrier and shut it. ':'');
 var c_=function(){return{A:A,L:L,M:M,T:T}};
