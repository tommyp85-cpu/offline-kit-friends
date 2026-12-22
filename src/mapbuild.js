/* Builds the local map in the person's own browser from open data. Only a map position is ever sent, to the services named below. */
var MapBuild=(function(){'use strict';
var R=20037508.342789244;
function merc(lo,la){return[lo*R/180,Math.log(Math.tan((90+la)*Math.PI/360))*R/Math.PI]}
function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
async function get(u,o,kind,tries){var err;for(var i=0;i<(tries||3);i++){try{var c=new AbortController(),t=setTimeout(function(){c.abort()},(o&&o.ms)||30000);var r=await fetch(u,Object.assign({signal:c.signal},o&&o.init||{}));if(r.status===404){clearTimeout(t);return null}if(!r.ok)throw new Error('status '+r.status);var x=kind==='bin'?await r.arrayBuffer():await r.json();clearTimeout(t);return x}catch(e){err=e;await wait(700*(i+1))}}throw err}
var PC=/^([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})$/i,OUT=/^[A-Z]{1,2}\d[A-Z\d]?$/i;
function normpc(s){var m=String(s||'').trim().match(PC);return m?(m[1]+' '+m[2]).toUpperCase():null}
async function geocode(s){s=String(s||'').trim();if(!s)return null;var p=normpc(s),j;
 if(p){j=await get('https://api.postcodes.io/postcodes/'+encodeURIComponent(p));if(j&&j.result&&j.result.latitude!=null)return{lat:j.result.latitude,lon:j.result.longitude,country:j.result.country,district:j.result.admin_district,county:j.result.admin_county,pc:p};j=await get('https://api.postcodes.io/terminated_postcodes/'+encodeURIComponent(p));if(j&&j.result&&j.result.latitude!=null)return{lat:j.result.latitude,lon:j.result.longitude,pc:p};return null}
 if(OUT.test(s)){j=await get('https://api.postcodes.io/outcodes/'+encodeURIComponent(s));return j&&j.result?{lat:j.result.latitude,lon:j.result.longitude,country:(j.result.country||[])[0]}:null}
 j=await get('https://api.postcodes.io/places?limit=10&q='+encodeURIComponent(s.split(',')[0]));var L=(j&&j.result||[]).filter(function(x){return x.latitude!=null}),o=['City','Town','Suburban Area','Village','Hamlet','Other Settlement'];
 L.sort(function(a,b){var n=s.split(',')[0].trim().toLowerCase(),e=function(x){return x.name_1.toLowerCase()===n?0:1};return e(a)-e(b)||(o.indexOf(a.local_type)+20)%20-(o.indexOf(b.local_type)+20)%20});
 var hint=(s.split(',')[1]||'').trim().toLowerCase();if(hint){var h=L.filter(function(x){return[x.county_unitary,x.district_borough,x.region,x.country].join(' ').toLowerCase().indexOf(hint)>=0})[0];if(h)L=[h]}
 return L[0]?{lat:L[0].latitude,lon:L[0].longitude,country:L[0].country,found:L[0].name_1+(L[0].county_unitary?', '+L[0].county_unitary:'')}:null}
/* --- vector tiles: a small reader for the open Mapbox tile format --- */
function pbf(b){var u=new Uint8Array(b),dv=new DataView(u.buffer,u.byteOffset,u.byteLength),p=0,td=new TextDecoder();
 function vi(){var r=0,s=1,x;do{x=u[p++];r+=(x&127)*s;s*=128}while(x>127);return r}
 function each(end,f){while(p<end){var t=vi(),w=t&7,n=t>>3;if(w===0)f(n,vi(),0,0);else if(w===2){var l=vi(),e=p+l;f(n,null,p,e);p=e}else if(w===5){f(n,dv.getFloat32(p,true));p+=4}else if(w===1){f(n,dv.getFloat64(p,true));p+=8}else throw new Error('tile')}}
 return{at:function(a){p=a},vi:vi,each:each,len:u.length,str:function(a,e){return td.decode(u.subarray(a,e))},pos:function(){return p}}}
function tile(buf,want){var out={};if(!buf||!buf.byteLength)return out;var r=pbf(buf);
 r.each(r.len,function(n,v,a,e){if(n!==3)return;var L={name:'',ext:4096,keys:[],vals:[],f:[]};r.at(a);
  r.each(e,function(n,v,a,e){if(n===1)L.name=r.str(a,e);else if(n===5)L.ext=v;else if(n===3)L.keys.push(r.str(a,e));else if(n===4){var x=null;r.at(a);r.each(e,function(m,v,a,e){x=m===1?r.str(a,e):m===6?(v%2?-(v+1)/2:v/2):m===7?!!v:v});r.at(e);L.vals.push(x)}else if(n===2)L.f.push([a,e])});
  if(!want[L.name]){r.at(e);return}
  out[L.name]=L.f.map(function(q){var F={p:{},t:0,g:[]},gs=null;r.at(q[0]);r.each(q[1],function(n,v,a,e){if(n===2){r.at(a);while(r.pos()<e){var k=r.vi(),w=r.vi();F.p[L.keys[k]]=L.vals[w]}}else if(n===3)F.t=v;else if(n===4)gs=[a,e]});
   if(gs){r.at(gs[0]);var x=0,y=0,cur=null;while(r.pos()<gs[1]){var c=r.vi(),id=c&7,k=c>>3;if(id===7){if(cur&&cur.length)cur.push(cur[0]);continue}while(k--){var dx=r.vi(),dy=r.vi();x+=dx%2?-(dx+1)/2:dx/2;y+=dy%2?-(dy+1)/2:dy/2;if(id===1){cur=[];F.g.push(cur)}cur.push([x/L.ext,y/L.ext])}}}
   return F});r.at(e)});return out}
function simp(P,t){if(P.length<3)return P;var k=new Uint8Array(P.length),st=[[0,P.length-1]],t2=t*t;k[0]=k[P.length-1]=1;if(P[0][0]===P[P.length-1][0]&&P[0][1]===P[P.length-1][1]&&P.length>3){var m=P.length>>1;k[m]=1;st=[[0,m],[m,P.length-1]]}
 while(st.length){var s=st.pop(),a=P[s[0]],b=P[s[1]],dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,mx=0,mi=-1;for(var i=s[0]+1;i<s[1];i++){var u=q?((P[i][0]-a[0])*dx+(P[i][1]-a[1])*dy)/q:0;u=u<0?0:u>1?1:u;var ex=P[i][0]-a[0]-u*dx,ey=P[i][1]-a[1]-u*dy,d=ex*ex+ey*ey;if(d>mx){mx=d;mi=i}}if(mx>t2){k[mi]=1;st.push([s[0],mi],[mi,s[1]])}}
 return P.filter(function(_,i){return k[i]})}
function enc(P){var x=Math.round(P[0][0]),y=Math.round(P[0][1]),o=[x,y];for(var i=1;i<P.length;i++){var a=Math.round(P[i][0]),b=Math.round(P[i][1]);if(a===x&&b===y)continue;o.push(a-x,b-y);x=a;y=b}return o}
/* tiles cut roads into short pieces: join the ends back together so the kit stays small */
function join(LS,t){var E={},k=function(p){return Math.round(p[0]/40)+','+Math.round(p[1]/40)},used=new Uint8Array(LS.length),out=[];LS.forEach(function(l,i){[k(l[0]),k(l[l.length-1])].forEach(function(q){(E[q]=E[q]||[]).push(i)})});
 LS.forEach(function(l,i){if(used[i])return;used[i]=1;var c=l.slice();for(var side=0;side<2;side++){for(;;){var e=c[c.length-1],n=-1;(E[k(e)]||[]).some(function(j){if(!used[j]){n=j;return true}});if(n<0)break;used[n]=1;var q=LS[n];if(k(q[0])!==k(e))q=q.slice().reverse();c=c.concat(q.slice(1))}c.reverse()}out.push(c)});
 return out.map(function(c){return enc(simp(c,t))}).filter(function(e){return e.length>3&&(e.length>4||Math.abs(e[2])+Math.abs(e[3])>t*2)})}
function area(P){var s=0;for(var i=0,j=P.length-1;i<P.length;j=i++)s+=(P[j][0]+P[i][0])*(P[j][1]-P[i][1]);return Math.abs(s/2)}
function bb(P){var a=1e12,b=1e12,c=-1e12,d=-1e12;for(var i=0;i<P.length;i++){var x=P[i][0],y=P[i][1];if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y}return[a,b,c,d]}
function hit(b,h){return b[2]>-h&&b[0]<h&&b[3]>-h&&b[1]<h}
function pip(rings,x,y){var c=false;for(var r=0;r<rings.length;r++){var q=rings[r];if(x<q.b[0]||x>q.b[2]||y<q.b[1]||y>q.b[3])continue;var P=q.p;for(var i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!==(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c}return c}
var TILES=null;
async function tiles(H,z,half,want,on,range){if(!TILES){var tj=await get('https://tiles.openfreemap.org/planet');TILES=tj.tiles[0]}
 var n=Math.pow(2,z),sz=2*R/n,x0,x1,y0,y1;if(range){x0=range[0];x1=range[1];y0=range[2];y1=range[3]}else{x0=Math.floor((H[0]-half+R)/sz);x1=Math.floor((H[0]+half+R)/sz);y0=Math.floor((R-H[1]-half)/sz);y1=Math.floor((R-H[1]+half)/sz)}
 var J=[],out=[],bad=0;for(var x=x0;x<=x1;x++)for(var y=y0;y<=y1;y++)J.push([x,y]);var tot=J.length,done=0;
 async function run(){while(J.length){var j=J.shift(),b=null;try{b=await get(TILES.replace('{z}',z).replace('{x}',j[0]).replace('{y}',j[1]),{ms:25000},'bin')}catch(e){bad++}var T=tile(b,want),ox=j[0]*sz-R-H[0],oy=j[1]*sz-(R-H[1]);for(var l in T)T[l].forEach(function(f){f.g=f.g.map(function(r){return r.map(function(q){return[q[0]*sz+ox,q[1]*sz+oy]})})});out.push(T);on&&on(++done/tot)}}
 await Promise.all([1,2,3,4,5,6].map(run));if(bad>tot*.2)throw new Error('The map service isn’t answering');return out}
var MAJ={motorway:'a',trunk:'a',primary:'a',secondary:'mid',tertiary:'mid',minor:'min',service:'serv',track:'serv',path:'path',busway:'serv'};
function layer(TS,half,tol,o){var L={f:{fz3:[]},r:{min:[],mid:[],a:[]},s:[],rail:[],box:[-half,-half,half,half]},bn=0;
 function poly(k,f,min){f.g.forEach(function(r){if(r.length<4||area(r)<min||!hit(bb(r),half))return;var e=enc(simp(r,tol));if(e.length>6)(L.f[k]||(L.f[k]=[])).push(e)})}
 function line(A,f,t){f.g.forEach(function(r){if(r.length<2||!hit(bb(r),half))return;var e=enc(simp(r,t||tol));if(e.length>3)A.push(e)})}
 TS.forEach(function(T){
  (T.landuse||[]).forEach(function(f){var c=f.p.class;if(f.t!==3)return;if(c==='residential'||c==='suburb'||c==='neighbourhood')poly('res',f,o.min);else if(/industrial|commercial|retail/.test(c))poly('ind',f,o.min);else if(/pitch|playground|cemetery|golf/.test(c))poly('park',f,o.min)});
  (T.landcover||[]).forEach(function(f){if(f.t!==3)return;var c=f.p.class,s=f.p.subclass;if(c==='wood')poly('wood',f,o.min);else if(s==='allotments')poly('allot',f,o.min/4);else if(o.town&&/park|garden|recreation|village_green|golf/.test(s||''))poly('park',f,o.min)});
  (T.park||[]).forEach(function(f){if(f.t===3&&o.town)poly('park',f,o.min)});
  (T.water||[]).forEach(function(f){if(f.t===3)poly('water',f,o.min/3)});
  (T.waterway||[]).forEach(function(f){if(f.t===2&&(o.town||/river|canal/.test(f.p.class)))line(L.s,f)});
  (T.transportation||[]).forEach(function(f){if(f.t!==2)return;var c=f.p.class;if(c==='rail'){if(!f.p.service)line(L.rail,f);return}var k=MAJ[c];if(!k)return;if(!o.town&&(k==='serv'||k==='path'))return;line(L.r[k]||(L.r[k]=[]),f)});
  if(o.town)bn+=(T.building||[]).length});
 if(o.town&&bn<2600)TS.forEach(function(T){(T.building||[]).forEach(function(f){f.t===3&&poly('bldg',f,250)})});
 return L}
function flat(c){return c.type==='MultiPolygon'?[].concat.apply([],c.coordinates):c.type==='Polygon'?c.coordinates:[]}
var WFS='https://environment.data.gov.uk/spatialdata/flood-map-for-planning-flood-zones/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=dataset-04532375-a198-476e-985e-0579a0a11b47:Flood_Zones_2_3_Rivers_and_Sea&outputFormat=GEOJSON&srsName=EPSG:4326&cql_filter=';
function boxq(la,lo,dla,dlo){return "BBOX(shape,"+[lo-dlo,la-dla,lo+dlo,la+dla].map(function(x){return x.toFixed(5)}).join(',')+",'EPSG:4326')"}
async function zone(g){var j=await get(WFS+encodeURIComponent(boxq(g.lat,g.lon,.00012,.0002)),{ms:25000},'json',2);if(!j||!j.features)throw new Error('zones');var z=j.features.map(function(f){return f.properties.flood_zone});return z.indexOf('FZ3')>=0?'3':z.indexOf('FZ2')>=0?'2':'1'}
var C8=['north','north-east','east','south-east','south','south-west','west','north-west'];
function hms(m){var mi=m/1609.344;return mi<10?Math.round(mi*10)/10:Math.round(mi)}
async function route(H,a,b,fl,half,fast){var u='/route/v1/driving/'+a.lon.toFixed(5)+','+a.lat.toFixed(5)+';'+b.lon.toFixed(5)+','+b.lat.toFixed(5)+'?overview=full&geometries=geojson&steps=true',j=null;
 try{j=await get('https://router.project-osrm.org'+u,{ms:20000},'json',2)}catch(e){j=await get('https://routing.openstreetmap.de/routed-car'+u,{ms:20000},'json',2)}
 var r=j&&j.routes&&j.routes[0];if(!r)return null;var tot=r.distance,S=[],G=[];
 r.legs.forEach(function(l){l.steps.forEach(function(s){var n=(s.ref||'').split(';')[0].trim()||s.name||'';var c=s.geometry.coordinates.map(function(q){var m=merc(q[0],q[1]);return[m[0]-H[0],H[1]-m[1]]});var last=S[S.length-1];if(last&&(last.n===n||s.distance<60&&!n)){last.d+=s.distance;last.c=last.c.concat(c)}else S.push({n:n,d:s.distance,c:c})})});
 var big=S.filter(function(s){return s.n&&(s.d>tot*.06||s.d>8000)}),M=[];big.forEach(function(s){var l=M[M.length-1];if(l&&l.n===s.n){l.d+=s.d;l.c=l.c.concat(s.c)}else M.push({n:s.n,d:s.d,c:s.c})});if(M.length>12)M=M.filter(function(s){return s.d>tot*.05});
 var steps=M.map(function(s){var p=s.c[0],q=s.c[s.c.length-1],an=(Math.atan2(q[0]-p[0],-(q[1]-p[1]))*180/Math.PI+360)%360;return s.n+' '+C8[Math.round(an/45)%8]+', about '+hms(s.d)+(hms(s.d)===1?' mile':' miles')});
 var wet=[];if(fl&&fl.length)S.forEach(function(s){if(!s.n||wet.indexOf(s.n)>=0)return;var k=0;for(var i=0;i<s.c.length;i++){var q=s.c[i];if(Math.abs(q[0])<half&&Math.abs(q[1])<half&&pip(fl,q[0],q[1])){k++;if(k>1){wet.push(s.n);break}}}});
 S.forEach(function(s){G=G.concat(s.c)});return{mi:tot/1609.344,min:r.duration/60,via:M.map(function(s){return s.n}).slice(0,7),steps:steps,flood:wet,pts:enc(simp(G,tot>60000?60:12))}}
/* everything, with progress. A = answers, L = local facts or null, B = base map */
async function build(A,L,B,say,old){var M={},g=await geocode(A.home.pc);if(!g)throw new Error('That postcode wasn’t found. Check it on the Home page');
 var H=merc(g.lon,g.lat),k=1/Math.cos(g.lat*Math.PI/180),TH=2600*k,LH=13000*k;M.home=[+g.lon.toFixed(5),+g.lat.toFixed(5)];M.country=g.country||'England';M.place=A.home.town||g.district||'home';M.district=g.district||'';M.county=g.county||'';var ENG=M.country==='England';
 say('Streets near home',.02);
 var w14={landuse:1,landcover:1,park:1,water:1,waterway:1,transportation:1,transportation_name:1,building:1},w12={landuse:1,landcover:1,water:1,waterway:1,transportation:1,transportation_name:1,place:1};
 var t14=await tiles(H,14,TH,w14,function(p){say('Streets near home',.02+.3*p)}),t12=await tiles(H,12,LH,w12,function(p){say('The area around you',.32+.2*p)}),t6=await tiles(H,6,0,{transportation:1,transportation_name:1},function(p){say('Main roads across the UK',.52+.08*p)},[30,32,17,21]);
 var town=layer(t14,TH,1.6*k,{town:1,min:350}),local=layer(t12,LH,14*k,{min:9000});
 var wide={land:[],maj:[],sec:[]},o=merc(B.o[0],B.o[1]),dx=o[0]-H[0],dy=H[1]-o[1],mv=function(a){return[Math.round(a[0]+dx),Math.round(a[1]+dy)].concat(a.slice(2))};wide.land=B.land.map(mv);
 var sh=[],put=function(n,x,y,l,gap){for(var i=0;i<sh.length;i++)if(sh[i][0]===n&&Math.hypot(sh[i][1]-x,sh[i][2]-y)<gap)return;sh.push([n,Math.round(x),Math.round(y),l])};
 t6.forEach(function(T){(T.transportation||[]).forEach(function(f){if(f.t!==2)return;var c=f.p.class,A_=c==='motorway'?wide.maj:c==='trunk'?wide.sec:null;if(!A_)return;f.g.forEach(function(r){if(r.length>1)A_.push(r)})});(T.transportation_name||[]).forEach(function(f){var n=f.p.ref;if(!n||!/^[AM]\d/.test(n))return;f.g.forEach(function(r){var q=r[r.length>>1];put(n,q[0],q[1],/^M|\(M\)/.test(n)?1:2,/^M/.test(n)?55000:70000)})})});
 wide.maj=join(wide.maj,350);wide.sec=join(wide.sec,450);var names=[];t12.forEach(function(T){(T.transportation_name||[]).forEach(function(f){var n=f.p.ref;if(n&&/^[AB]\d/.test(n)&&f.t===2)f.g.forEach(function(r){var q=r[r.length>>1];if(Math.abs(q[0])<LH&&Math.abs(q[1])<LH)put(n,q[0],q[1],/^B/.test(n)?4:3,5000*k)})})});
 var towns=B.towns.map(function(t){return[t[0],t[1]+Math.round(dx),t[2]+Math.round(dy),t[3]]}),villages=[],seen={};towns.forEach(function(t){if(Math.hypot(t[1],t[2])<LH*1.5)seen[t[0]]=1});
 t12.forEach(function(T){(T.place||[]).forEach(function(f){var n=f.p.name,c=f.p.class;if(!n||seen[n]||!/town|village|hamlet|suburb|neighbourhood|quarter/.test(c)||f.t!==1)return;var q=f.g[0][0];if(Math.abs(q[0])>LH||Math.abs(q[1])>LH)return;seen[n]=1;villages.push([n,Math.round(q[0]),Math.round(q[1]),/village|town/.test(c)?2:1])})});
 var st={};t14.forEach(function(T){(T.transportation_name||[]).forEach(function(f){var n=f.p.name;if(!n||f.t!==2||/path|track/.test(f.p.class))return;f.g.forEach(function(r){var b=bb(r),l=Math.hypot(b[2]-b[0],b[3]-b[1]),q=r[r.length>>1];if(Math.abs(q[0])>TH||Math.abs(q[1])>TH)return;(st[n]=st[n]||[]).push([l,q[0],q[1],f.p.class,r])})})});
 var streets=[];Object.keys(st).forEach(function(n){st[n].sort(function(a,b){return b[0]-a[0]});var q=st[n][0];streets.push([n,Math.round(q[1]),Math.round(q[2]),q[0]])});streets.sort(function(a,b){return b[3]-a[3]});streets=streets.slice(0,420).map(function(s){return s.slice(0,3)});
 var fl=[];M.hasflood=false;
 if(ENG){say('Flood zones',.62);try{var fj=await get(WFS+encodeURIComponent("flood_zone='FZ3' AND "+boxq(g.lat,g.lon,.118,.118*k*.99))+'&count=6000',{ms:70000},'json',2);var add=function(half,tol,min,L_){fl.forEach(function(q){if(!hit(q.b,half)||area(q.p)<min)return;var e=enc(simp(q.p,tol));if(e.length>6)L_.f.fz3.push(e)})};
  fj.features.forEach(function(f){flat(f.geometry).forEach(function(r){var P=r.map(function(c){var m=merc(c[0],c[1]);return[m[0]-H[0],H[1]-m[1]]});fl.push({p:P,b:bb(P)})})});add(TH,2.5*k,150,town);add(LH,16*k,6000,local);M.hasflood=true;try{M.homezone=await zone(g)}catch(e){}
  var wetn=[];Object.keys(st).forEach(function(n){var s=st[n].filter(function(q){return/primary|secondary|tertiary|trunk|minor/.test(q[3])}),w=0;s.forEach(function(q){q[4].forEach(function(c){if(pip(fl,c[0],c[1]))w++})});if(w>1)wetn.push([n,w*(/primary|secondary|trunk/.test(s[0][3])?6:/tertiary/.test(s[0][3])?3:1)])});M.floodroads=wetn.sort(function(a,b){return b[1]-a[1]}).slice(0,14).map(function(x){return x[0]})}catch(e){if(!M.hasflood)M.floodfail=true}
  say('Official flood warning areas',.7);try{var fa=await get('https://environment.data.gov.uk/flood-monitoring/id/floodAreas?lat='+g.lat+'&long='+g.lon+'&dist=5',{ms:20000},'json',2);M.warnareas=(fa.items||[]).map(function(i){return{n:i.label,t:/FW/.test(i.notation)?'w':'a',d:Math.hypot(i.lat-g.lat,(i.long-g.lon)/k)}}).sort(function(a,b){return a.d-b.d}).slice(0,8).sort(function(a,b){return a.t<b.t?1:a.t>b.t?-1:a.d-b.d}).map(function(x){return{n:x.n,t:x.t}})}catch(e){}}
 M.map={town:town,local:local,wide:wide,towns:towns,villages:villages,sh:sh,streets:streets};M._fl=fl;M._g=g;await places(A,L,M,say,.74);delete M._fl;delete M._g;say('Done',1);return M}
/* positions and routes for everything with a postcode. Can be run again after the local facts arrive */
async function places(A,L,M,say,p0){L=L||{};var H=merc(M.home[0],M.home[1]),g={lon:M.home[0],lat:M.home[1]},k=1/Math.cos(g.lat*Math.PI/180),LH=13000*k,fl=M._fl||null;M.pts=M.pts||{};M.routes=M.routes||{};M.geo=M.geo||{};var W=[],arr=function(x){return Array.isArray(x)?x:[]};
 var add=function(id,q,rt,back){q=String(q||'').trim();if(q)W.push([id,q,rt,back])};
 if(A.meet2)add('meet2',normpc(A.meet2.pc),1);if(A.meet3)add('meet3',A.meet3.pc,1);(A.people||[]).filter(function(p){return p&&p.n}).forEach(function(p,i){if(p.away&&p.away.name)add('way'+i,p.away.pc,1,1)});(A.fam||[]).filter(function(p){return p&&p.n}).forEach(function(f,i){add('fam'+i,f.pc||f.place,1)});(A.contacts||[]).filter(function(p){return p&&p.n}).forEach(function(c,i){add('con'+i,normpc(c.addr))});
 if(A.vet)add('vet',normpc(A.vet.pc));if(A.nums&&A.nums.gp)add('gp',normpc(A.nums.gp.pc));arr(L.ae).slice(0,4).forEach(function(x,i){add('ae'+i,normpc(x.postcode),1)});arr(L.miu).forEach(function(x,i){add('miu'+i,normpc(x.postcode))});arr(L.pharmacy).forEach(function(x,i){add('ph'+i,normpc(x.postcode))});arr(L.fuel).forEach(function(x,i){add('fuel'+i,normpc(x.postcode))});arr(L.safe_places).forEach(function(x,i){add('safe'+i,normpc(x.postcode))});
 var miss=[],np={},nr={};for(var i=0;i<W.length;i++){var w=W[i],key=w[1].toUpperCase();say('Finding places and routes',p0+(1-p0)*i/W.length*.98);var G=M.geo[key];if(!G){try{G=await geocode(w[1])}catch(e){G=null}if(G)M.geo[key]={lat:G.lat,lon:G.lon,found:G.found}}if(!G){miss.push(w[1]);continue}var m=merc(G.lon,G.lat);np[w[0]]=[m[0]-H[0],H[1]-m[1]];
  if(w[2]&&Math.hypot(m[0]-H[0],m[1]-H[1])>60){var rk=key+(w[3]?'<':'>'),R0=M.rcache&&M.rcache[rk];if(!R0){try{R0=w[3]?await route(H,G,g,fl,LH):await route(H,g,G,fl,LH);await wait(900)}catch(e){R0=null}if(R0){(M.rcache=M.rcache||{})[rk]=R0}}if(R0)nr[w[0]]=R0}}
 M.pts=np;M.routes=nr;M.miss=miss;M.hashosp=Object.keys(np).some(function(q){return/^(ae|miu)/.test(q)});
 if(M.country==='England'&&A.meet2&&normpc(A.meet2.pc)&&M.geo[normpc(A.meet2.pc)]){try{M.m2zone=await zone(M.geo[normpc(A.meet2.pc)])}catch(e){}}return M}
return{build:build,places:places,geocode:geocode,normpc:normpc,_:{tile:tile,simp:simp,enc:enc,layer:layer,merc:merc,tiles:tiles}}})();
if(typeof module!=='undefined')module.exports=MapBuild;
