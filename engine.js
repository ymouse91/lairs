import {CARDS} from './cards.js';
export const N=6, SIZE=36;
export const terrainType=t=>['flood','chasm','lava'].includes(t);
export const coord=i=>String.fromCharCode(65+Math.floor(i/6))+(i%6+1);
export const adjacent=i=>[i-6,i+1,i+6,i-1].filter(j=>j>=0&&j<36&&(Math.abs(j-i)===6||Math.floor(i/6)===Math.floor(j/6)));
export const edge=(a,b)=>a<b?`${a}-${b}`:`${b}-${a}`;
export function random(seed){let n=2166136261;for(const c of String(seed))n=Math.imul(n^c.charCodeAt(0),16777619);return ()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
const shuffled=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const linked=(d,a,b)=>adjacent(a).includes(b)&&!d.walls.includes(edge(a,b));
export function reachable(d,start=d.start){const seen=new Set([start]),q=[start];for(const a of q)for(const b of adjacent(a))if(linked(d,a,b)&&!seen.has(b)){seen.add(b);q.push(b);}return seen;}
export function validateDungeon(d){
 const errors=[];const counts=t=>d.cells.filter(c=>c.type===t).length;
 if(d.cells.length!==36||!Number.isInteger(d.start)||d.start<0||d.start>35)return ['Luolaston rakenne on virheellinen.'];
 if(d.walls.length<17||d.walls.length>20)errors.push('Sijoita 17–20 sisäseinää.');
 if(new Set(d.walls).size!==d.walls.length||d.walls.some(e=>{const [a,b]=e.split('-').map(Number);return !adjacent(a).includes(b);}))errors.push('Seinissä on virhe.');
 for(const [t,n,label] of [['start',1,'lähtö'],['exit',1,'uloskäynti'],['chest',3,'arkkuja'],['monster',3,'hirviöitä'],['trap',3,'ansoja']])if(counts(t)!==n)errors.push(`${label}: tarvitaan ${n}.`);
 if(d.cells[d.start].type!=='start')errors.push('Lähtöruutu ei täsmää.');
 if(reachable(d).size!==36)errors.push('Kaikkiin 36 ruutuun on oltava reitti lähdöstä.');
 if(d.terrain){for(const t of ['flood','chasm','lava'])if(counts(t)!==1)errors.push('Maastopeliin tarvitaan yksi tulva, rotko ja laava.');for(let a=0;a<36;a++)if(terrainType(d.cells[a].type))for(const b of adjacent(a))if(b>a&&linked(d,a,b)&&terrainType(d.cells[b].type))errors.push('Maastoruudut eivät saa olla vierekkäin avoimen yhteyden päässä.');}
 const q=[[d.start,0,0,0]],seen=new Set([`${d.start},0,0,0`]),goals=new Set();
 for(const [a,m,t,z] of q){if(['exit','chest'].includes(d.cells[a].type))goals.add(a);for(const b of adjacent(a))if(linked(d,a,b)){const nm=m+(d.cells[b].type==='monster'),nt=t+(d.cells[b].type==='trap');const nz=z+Number(terrainType(d.cells[b].type));const k=`${b},${nm},${nt},${nz}`;if(nm<=1&&nt<=1&&nz<=1&&!seen.has(k)){seen.add(k);q.push([b,nm,nt,nz]);}}}
 if(goals.size!==4)errors.push('Jokaiselle arkulle ja uloskäynnille tarvitaan reitti, jolla on enintään yksi hirviö, yksi ansa'+(d.terrain?' ja yksi maastovaara.':'.'));
 return errors;
}
export function generateDungeon(seed,terrain=false){const r=random(seed);for(let attempt=0;attempt<500;attempt++){
 const d={start:0,terrain,walls:[],cells:Array.from({length:36},()=>({type:'empty'}))};
 const edges=[];for(let i=0;i<36;i++)for(const j of adjacent(i))if(j>i)edges.push(edge(i,j));
 for(const e of shuffled(edges,r)){d.walls.push(e);if(reachable(d).size<36)d.walls.pop();if(d.walls.length===20)break;}
 const places=shuffled(Array.from({length:36},(_,i)=>i),r);d.start=places[0];
 ['start','exit','chest','chest','chest','monster','monster','monster','trap','trap','trap',...(terrain?['flood','chasm','lava']:[])].forEach((t,i)=>{d.cells[places[i]]={type:t,...(t==='monster'?{hp:6}:{})};});
 if(!validateDungeon(d).length)return d;
 }throw Error('Luolaston luonti ei onnistunut.');}
const cardById=id=>CARDS.find(c=>c.id===id);
export function player(d){return {dungeon:structuredClone(d),pos:d.start,known:{},located:{},cubes:['basic','basic','basic','basic','quick','perception'].map(kind=>({kind,state:'spent'})),treasures:[],chests:0,monsters:0,traps:0,exited:false,turn:0,visits:{},pending:null,hustle:0,roll:[]};}
export function reveal(p,i){p.known[i]={walls:adjacent(i).filter(j=>!linked(p.dungeon,i,j)).map(j=>edge(i,j)),type:p.dungeon.cells[i].type,...(p.dungeon.cells[i].remnant?{remnant:p.dungeon.cells[i].remnant}:{})};delete p.located[i];}
export function refresh(p){for(const c of p.cubes)c.state=c.state==='spent'?'fresh':c.state==='fatigued'?'spent':c.state;p.turn++;}
export function createGame(mode='solo',seed='LAIRS',own=null,limit=16,terrain=false){terrain=terrain||!!own?.terrain;const deck=shuffled(CARDS.flatMap(c=>Array(c.copies).fill(c.id)),random(seed+':cards'));
 const g={version:1,mode,seed,limit,activePlayer:0,players:[player(generateDungeon(seed+':lair',terrain)),player(own||generateDungeon(seed+':own',terrain))],deck,market:[],discard:[],log:[],phase:'playing',firstExit:null,turn:0,rngState:Math.floor(random(seed+':dice')()*4294967296),outcome:null};
 for(let i=0;i<3;i++)g.market.push(g.deck.pop());for(const p of g.players)reveal(p,p.pos);refresh(g.players[0]);note(g,'Retki alkaa. Lähtöruutu on '+coord(g.players[0].pos)+'.');return g;
}
function rollRandom(g){g.rngState=(Math.imul(g.rngState,1664525)+1013904223)>>>0;return g.rngState/4294967296;}
export function note(g,s){g.log.unshift(s);g.log=g.log.slice(0,100);if(g.mode==='hotseat'){g.playerLogs??=[[],[]];const log=g.playerLogs[g.activePlayer||0];log.unshift(s);g.playerLogs[g.activePlayer||0]=log.slice(0,100);}}
export const playerName=(g,who)=>g.mode==='hotseat'?(g.names?.[who]||'Pelaaja '+(who+1)):(who===0?'Sinä':'Tietokone');
export function createHotseat(seed,dungeons,names=['Pelaaja 1','Pelaaja 2']){
 for(const d of dungeons)if(validateDungeon(d).length)throw Error('Luolaston on oltava sääntöjen mukainen.');
 if(dungeons.length!==2)throw Error('Tarvitaan kaksi luolastoa.');
 const g=createGame('hotseat',seed,null,16,!!dungeons[0].terrain);g.players=[player(dungeons[1]),player(dungeons[0])];g.names=names.map((n,i)=>String(n).trim().slice(0,24)||'Pelaaja '+(i+1));g.log=[];g.playerLogs=[[],[]];g.handoff=true;
 for(const p of g.players)reveal(p,p.pos);refresh(g.players[0]);note(g,g.names[0]+': retki alkaa.');return g;
}
export const units=p=>p.cubes.reduce((n,c)=>n+(c.state==='conserved'?2:c.state==='fresh'?1:0),0);
function hasKind(p,kind){return p.cubes.some(c=>c.kind===kind&&['fresh','conserved'].includes(c.state));}
function spend(p,n,kind=null){if(kind){const c=p.cubes.find(c=>c.kind===kind&&['fresh','conserved'].includes(c.state));if(!c)return false;p.paidCubes=[...(p.paidCubes||[]),p.cubes.indexOf(c)];c.state=c.state==='conserved'?'fresh':'spent';return true;}
 if(units(p)<n)return false;for(let j=0;j<n;j++){const c=[...p.cubes].sort((a,b)=>(a.kind==='basic'?0:1)-(b.kind==='basic'?0:1)).find(c=>['fresh','conserved'].includes(c.state));p.paidCubes=[...(p.paidCubes||[]),p.cubes.indexOf(c)];c.state=c.state==='conserved'?'fresh':'spent';}return true;}
function cost(p,n,kind){return kind&&hasKind(p,kind)?spend(p,1,kind):spend(p,n);}
export function fatigueChoices(p){const available=p.cubes.map((c,i)=>i).filter(i=>p.cubes[i].state!=='fatigued');if(p.fatiguePending?.freshOnly){const fresh=available.filter(i=>['fresh','conserved'].includes(p.cubes[i].state));if(fresh.length)return fresh;}return available;}
function fatigue(g,p,freshOnly=false,who=0){
 if(g.chooseFatigue&&(g.mode==='hotseat'||who===0)){const n=Math.min(2,p.cubes.filter(c=>c.state!=='fatigued').length);if(n)p.fatiguePending={remaining:n,freshOnly};return;}
 for(let i=0;i<2;i++){const available=p.cubes.filter(c=>c.state!=='fatigued'),fresh=available.filter(c=>['fresh','conserved'].includes(c.state)),pool=freshOnly&&fresh.length?fresh:available;const rank=c=>({spent:0,fresh:1,conserved:2}[c.state])*10+(c.kind==='basic'?0:1);pool.sort((a,b)=>rank(a)-rank(b));if(pool[0])pool[0].state='fatigued';}
}
export function eligible(p){return p.chests>=3||p.monsters>=3||(p.chests>=2&&p.monsters>=2);}
const hazard=p=>['monster','trap'].includes(p.dungeon.cells[p.pos].type);
function draw(g){if(!g.deck.length&&g.discard.length)g.deck=shuffled(g.discard.splice(0),()=>rollRandom(g));return g.deck.pop();}
function enter(g,p,to,wasKnown,who){const from=p.entryFromOverride??p.pos;delete p.entryFromOverride;if(p.dungeon.cells[to].type==='chasm'){reveal(p,to);p.hustle=0;p.peerTarget=null;if(g.chooseFatigue&&(g.mode==='hotseat'||who===0))p.terrainPending={type:'chasm'};note(g,playerName(g,who)+': rotko '+coord(to)+' estää astumisen. Käytä Hyppyä.');return;}p.pos=to;p.visits[to]=(p.visits[to]||0)+1;reveal(p,to);const c=p.dungeon.cells[to];const prefix=playerName(g,who);
 note(g,`${prefix}: ${coord(to)}${c.type==='empty'?' – tyhjä kammio.':c.type==='monster'?' – nälkäinen limamöykky!':c.type==='trap'?' – liukas kuilu!':c.type==='chest'?' – aarrearkku.':c.type==='exit'?' – uloskäynti.':c.type==='flood'?' – tulva!':c.type==='lava'?' – laava!':' – lähtö.'}`);
 p.forcedCheck=['monster','trap'].includes(c.type)&&wasKnown;
 if(['monster','trap'].includes(c.type)&&!wasKnown){fatigue(g,p,c.type==='trap',who);if(p.fatiguePending)p.fatiguePending.notice=c.type;note(g,'Yllätysisku! Kaksi energiakuutiota uupuu, jos mahdollista.');}
 if(c.type==='flood'){for(const i of new Set(p.travelCubes||[]))p.cubes[i].state='fatigued';p.terrainPending={type:'flood',paid:new Set(p.travelCubes||[]).size};if(!terrainChoices(p).length)p.terrainPending=null;else if(!g.chooseFatigue||(g.mode!=='hotseat'&&who===1))applyFlood(p,terrainChoices(p)[0]);}
 if(c.type==='lava')p.terrainPending={type:'lava',from};
 if(c.type==='chest'){p.chests++;p.treasures.push(draw(g));p.pending='treasure';c.type='empty';c.remnant='chest-opened';reveal(p,to);note(g,'Arkku avattu: sait sokkonoston. Valitse vielä yksi yhteisistä aarteista.');}
}
export function terrainChoices(p){const ids=p.cubes.map((_,i)=>i),by=state=>ids.filter(i=>p.cubes[i].state===state);return by('conserved').length?by('conserved'):by('fresh').length?by('fresh'):ids.filter(i=>p.cubes[i].state!=='fatigued');}
function applyFlood(p,i){const c=p.cubes[i];c.state=['fresh','conserved'].includes(c.state)?'spent':'fatigued';p.terrainPending=null;}
export function leapOptions(p){const out=[];for(const pit of adjacent(p.pos))if(p.known[pit]?.type==='chasm'&&linked(p.dungeon,p.pos,pit))for(const to of adjacent(pit))if(to!==p.pos&&!p.known[pit].walls.includes(edge(pit,to))&&p.known[to]?.type!=='chasm')out.push({pit,to});return out;}
export function pathKnown(p,target,throughFeatures=false){const q=[[p.pos]],seen=new Set([p.pos]);for(const path of q){const a=path.at(-1);if(a===target)return path;for(const b of adjacent(a))if(p.known[a]&&!p.known[a].walls.includes(edge(a,b))&&p.known[b]&&!seen.has(b)){if(a!==p.pos&&p.known[a].type!=='empty'&&!throughFeatures)continue;seen.add(b);q.push([...path,b]);}}return null;}
export function actionState(g,who,type,arg){
 const p=g.players[who],no=reason=>({enabled:false,reason}),yes={enabled:true,reason:''};
 if(g.phase!=='playing')return no('Retki on päättynyt.');
 if(g.mode==='hotseat'&&who!==g.activePlayer)return no('Toisen pelaajan vuoro.');
 if(p.terrainPending)return p.terrainPending.type==='chasm'?(type==='terrain-ack'?yes:no('Kuittaa ensin löydetty rotko.')):p.terrainPending.type==='lava'?(type==='terrain-check'&&(arg===undefined||Number.isInteger(arg)&&arg>=0&&arg<=units(p))?yes:no('Ratkaise ensin laavan pakollinen koe.')):(type==='flood-pay'&&(arg===undefined||terrainChoices(p).includes(arg))?yes:no('Valitse ensin tulvan lisäkuutio.'));
 if(p.fatiguePending)return type==='fatigue'&&(arg===undefined||fatigueChoices(p).includes(arg))?yes:no('Valitse ensin uupuvat kuutiot.');
 if(p.forcedCheck&&type!=='check')return no('Tunnettuun vaaraan astuminen vaatii ensin välittömän taistelun tai ansan purkamisen.');
 if(type==='end')return p.pending?no('Valitse ensin arkusta saamasi toinen aarre.'):yes;
 if(p.exited)return no('Olet jo poistunut luolastosta.');
 if(p.pending&&type!=='treasure')return no('Valitse ensin arkusta saamasi toinen aarre.');
 if(type==='treasure')return p.pending==='treasure'&&(arg===undefined?g.market.length>0:Number.isInteger(arg)&&!!g.market[arg])?yes:no('Valitse tarjolla oleva aarre.');
 const near=adjacent(p.pos).filter(i=>linked(p.dungeon,p.pos,i));
 const target=(items,reason)=>arg===undefined?(items.length?yes:no(reason)):(items.includes(arg)?yes:no(reason));
 if(type==='leap'){if(!hasKind(p,'quick')&&units(p)<2)return no('Hyppy tarvitsee nopeuskuution tai kaksi energiaa.');const options=leapOptions(p);return arg===undefined?(options.length?yes:no('Viereistä tunnettua rotkoa, jonka yli pääsee, ei ole.')):options.some(o=>o.to===arg)?yes:no('Valitse ruutu tunnetun rotkon avoimelta reunalta.');}
 if(type==='move')return units(p)<1?no('Energia ei riitä.'):target(near,'Tuohon suuntaan ei pääse.');
 if(type==='peer'){
  if(arg!==undefined&&p.known[arg])return no(p.known[arg].type==='chest'?`Arkku ruudussa ${coord(arg)} on jo löydetty. Valitse Askel ja astu sen ruutuun avataksesi sen.`:`Ruutu ${coord(arg)} on jo tutkittu. Valitse Askel siirtyäksesi sinne; kurkistus on vain tuntemattomiin ruutuihin.`);
  if(!hasKind(p,'perception')&&units(p)<2)return no('Kurkistus tarvitsee havaintokuution tai kaksi energiaa.');
  return target(near.filter(i=>!p.known[i]),'Viereistä tuntematonta ruutua ei ole saavutettavissa.');
 }
 // A nonempty destination stops the paid Hustle after entry; it never forbids entry.
 if(type==='hustle')return !p.hustle&&!hasKind(p,'quick')&&units(p)<2?no('Ryntäykseen tarvitaan nopeuskuutio tai kaksi energiaa.'):target(near,'Tuohon suuntaan ei pääse.');
 if(type==='backtrack'){
  if(!hasKind(p,'quick'))return no('Paluuseen tarvitaan nopeuskuutio.');
  if(arg!==undefined){
   if(arg===p.pos)return no('Olet jo tässä ruudussa.');
   if(!p.known[arg])return no('Paluu onnistuu vain tutkittuun ruutuun.');
   if(pathKnown(p,arg)?.length>1)return yes;
   const blocked=pathKnown(p,arg,true)?.slice(1,-1).find(i=>p.known[i].type!=='empty');
   if(blocked!==undefined){const feature={start:'lähtö',exit:'uloskäynti',chest:'arkku',monster:'hirviö',trap:'ansa'}[p.known[blocked].type]||'kohde';return no(`Paluu pysähtyy ruutuun ${coord(blocked)} (${feature}). Sen läpi ei voi palata kauemmas.`);}
   return no('Seinät tai tutkimattomat ruudut katkaisevat paluureitin.');
  }
  return target(Object.keys(p.known).map(Number).filter(i=>i!==p.pos&&pathKnown(p,i)?.length>1),'Tunnettua paluureittiä ei ole.');
 }
 if(type==='peerMove')return p.peerTarget!=null&&near.includes(p.peerTarget)?yes:no('Ei kurkistuksen jälkeistä ilmaista siirtoa.');
 if(type==='check'){
  if(!hazard(p))return no('Tässä ruudussa ei ole vaaraa.');
  // Buying zero dice is legal in the base rules; the UI names this an automatic failure.
  return arg===undefined||(Number.isInteger(arg)&&arg>=0&&arg<=units(p))?yes:no('Valitse käytettävien noppien määrä.');
 }
 if(type==='ethereal'||type==='obsidian'){
  if(!p.treasures.includes(type))return no('Et omista tätä aarretta.');
  if(hazard(p))return no('Vaaran luona voit vain taistella, purkaa tai poistua.');
  if(!hasKind(p,'perception'))return no('Tarvitset käytettävissä olevan havaintokuution.');
  const targets=Array.from({length:36},(_,i)=>i).filter(i=>!p.known[i]&&(type==='ethereal'||(!p.located[i]&&p.dungeon.cells[i].type!=='empty')));
  return type==='obsidian'?(targets.length?yes:no('Kaikki kohteet on jo paikannettu.')):target(targets,'Valitse tuntematon ruutu.');
 }
 if(type==='exit')return p.dungeon.cells[p.pos].type==='exit'&&eligible(p)?yes:no('Poistuminen vaatii uloskäynnin ja 3 arkkua, 3 hirviötä tai 2 kumpaakin.');
 return no('Tuntematon toiminto.');
}
export function act(g,who,type,arg){const availability=actionState(g,who,type,arg);if(!availability.enabled)return availability.reason;const p=g.players[who];p.paidCubes=[];if(g.phase!=='playing'||p.exited)return 'Retki on päättynyt.';if(p.pending&&type!=='treasure')return 'Valitse ensin arkusta saamasi toinen aarre.';
 if(type==='terrain-ack'){p.terrainPending=null;return null;}
 if(type==='flood-pay'){applyFlood(p,arg);return null;}
 if(type==='terrain-check'){const from=p.terrainPending.from;spend(p,arg);p.roll=Array.from({length:arg},()=>[1,2,2,3,3,4][Math.floor(rollRandom(g)*6)]);const total=p.roll.reduce((a,b)=>a+b,0);p.terrainPending=null;note(g,playerName(g,who)+' heitti laavassa '+total+(total<=2?' – takaisin ruutuun '+coord(from)+'.':' – pysyy laavassa.'));if(total<=2){p.travelCubes=[];enter(g,p,from,true,who);}return null;}
 if(type==='leap'){const option=leapOptions(p).find(o=>o.to===arg);cost(p,2,'quick');p.travelCubes=[...p.paidCubes];p.hustle=0;p.peerTarget=null;enter(g,p,arg,!!p.known[arg],who);return null;}
 if(type==='fatigue'){if(!p.fatiguePending||!fatigueChoices(p).includes(arg))return 'Valitse uupuva kuutio.';p.cubes[arg].state='fatigued';if(--p.fatiguePending.remaining===0)p.fatiguePending=null;return null;}
 if(type==='treasure'){if(p.pending!=='treasure'||!Number.isInteger(arg)||!g.market[arg])return 'Valitse tarjolla oleva aarre.';const id=g.market[arg];p.treasures.push(id);const next=draw(g);if(next)g.market[arg]=next;else g.market.splice(arg,1);p.pending=null;note(g,`${playerName(g,who)} valitsi aarteen: ${cardById(id).title}.`);return null;}
 if(type==='move'||type==='peer'||type==='hustle'){
  if(!adjacent(p.pos).includes(arg)||!linked(p.dungeon,p.pos,arg))return 'Tuohon suuntaan ei pääse.';
  if(type==='peer'&&p.known[arg])return p.known[arg].type==='chest'?`Arkku ruudussa ${coord(arg)} on jo löydetty. Valitse Askel ja astu sen ruutuun avataksesi sen.`:`Ruutu ${coord(arg)} on jo tutkittu. Valitse Askel siirtyäksesi sinne; kurkistus on vain tuntemattomiin ruutuihin.`;
  if(type==='hustle'&&!p.hustle){if(!cost(p,2,'quick'))return 'Ryntäykseen tarvitaan nopeuskuutio tai kaksi energiaa.';p.hustle=3;p.hustleCubes=[...p.paidCubes];}
  if(type!=='hustle'){if(!cost(p,type==='peer'?2:1,type==='peer'?'perception':null))return 'Energia ei riitä.';p.hustle=0;}
  if(type==='peer'){const mustMove=hazard(p);reveal(p,arg);p.peerTarget=mustMove?null:arg;note(g,`${playerName(g,who)} kurkisti ruutuun ${coord(arg)}.`);if(mustMove){p.travelCubes=[];enter(g,p,arg,true,who);}return null;}
  p.travelCubes=type==='hustle'?[...(p.hustleCubes||[])]:[...p.paidCubes];const known=!!p.known[arg],stopsHustle=p.dungeon.cells[arg].type!=='empty';enter(g,p,arg,known,who);p.peerTarget=null;if(type==='hustle'){p.hustle=Math.max(0,p.hustle-1);if(stopsHustle)p.hustle=0;}return null;
 }
 if(type==='peerMove'){if(p.peerTarget==null||!adjacent(p.pos).includes(p.peerTarget))return 'Ei kurkistuksen jälkeistä ilmaista siirtoa.';const to=p.peerTarget;p.peerTarget=null;p.travelCubes=[];enter(g,p,to,true,who);return null;}
 if(type==='backtrack'){const path=pathKnown(p,arg);if(!path||path.length<2)return 'Valitse tunnettu reitti tyhjien ruutujen kautta.';if(!spend(p,1,'quick'))return 'Paluuseen tarvitaan nopeuskuutio.';p.hustle=0;p.peerTarget=null;p.travelCubes=[...p.paidCubes];p.pos=path.at(-2);enter(g,p,arg,true,who);return null;}
 if(type==='check'){
  if(!hazard(p))return 'Tässä ruudussa ei ole vaaraa.';if(!Number.isInteger(arg)||arg<0||arg>units(p))return 'Valitse käytettävien noppien määrä.';spend(p,arg);p.forcedCheck=false;p.hustle=0;p.peerTarget=null;
  const c=p.dungeon.cells[p.pos],t=c.type,target=t==='monster'?c.hp:5;p.roll=Array.from({length:arg},()=>[1,2,2,3,3,4][Math.floor(rollRandom(g)*6)]);const total=p.roll.reduce((a,b)=>a+b,0),ok=arg>0&&total>=target;
  note(g,`${playerName(g,who)} heitti ${p.roll.join(' + ')||'0'} = ${total} (tavoite ${target}). ${ok?'Onnistui!':'Epäonnistui.'}`);
  if(ok){if(t==='monster')p.monsters++;else p.traps++;c.type='empty';c.remnant=t==='monster'?'monster-defeated':'trap-disarmed';}else {fatigue(g,p,t==='trap',who);if(t==='monster')c.hp=Math.max(1,c.hp-total);else {c.type='empty';c.remnant='trap-triggered';}}reveal(p,p.pos);return null;
 }
 if(type==='ethereal'||type==='obsidian'){
  if(hazard(p))return 'Vaaran luona voit vain taistella, purkaa tai poistua.';if(!p.treasures.includes(type))return 'Et omista tätä aarretta.';
  let target=arg;if(type==='ethereal'&&(!Number.isInteger(target)||target<0||target>=36||p.known[target]))return 'Valitse tuntematon ruutu.';
  if(type==='obsidian'){target=p.dungeon.cells.findIndex((c,i)=>!p.known[i]&&!p.located[i]&&c.type!=='empty');if(target===-1)return 'Kaikki kohteet on jo paikannettu.';}
  if(!spend(p,1,'perception'))return 'Tarvitset havaintokuution.';g.revealedTreasures??=[[],[]];if(!g.revealedTreasures[who].includes(type))g.revealedTreasures[who].push(type);p.hustle=0;p.peerTarget=null;if(type==='ethereal')reveal(p,target);else p.located[target]=p.dungeon.cells[target].type;note(g,`${playerName(g,who)} käytti palloa: ${coord(target)}.`);return null;
 }
 if(type==='exit'){if(p.dungeon.cells[p.pos].type!=='exit'||!eligible(p)||hazard(p))return 'Poistuminen vaatii uloskäynnin ja 3 arkkua, 3 hirviötä tai 2 kumpaakin.';p.exited=true;p.peerTarget=null;p.hustle=0;if(g.firstExit===null)g.firstExit=who;note(g,`${playerName(g,who)} poistui luolastosta!`);if(g.mode==='solo')finish(g,'exit');return null;}
 return 'Tuntematon toiminto.';
}
export function endEnergy(p){p.hustle=0;p.peerTarget=null;let free=hazard(p)||p.dungeon.cells[p.pos].type==='flood'?0:3-p.cubes.filter(c=>c.state==='conserved').length;for(const c of [...p.cubes].sort((a,b)=>(b.kind==='basic'?0:1)-(a.kind==='basic'?0:1))){if(c.state==='fresh'){if(free>0){c.state='conserved';free--;}else c.state='spent';}}}
export function cardScore(id,selected,p,first){const c=cardById(id),others=selected.filter(x=>x!==null);const count=t=>others.filter(x=>cardById(x).type_fi===t).length;let b=0;
 switch(id){case'dark':case'divinity':b=count('kirja')>1?3:0;break;case'guardian':case'priest':case'demon':case'goddess':b=count('patsas')-1;if(id==='guardian'&&count('amuletti'))b+=2;if(id==='priest'&&count('malja'))b+=2;break;
 case'pilferer':b=p.chests;break;case'moon':case'sun':b=2*others.filter(x=>cardById(x).type_fi==='sirpale'&&x!==id).length;break;
 case'harmony':case'discord':b=2*others.filter(x=>cardById(x).keyword===(id==='harmony'?'Harmony':'Discord')).length;break;
 case'grail':case'grim':case'goblet':b=count('malja')>1?4:0;if(id==='grail'&&count('sirpale'))b+=2;break;
 case'crown':case'tiara':b=count('kruunu')>1?1:0;if(id==='crown'&&first)b+=3;if(id==='tiara'&&Object.keys(p.known).length===36)b+=3;break;
 case'warrior':b=p.monsters;break;case'trapster':b=2*p.traps;break;}
 return c.base_vp+b;
}
export function score(g,who){const p=g.players[who],n=p.treasures.length,first=g.mode!=='solo'&&g.firstExit===who;let best=-1,selection=[];
 for(let mask=0;mask<2**n;mask++){const ids=p.treasures.filter((_,i)=>mask&(1<<i));if(ids.length>4)continue;const v=ids.reduce((s,id)=>s+cardScore(id,ids,p,first),0)+n-ids.length;if(v>best||(v===best&&ids.length>selection.filter(Boolean).length)){best=v;selection=p.treasures.map((_,i)=>!!(mask&(1<<i)));}}
 const monsters=p.monsters>=3?6:p.monsters>=2?2:0,exit=p.exited?(first?4:2):0;
 return {treasure:Math.max(0,best),monsters,exit,total:Math.max(0,best)+monsters+exit,selection};
}
export function finish(g,reason){g.phase='finished';g.handoff=false;const a=score(g,0),b=score(g,1);g.winner=a.total>b.total?0:a.total<b.total?1:g.firstExit;g.outcome=g.mode==='solo'?(reason==='exit'?'escaped':'timeout'):(a.total>b.total?'win':a.total<b.total?'loss':g.firstExit===0?'win':'loss');note(g,'Retki päättyi. Pisteet on laskettu parhaasta enintään neljän aarteen yhdistelmästä.');}
export function aiTurn(g){const p=g.players[1],before=JSON.stringify([p.pos,p.known,p.dungeon.cells,p.treasures]);refresh(p);let guard=0;
 while(g.phase==='playing'&&!p.exited&&guard++<120){
  if(p.terrainPending){if(p.terrainPending.type==='lava')act(g,1,'terrain-check',Math.min(units(p),2));else act(g,1,'flood-pay',terrainChoices(p)[0]);continue;}
  if(p.pending){let best=-1,choice=0;for(let i=0;i<g.market.length;i++){p.treasures.push(g.market[i]);const v=score(g,1).total;p.treasures.pop();if(v>best){best=v;choice=i;}}act(g,1,'treasure',choice);continue;}
  if(p.dungeon.cells[p.pos].type==='exit'&&eligible(p)){act(g,1,'exit');break;}
  if(p.forcedCheck){const c=p.dungeon.cells[p.pos];act(g,1,'check',Math.min(units(p),Math.max(1,Math.ceil((c.type==='trap'?5:c.hp)/2.5))));continue;}
  if(!units(p))break;
  // The planner reads only its own observations. Hidden cells are never candidate targets.
  const observed=p.known[p.pos];if(['monster','trap'].includes(observed.type)){const hp=observed.type==='trap'?5:p.dungeon.cells[p.pos].hp;act(g,1,'check',Math.min(units(p),Math.max(1,Math.ceil(hp/2.5))));continue;}
  const q=[[p.pos]],seen=new Set([p.pos]),candidates=[];
  for(const path of q){const a=path.at(-1),k=p.known[a];if(!k){candidates.push({path,priority:3});continue;}
   if(k.type==='chasm'){for(const b of adjacent(a))if(!k.walls.includes(edge(a,b))&&!seen.has(b)){seen.add(b);q.push([...path,b]);}continue;}
   if(a!==p.pos&&k.type!=='empty'&&k.type!=='start'){
    if(k.type==='exit'&&eligible(p))candidates.push({path,priority:100});
    else if(k.type==='chest')candidates.push({path,priority:30});
    else if(terrainType(k.type)){/* Terrain is traversable; continue searching beyond it. */}
    else if(k.type==='monster'||k.type==='trap')candidates.push({path,priority:k.type==='monster'?8:1});
   }
   for(const b of adjacent(a))if(!k.walls.includes(edge(a,b))&&!seen.has(b)){seen.add(b);q.push([...path,b]);}
  }
  candidates.sort((a,b)=>(b.priority/(b.path.length-1))-(a.priority/(a.path.length-1)));
  const route=candidates[0]?.path;if(!route||route.length<2)break;const next=route[1];
  if(p.known[next]?.type==='chasm'){const to=route[2];if(to!==undefined&&actionState(g,1,'leap',to).enabled)act(g,1,'leap',to);else break;}
  else if(!p.known[next]&&hasKind(p,'perception')){act(g,1,'peer',next);act(g,1,'peerMove');}
  else if(route.length>2&&hasKind(p,'quick')){let last=1;while(last+1<route.length&&p.known[route[last]]?.type==='empty'&&p.known[route[last+1]])last++;if(last>1)act(g,1,'backtrack',route[last]);else act(g,1,'move',next);}
  else act(g,1,'move',next);
 }
 endEnergy(p);g.aiStalled=before===JSON.stringify([p.pos,p.known,p.dungeon.cells,p.treasures])?(g.aiStalled||0)+1:0;
}
export function nextTurn(g){const who=g.mode==='hotseat'?g.activePlayer:0,p=g.players[who];if(p.terrainPending)return 'Ratkaise ensin maaston vaikutus.';if(p.fatiguePending)return 'Valitse ensin uupuvat kuutiot.';if(p.forcedCheck)return 'Ratkaise ensin tunnettu vaara.';if(p.pending)return 'Valitse ensin aarre.';if(g.phase!=='playing')return null;endEnergy(p);
 if(g.mode==='hotseat'){if(g.firstExit!==null&&g.firstExit!==who){finish(g,'duel');return null;}g.activePlayer=1-who;g.handoff=true;refresh(g.players[g.activePlayer]);note(g,playerName(g,g.activePlayer)+': vuoro '+g.players[g.activePlayer].turn+'.');return null;}
 if(g.mode==='duel'){if(g.firstExit===1){finish(g,'duel');return null;}aiTurn(g);if(g.firstExit===0){finish(g,'duel');return null;}}
 else if(p.turn>=g.limit){finish(g,'timeout');return null;}
 refresh(p);note(g,`Sinun vuorosi ${p.turn}${g.mode==='solo'?' / '+g.limit:''}.`);return null;}

export function autoEndTurn(g){
 if(g.phase!=='playing'||(g.mode==='hotseat'&&g.handoff))return false;
 const who=g.mode==='hotseat'?g.activePlayer:0,p=g.players[who];
 if(p.pending||p.terrainPending||p.fatiguePending||p.forcedCheck||p.hustle>0||p.peerTarget!=null)return false;
 // A free declaration of exit is resolved before the movement's turn can end.
 if(!p.exited&&eligible(p)&&p.dungeon.cells[p.pos].type==='exit')return false;
 if(!p.exited&&units(p)>0)return false;
 note(g,p.exited?'Poistuminen päättää vuoron.':'Käytettävät kuutiot loppuivat. Vuoro päättyy automaattisesti.');
 nextTurn(g);return true;
}
