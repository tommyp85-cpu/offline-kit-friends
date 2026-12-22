/* The question for the person's own Claude, and a careful reader for the answer */
var Ask=(function(){'use strict';
function prompt(A,M){M=M||{};var pc=(A.home.pc||'').toUpperCase().trim(),area=pc.replace(/\s*(\d)[A-Z]{2}$/,' $1'),pets=(A.pets||[]).filter(function(p){return p&&p.n}).length,ctry=M.country||KitContent.nation(pc),ni=ctry==='Northern Ireland';
 var where=[A.home.town,M.district&&M.district!==A.home.town?M.district:'',ctry].filter(Boolean).join(', ')+' (postcode area '+area+')';
 return 'I’m making an emergency kit for my household and need local facts for: '+where+'.\n\n'+
'Please search the web and find each item below. This may be used in a real emergency, so:\n'+
'- Use official sources first (NHS, council, water company, Ofcom and BBC transmitter data, gov.uk, SEPA, NRW, nidirect).\n'+
'- Check every phone number, postcode, opening time and radio frequency on a page you have actually opened. If you can’t confirm one, use null and say so in "unsure". Never guess.\n'+
'- Give full postcodes for places, because they are used to put them on a map.\n'+
'- Keep every note under 20 words, in plain English. No links or citation marks inside the values.\n\n'+
'What I need:\n'+
'1. ae: the 3 nearest hospitals with a 24-hour A&E for adults (consultant-led emergency department, open all night). Not minor injuries units.\n'+
'2. miu: up to 2 nearest minor injuries units, urgent treatment centres or walk-in centres, with opening hours.\n'+
'3. pharmacy: 2 or 3 nearest pharmacies, including one open late or on Sundays if there is one.\n'+
(ni?'4. ooh: the GP out-of-hours service and phone number for this health trust.\n':'')+
(pets?'5. vet_night: the nearest vet open or on call at night and weekends.\n':'')+
'6. water: the company that supplies the water, its 24-hour emergency number, and who handles sewers if different.\n'+
'7. dno: the electricity network operator (not the energy supplier). "text": its power cut text number if it has one. "text_how": what to put in the text. "psr": its Priority Services Register number.\n'+
'8. council: the council that deals with emergencies here: main number, out-of-hours number, dog warden number.\n'+
'9. roads: who to ring about a flooded or blocked road. fire: the free home fire safety visit number for this fire service.\n'+
'10. radio: FM frequencies that should reach this place, best first. r4 = BBC Radio 4 FM, r2 = BBC Radio 2 FM (2 or 3 each, from different transmitters if possible), local = BBC local or nation station first, then others that carry local news. "tx" = transmitter name.\n'+
'11. flood: one-sentence summary; "places" = streets or areas here that have flooded or are known to be at risk, with dates; "roads" = roads known to flood.\n'+
'12. high: 2 or 3 nearby places on higher ground, with approximate height.\n'+
'13. water_sources: up to 4 rivers, streams, springs or lakes nearby, by name (they will be marked “treat before drinking”).\n'+
'14. fuel: 3 or 4 fuel stations, including one open 24 hours if there is one.\n'+
'15. ways_out: the main roads out in each direction, where they lead, and any known problem (floods, steep in snow, a bridge).\n'+
'16. safe_places: buildings the council has named or used as rest centres. If none are published, the leisure centre, large school or village hall most likely to be used, and say “likely, not confirmed” in the note.\n\n'+
'Reply with ONE code block of JSON and nothing else, in exactly this shape. Leave a list empty if you find nothing:\n\n'+
'```json\n{"checked":"date you checked, like 5 Jan 2027",\n"ae":[{"name":"","address":"","postcode":"","phone":"","note":""}],\n"miu":[{"name":"","address":"","postcode":"","open":"","phone":"","note":""}],\n"pharmacy":[{"name":"","address":"","postcode":"","open":"","phone":""}],\n'+(ni?'"ooh":{"name":"","phone":""},\n':'')+(pets?'"vet_night":{"name":"","address":"","postcode":"","phone":"","note":""},\n':'')+'"water":{"name":"","phone":"","sewer":""},\n"dno":{"name":"","phone":"","text":"","text_how":"","psr":""},\n"council":{"name":"","phone":"","ooh":"","dog_warden":""},\n"roads":{"name":"","phone":""},\n"fire":{"name":"","phone":""},\n"radio":{"r4":[{"f":"","tx":"","note":""}],"r2":[{"f":"","tx":"","note":""}],"local":[{"name":"","f":"","tx":"","note":""}]},\n"flood":{"summary":"","places":[{"name":"","note":""}],"roads":[{"name":"","note":""}]},\n"high":[{"name":"","height":"","note":""}],\n"water_sources":[{"name":"","note":""}],\n"fuel":[{"name":"","address":"","postcode":"","open":"","note":""}],\n"ways_out":[{"direction":"","road":"","leads_to":"","note":""}],\n"safe_places":[{"name":"","address":"","postcode":"","note":""}],\n"unsure":["anything you could not confirm"],\n"sources":["web addresses you used"]}\n```'}
var SH={ae:['name','address','postcode','phone','note'],miu:['name','address','postcode','open','phone','note'],pharmacy:['name','address','postcode','open','phone'],high:['name','height','note'],water_sources:['name','note'],fuel:['name','address','postcode','open','note'],ways_out:['direction','road','leads_to','note'],safe_places:['name','address','postcode','note']},OB={ooh:['name','phone'],vet_night:['name','address','postcode','phone','note'],water:['name','phone','sewer'],dno:['name','phone','text','text_how','psr'],council:['name','phone','ooh','dog_warden'],roads:['name','phone'],fire:['name','phone']},PH={phone:1,ooh:1,dog_warden:1,psr:1,text:1};
function read(t){t=String(t||'');var a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('There’s no answer in there yet. Copy the whole code block from Claude, from the first { to the last }.');
 var s=t.slice(a,b+1),j=null,tr=[function(x){return x},function(x){return x.replace(/,\s*([}\]])/g,'$1')},function(x){return x.replace(/[“”]/g,'"').replace(/,\s*([}\]])/g,'$1')}];for(var i=0;i<tr.length&&!j;i++){try{j=JSON.parse(tr[i](s))}catch(e){}}
 if(!j||typeof j!=='object')throw new Error('That didn’t come through whole. Ask Claude: “Please send the JSON again, complete, in one code block.” Then paste it again.');
 var bad=[],n=0,str=function(v,k,w){if(v==null||typeof v==='object')return'';v=String(v).replace(/\[\d+\]|【[^】]*】/g,'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();if(/^(null|n\/a|unknown|none|not found|-)$/i.test(v))return'';if(PH[k]&&v){var m=v.replace(/\(0\)/,'').match(/\+?\d[\d\s()-]{1,16}\d/);v=m?m[0].replace(/[()-]/g,' ').replace(/\s+/g,' ').trim():'';if(!KitContent.phoneOk(v)){bad.push((w?w+': ':'')+'phone number left out, it didn’t look right');v=''}}
   if(k==='postcode'&&v){var p=MapBuild.normpc(v);if(!p){bad.push((w?w+': ':'')+'postcode left out, it didn’t look right');v=''}else v=p}return v.slice(0,220)};
 var obj=function(o,K){var r={},w=o&&o.name?String(o.name).slice(0,60):'';K.forEach(function(k){r[k]=str(o&&o[k],k,w)});return r};
 var L={checked:str(j.checked)||new Date().toDateString().slice(4)};for(var k in SH)L[k]=(Array.isArray(j[k])?j[k]:[]).slice(0,k==='ways_out'?8:4).map(function(o){return obj(typeof o==='string'?{name:o}:o,SH[k])}).filter(function(o){if(o.name||o.direction){n++;return true}});for(k in OB)if(j[k]&&typeof j[k]==='object'){L[k]=obj(j[k],OB[k]);if(L[k].name||L[k].phone)n++}
 var rd=j.radio||{},fq=function(A,nm){return(Array.isArray(A)?A:[]).slice(0,5).map(function(o){o=typeof o==='object'&&o?o:{f:o};var m=String(o.f==null?'':o.f).match(/\d{2,3}(\.\d{1,2})?/),v=m?+m[0]:0;if(v<87.5||v>108){bad.push((nm||o.name||'Radio')+': frequency left out, not on the FM dial');return null}return{f:v.toFixed(1),tx:str(o.tx),note:str(o.note),name:str(o.name)}}).filter(Boolean)};
 L.radio={r4:fq(rd.r4,'Radio 4'),r2:fq(rd.r2,'Radio 2'),local:fq(rd.local).filter(function(x){return x.name})};n+=L.radio.r4.length;
 var fl=j.flood||{},pl=function(A){return(Array.isArray(A)?A:[]).slice(0,10).map(function(o){return obj(typeof o==='string'?{name:o}:o,['name','note'])}).filter(function(o){return o.name})};L.flood={summary:str(fl.summary),places:pl(fl.places),roads:pl(fl.roads)};
 L.unsure=(Array.isArray(j.unsure)?j.unsure:[]).slice(0,20).map(function(x){return str(x)}).filter(Boolean);L.sources=(Array.isArray(j.sources)?j.sources:[]).slice(0,40).map(function(x){return typeof x==='string'?x:x&&x.url||''}).filter(function(x){return/^https?:\/\/[^\s<>"]+$/.test(x)});
 if(n<4)throw new Error('That doesn’t look like the local facts. Make sure you copied Claude’s answer, not the question.');return{L:L,bad:bad}}
return{prompt:prompt,read:read}})();
if(typeof module!=='undefined')module.exports=Ask;
