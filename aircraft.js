import {drawCombatSprite} from './combat-sprite-draw.js';
import {trailPaletteFromPixels} from './ace-momentum.js';
import {outlineZeroSectorAircraft} from './zero-sector-aircraft.js';
import {outlineAircraftRim} from './aircraft-rim.js';
import {configureLegendArt} from './legend-squadron-combat.js';
const SQUADRON_FLIGHT_ART=Object.freeze({jasta5_patrol:'squadron-aircraft/jasta5-albatros.webp',cigognes_cannon_paint:'squadron-aircraft/cigognes-spad12.webp',cigognes_escort_paint:'squadron-aircraft/cigognes-spad.webp',hat_ring_paint:'squadron-aircraft/hat-ring-spad.webp',jasta18_paint:'squadron-aircraft/jasta18-fokker.webp',lafayette_paint:'squadron-aircraft/lafayette-nieuport.webp',spa65_paint:'squadron-aircraft/spa65-spad.webp',sqn56_paint:'squadron-aircraft/sqn56-se5a.webp',jasta2_paint:'squadron-aircraft/jasta2-albatros.webp'});
const SQUADRON_PAINT_ALIASES={spad12:'cigognes_cannon_paint',stork_spad:'cigognes_escort_paint',hatring_spad:'hat_ring_paint',jasta18_fokkerd7:'jasta18_paint',lafayette_nieuport17:'lafayette_paint',spad:'spa65_paint',se5a:'sqn56_paint',albatros_d5a:'jasta2_paint'};
const squadronPaintReady=key=>hasPaintedAircraft(SQUADRON_PAINT_ALIASES[key]||key),loadSquadronPaint=key=>paintedReady(SQUADRON_PAINT_ALIASES[key]||key);
import {configureExpansionArt} from './famous-squadron-expansion.js';
import {configureCigognesArt} from './cigognes-cannon-patrol.js';
import {configureHatRingArt} from './hat-ring-blockade.js?v=snap20261107&elite=20261109&counter=20261114';
import {configureFamousWingArt} from './famous-wing-combat.js';
import {fxReady as cigognesFxReady} from './fx-art.js?v=tame3';
import {configureTransportArt} from './transport-convoy.js';
import {configurePhotoReconArt} from './photo-recon-encounters.js';
import {PHOTO_RECON_ART,paintPhotoReconSprite} from './photo-recon-view.js';
import {SORTIE_FITS,PILOT_RENDER_ART} from './pilot-aircraft.js?v=pilotair1&art=pilot-recovery2';
import {clearCrewMatte} from './matte70.js?v=gal1';
import {BANK_ART} from './aircraft-bank-art.js?v=outline1';
import {AIRCRAFT_OUTLINE_ART,AIRCRAFT_ART_REVISION,AIRCRAFT_RIM_REPAIR_KEYS,revisedPlanform,planformRevision,paintedRevision} from './aircraft-outline-art.js?v=outline1&art=pilot-recovery2';
import {CREW_BAKED,CREW_NONE} from './aircraft-crew-baked.js?v=crewbake1';
// NPC crew is pre-composited offline (scripts/bake-npc-crew.mjs -> crew-baked/). The live
// compositor and its 785 KB seat table load only for art the bake has not covered yet.
const CREW_BAKE_MODE=typeof location!=='undefined'&&new URLSearchParams(location.search).get('crewbake')==='1';
let crewModulePromise=null;const crewModule=()=>crewModulePromise??=import('./aircraft-crew-cache.js?v=crew-20261026');
const crewNone=new Set(CREW_NONE),rimRepairs=new Set(AIRCRAFT_RIM_REPAIR_KEYS);
// Reuse the approved crewed paintings and fit them to the stock NPC sprite footprint.
const NPC_STOCK_CREW_ART={
 bank_plane_sopwith_dolphin:{file:'dolphin.webp',scale:.82},
 bank_plane_re8:{file:'re8.webp',scale:.79}
};
const crewArtFile=key=>NPC_STOCK_CREW_ART[key]?.file||CREW_BAKED[key];
// Exact stock-bank paint cells; these stay outside the evictable NPC art cache.
const BOMBER_TRANSFER_ART=Object.freeze({
 'transfer-caudron-r11':{path:'asset-bank/outlined/native/asset-bank/flight/bank_plane_caudron_r11.webp',x:0,y:0,w:288,h:320},
 'transfer-aeg-ji':{path:'asset-bank/outlined/native/asset-bank/flight/transfer-aeg-ji.webp',x:0,y:0,w:288,h:320},
 // These large hulls already have a fine authored outline; the added bank rim
 // becomes several screen pixels wide at the player airship's display scale.
 'transfer-r29':{path:'asset-bank/flight/transfer-r29.webp',x:0,y:0,w:288,h:320},
 'transfer-l30':{path:'asset-bank/flight/bank_airship_zeppelin_l30.webp',x:0,y:0,w:288,h:320},
 'bomber-transfer-o400':{path:'asset-bank/outlined/native/asset-bank/flight/livery_hp_o400.webp',x:576,y:0,w:288,h:320},
 'bomber-transfer-gotha':{path:'asset-bank/outlined/native/asset-bank/flight/livery_gotha_g4.webp',x:288,y:0,w:288,h:320}
});
// Hand-authored game-native pixel sprites. All detail is rasterized once on an
// integer grid; Canvas scaling keeps the same pixels in flight and the roster.
const AIRFRAMES={
 'white-fokkerdv55':{paint:['#596264','#aeb7b6','#e5e9e4','#fffef4'],wings:[[55,-20,22]],body:84,tail:22,nose:-40,cross:true},
 fokker:{paint:['#394435','#5d6848','#7f855d','#a9a779'],wings:[[43,16,15],[48,-4,17],[54,-27,20]],body:76,tail:22,nose:-40,cross:true},
 fokker_standard:{paint:['#394435','#5d6848','#7f855d','#a9a779'],wings:[[43,16,15],[48,-4,17],[54,-27,20]],body:76,tail:22,nose:-40,cross:true},
 albatros:{paint:['#554736','#8b6946','#c29861','#e2bd7b'],wings:[[46,2,15],[55,-22,21]],body:101,tail:25,nose:-47,cross:true},
 camel:{paint:['#323c2d','#586043','#7c8354','#a5a46e'],wings:[[48,2,17],[53,-17,21]],body:88,tail:23,nose:-42,country:'britain'},
 sopwith:{paint:['#111817','#252d29','#3d4740','#69736a'],wings:[[40,11,11],[45,-2,13],[49,-18,16]],body:92,tail:19,nose:-46,country:'britain'},
 nieuport:{paint:['#56676a','#8d9c98','#bac8be','#e5e9ce'],wings:[[33,6,10],[54,-17,20]],body:90,tail:20,nose:-44,country:'france'},
 nieuport_italian:{paint:['#56676a','#8d9c98','#bac8be','#e5e9ce'],wings:[[33,6,10],[54,-17,20]],body:90,tail:20,nose:-44,country:'italy'},
 spad:{paint:['#433e2c','#776444','#ac945e','#d0ba7e'],wings:[[49,2,18],[52,-17,21]],body:100,tail:23,nose:-48,country:'france'}
};
const cache=new Map(),shadows=new Map(),flashes=new Map();
// Dedicated painted pixel sprites for the two German airframes. Crop only the
// transparent padding at runtime; never stretch or recolor aircraft markings.
const painted=new Map();
// Only invalidate derived sprites for the artwork that actually changed.
// An unrelated late image must not force every on-screen plane to rebake.
function setPainted(key,image){
 const previous=painted.get(key);painted.set(key,image);
 if(key.startsWith('bank_')){bankTouched.delete(key);bankTouched.set(key,1);trimBankArtwork();}
 if(!previous)return;
 for(const [id,sprite] of cache)if(sprite===previous){
  cache.delete(id);shadows.delete(id);shadows.delete(id+'#meadow');
  for(const k of flashes.keys())if(k===id||k.startsWith(id+'#d'))flashes.delete(k);
  for(const k of damageCache.keys())if(k===id||k.startsWith(id+'#stage'))damageCache.delete(k);
 }
}

// Bound bank canvases and all derived variants; live aircraft cannot be evicted.
const bankTouched=new Map();let bankRetained=new Set();
export const hasPaintedAircraft=key=>painted.has(paintedSource(key));
export function retainBankArtwork(keys){bankRetained=new Set(keys)}
function trimBankArtwork(){
 while(bankTouched.size>24){const key=[...bankTouched.keys()].find(k=>!bankRetained.has(k));if(!key)break;
  const previous=painted.get(key);painted.delete(key);bankTouched.delete(key);
  for(const [id,sprite]of cache)if(id===key||sprite===previous){cache.delete(id);shadows.delete(id);shadows.delete(id+'#meadow');
   for(const k of flashes.keys())if(k===id||k.startsWith(id+'#d'))flashes.delete(k);
   for(const k of damageCache.keys())if(k===id||k.startsWith(id+'#stage'))damageCache.delete(k);
  }
 }
}
// Load the detailed painted WWI sprites once; each airframe keeps its own
// cache entry so Albatros can never inherit Fokker's canvas.
// Sprites ship with baked alpha; the matte pass only defensively clears any
// neutral preview matte still connected to the exterior on legacy art.
export function clearAircraftMatte(key,data,w,h){
 if(key==='bomber-transfer-gotha'){
  // The current bank cell already has open wing gaps; its chroma scraps are
  // alpha 1. Discard only that nearly invisible residue, keeping painted parts.
  for(let i=3;i<data.length;i+=4)if(data[i]>0&&data[i]<=8)data[i]=0;
  return;
 }
 if(!['baron_albatros','albatros_d2'].includes(key))return;
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;
 const add=(x,y)=>{if(x<0||x>=w||y<0||y>=h)return;const n=y*w+x;if(seen[n])return;seen[n]=1;const i=n*4,r=data[i],g=data[i+1],b=data[i+2];if(Math.min(r,g,b)<90||Math.max(r,g,b)-Math.min(r,g,b)>32)return;queue[tail++]=n;data[i+3]=0;};
 for(let x=0;x<w;x++){add(x,0);add(x,h-1)}for(let y=0;y<h;y++){add(0,y);add(w-1,y)}
 while(head<tail){const n=queue[head++],x=n%w,y=Math.floor(n/w);add(x-1,y);add(x+1,y);add(x,y-1);add(x,y+1)}
}
// Approximate real wingspans in metres; drawn width scales ~ (span/8.5)^0.8 so
// two-seaters read larger than scouts while staying inside the 144x160 canvas.
const WINGSPAN_M={navarre_nieuport11:7.52,frommherz_albatros_d3:9.05,fokker:7.19,fokker_standard:7.19,fokker_f1:7.19,fokker_jacobs:7.19,nieuport11:7.52,nieuport28:8,spad12:8,sopwith:8.08,pup:8.08,se5a:8.11,mccudden_se5a:8.11,nieuport:8.16,nieuport_italian:8.16,nieuport24:8.21,nungesser_nieuport24:8.21,spad:8.25,fokkerdv:8.34,albatros_d2:8.5,camel:8.53,airco_dh2:8.61,hanriot:8.7,fokkerd7:8.9,loewenhardt_fokkerd7:8.9,albatros:9.05,albatros_d5a:9.05,baron_albatros:9.05,wolff_albatros:9.05,hansa_brandenburg_cc:9.25,pfalz_d3a:9.4,berthold_pfalz:9.4,goering_fokkerd7:8.9,collishaw_sopwith:8.08,guynemer_spad:8.25,udet_fokkerdv:8.34,baracca_nieuport:8.16,eindecker:9.52,bristol_m1:9.8,dolphin:9.91,snipe:9.13,strutter:10.21,halberstadt_duo:10.77,gunbus:11.17,morane_ai:11.21,hannover_cl3:11.7,be2c:11.28,bristol_duo:11.96,aviatik:12.4,re8:12.98,dfw_cv:13.27,dh4:13.21,fe2b:14.55,junkers_j1:16,re7:17.45,gotha:23.7,roland_d6:9.42,siemens_d4:8.35,rickenbacker_spad:8.25,ball_se5a:8.11,barker_snipe:9.13,luke_nieuport28:8,voss_dr1:7.19,udet_fokkerd7:8.9,nungesser_nieuport:8.16,brumowski_albatros:9.05,gontermann_fokker:7.19,macchi_m5:11.9,macchi_m3:15.95,lohner_l:16.2,aeg_g4:18.4,friedrichshafen_g3:23.7,breguet14:14.36,voisin8:17.92,caudron_g4:17.2,ssw_d3:8.43,pfalz_d12:9,phonix_d1:9.75,aviatik_d1:9,junkers_d1:9,ansaldo_sva5:9.1,hb_w29:13.5,ff33:16,felixstowe_f2:29.05,shuttelanz_sl11:22.9,parseval:11.2,caquot_balloon:13.4,lothar_dr1:7.19,beaulieu_dr1:7.19,mai_dr1:7.19,hantelmann_dr1:7.19,jasta11_fokkerd7:8.9,jasta18_fokkerd7:8.9,jasta27_fokkerd7:8.9,jasta43_fokkerd7:8.9,gabriel_fokkerd7:8.9,jasta4_albatros:9.05,jasta5_albatros:9.05,jasta78b_albatros:9.05,kissenberth_albatros:9.05,allmenroder_albatros:9.05,jasta11a_albatros:9.05,jasta11b_albatros:9.05,jasta11c_albatros:9.05,jasta11d_albatros:9.05,baeumer_pfalz:9,degelow_pfalz:9,linke_crawford_phonix:9.75,kiss_phonix:9.75,arigi_aviatik:9,gotha_night:23.7,staaken_dark:42.3,brown_camel:8.53,mcelroy_camel:8.53,dazzle_camel:8.53,lufbery_nieuport17:8.16,schleich_albatros:9.05,dorme_nieuport:8.16,meulemeester_nieuport:8.16,eagle_nieuport28:8,coppens_hanriot:8.7,madon_spad:8.25,tarascon_spad:8.25,boyau_spad:8.25,hatring_spad:8.25,springs_se5a:8.11,proctor_se5a:8.11,checker_se5a:8.11,ruffo_sva5:9.1,pierozzi_macchi:11.9,udet_albatros:9.05,loerzer_albatros:9.05,frommherz_albatros:9.05,kirschstein_albatros:9.05,boelcke_albatros:9.05,woollett_camel:8.53,collett_camel:8.53,naval10_camel:8.53,belgian_camel:8.53,fonck_spad:8.25,thieffry_spad:8.25,italian_spad:8.25,deullin_spad:8.25,mannock_se5a:8.11,sqn85_se5a:8.11,collishaw_se5a:8.11,stork_nieuport:8.16,bishop_nieuport:8.16,navarre_nieuport:8.16,camo_nieuport:8.16,zebra_se5a:8.11,berthold_albatros:9.05,mueller_albatros:9.05,schoder_albatros:9.05,buttner_albatros:9.05,wolff2_albatros:9.05,nonal_camel:8.53,maclaren_camel:8.53,barker_camel:8.53,germain_spad:8.25,audemars_spad:8.25,carli_spad:8.25,belgium_spad:8.25,bishop_se5a:8.11,dallas_se5a:8.11,beauchamp_se5a:8.11,guynemer_nieuport:8.16,heurteaux_nieuport:8.16,carli_nieuport:8.16};
const spriteScale=key=>WINGSPAN_M[key]==null?1:Math.min(1.18,Math.max(.8,(WINGSPAN_M[key]/8.5)**.8));
const PAINTED_KEYS=['fokker','fokker_standard','fokker_f1','albatros','camel','sopwith','nieuport','nieuport_italian','spad12','fokkerdv','re7','fokkerd7','eindecker','se5a','bristol_duo','halberstadt_duo','baron_albatros','albatros_d2','nieuport24','pfalz_d3a','airco_dh2','spad','be2c','aviatik','strutter','nieuport11','nieuport28','hanriot','pup','dh5','re8','dh4','albatros_d5a','fokker_jacobs','goering_fokkerd7','collishaw_sopwith','guynemer_spad','udet_fokkerdv','baracca_nieuport','berthold_pfalz','siemens_d4','roland_d6','hannover_cl3','dfw_cv','junkers_j1','gotha','bristol_m1','dolphin','snipe','fe2b','gunbus','morane_ai','rickenbacker_spad','voss_dr1','udet_fokkerd7','nungesser_nieuport','ball_se5a','barker_snipe','luke_nieuport28','brumowski_albatros','gontermann_fokker','hansa_brandenburg_cc','lohner_l','macchi_m3','macchi_m5','wolff_albatros','loewenhardt_fokkerd7','mccudden_se5a','nungesser_nieuport24','aeg_g4','friedrichshafen_g3','breguet14','voisin8','caudron_g4','ssw_d3','pfalz_d12','phonix_d1','aviatik_d1','junkers_d1','ansaldo_sva5','hb_w29','ff33','felixstowe_f2','shuttelanz_sl11','parseval','caquot_balloon','staaken','handley-page','jasta4_albatros','jasta5_albatros','jasta78b_albatros','kissenberth_albatros','allmenroder_albatros','jasta11a_albatros','jasta11b_albatros','jasta11c_albatros','jasta11d_albatros','lothar_dr1','beaulieu_dr1','mai_dr1','hantelmann_dr1','jasta11_fokkerd7','jasta18_fokkerd7','jasta43_fokkerd7','gabriel_fokkerd7','jasta27_fokkerd7','baeumer_pfalz','degelow_pfalz','linke_crawford_phonix','kiss_phonix','arigi_aviatik','gotha_night','staaken_dark','brown_camel','mcelroy_camel','dazzle_camel','lufbery_nieuport17','dorme_nieuport','meulemeester_nieuport','eagle_nieuport28','coppens_hanriot','madon_spad','tarascon_spad','boyau_spad','hatring_spad','springs_se5a','proctor_se5a','checker_se5a','ruffo_sva5','pierozzi_macchi','udet_albatros','loerzer_albatros','frommherz_albatros','kirschstein_albatros','boelcke_albatros','woollett_camel','collett_camel','naval10_camel','belgian_camel','fonck_spad','thieffry_spad','italian_spad','deullin_spad','mannock_se5a','sqn85_se5a','collishaw_se5a','stork_nieuport','bishop_nieuport','navarre_nieuport','camo_nieuport','zebra_se5a','berthold_albatros','mueller_albatros','schoder_albatros','buttner_albatros','wolff2_albatros','nonal_camel','maclaren_camel','barker_camel','germain_spad','audemars_spad','carli_spad','belgium_spad','bishop_se5a','dallas_se5a','beauchamp_se5a','guynemer_nieuport','heurteaux_nieuport','carli_nieuport','schleich_albatros'];
const HANGAR_KEYS=['fokker','fokker_f1','fokker_standard','fokker_jacobs','baron_albatros','albatros','albatros_d2','eindecker','camel','sopwith','collishaw_sopwith','nieuport','nieuport_italian','nieuport24','baracca_nieuport','nungesser_nieuport24','luke_nieuport28','fokkerdv','udet_fokkerdv','spad','spad12','guynemer_spad','rickenbacker_spad','re7','fokkerd7','goering_fokkerd7','loewenhardt_fokkerd7','se5a','mccudden_se5a','ball_se5a','bristol_duo','halberstadt_duo','barker_snipe','brumowski_albatros','gontermann_fokker','wolff_albatros','berthold_pfalz'];
// New D.I uses the same preloaded painted-sprite path as the D.II.
const ALBATROS_D1_ART=['albatros_d1','prinz_friedrich_albatros_d1'];
// These approved masters have no root or pre-baked counterpart. Keep raw crop/
// outline rendering, but let readiness warm the exact file the decoder requests.
const albatrosD1Source=key=>ALBATROS_D1_ART.includes(key)?`./mech/${key}.webp?v=albatros-d1-20261103`:null;
PAINTED_KEYS.push(...ALBATROS_D1_ART);
HANGAR_KEYS.push(...ALBATROS_D1_ART);
// Crew compositing reads back two full sprite canvases and walks every pixel. A sortie can
// decode ~100 sprites in its first seconds, so run them one per idle slot instead of in a burst.
const crewJobs=[];let crewRunning=false;
const idle=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:250}):setTimeout(fn,16);
function pumpCrew(){const job=crewJobs.shift();if(!job){crewRunning=false;return}let r;try{r=job.fn()}catch(e){r=null}Promise.resolve(r).then(job.resolve,job.resolve);idle(pumpCrew)}
const queueCrew=fn=>new Promise(resolve=>{crewJobs.push({fn,resolve});if(!crewRunning){crewRunning=true;idle(pumpCrew)}});
// Match the established 288x320 aircraft rim once at decode, never during a frame.
// Already baked aircraft and their approved geometry remain untouched.
export function outlineUnbakedAircraft(source){
 return outlineAircraftRim(source);
}
const decodePainted=(key,skipCrew=false)=>new Promise(resolve=>{
 // resolve() is idempotent — the 45 s ceiling guarantees a stuck request or a
 // thrown decode can never hang whatever gate waits on this promise.
 let settled=false;const img=new Image();
 const finish=ok=>{if(settled)return;settled=true;clearTimeout(deadline);img.onload=null;img.onerror=null;if(!ok)img.src='';resolve(ok)};
 const deadline=setTimeout(()=>finish(false),45000);
 const commitPainted=out=>{if(!rimRepairs.has(key)||CREW_BAKE_MODE){setPainted(key,out);finish(true);return}queueCrew(()=>outlineUnbakedAircraft(out)).then(repaired=>{if(settled)return;if(!repaired){finish(false);return}setPainted(key,repaired);finish(true)})};
 const afterCrew=(result,done)=>{if(!result?.then){done();return}result.then(()=>{if(settled)return;try{done()}catch{finish(false)}},()=>{if(settled)return;try{done()}catch{finish(false)}})};
 if(SQUADRON_FLIGHT_ART[key]){img.onload=()=>{if(settled)return;(img.decode?img.decode():Promise.resolve()).catch(()=>{}).then(()=>{if(settled)return;try{const out=document.createElement('canvas');out.width=288;out.height=320;out.getContext('2d').drawImage(img,0,0);setPainted(key,out);finish(true)}catch{finish(false)}})};img.onerror=()=>finish(false);img.src=new URL('./'+SQUADRON_FLIGHT_ART[key],import.meta.url).href;return;}
 if(key==='support_staaken'){img.onload=()=>{try{const out=document.createElement('canvas');out.width=288;out.height=320;const c=out.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';const w=146,h=w*img.naturalHeight/img.naturalWidth;c.drawImage(img,144-w/2,152-h/2,w,h);setPainted(key,out);finish(true)}catch{finish(false)}};img.onerror=()=>finish(false);img.src=new URL('./support-staaken-20261101.webp?v=linen-20261123',import.meta.url).href;return;}
 if(key==='zero_sector_junkers_d1'){img.onload=()=>{try{const out=document.createElement('canvas');out.width=288;out.height=320;out.getContext('2d').drawImage(img,0,0,288,320);setPainted(key,outlineZeroSectorAircraft(out));finish(true)}catch{finish(false)}};img.onerror=()=>finish(false);img.src=new URL('./asset-bank/zero-district/junkers-d1.webp',import.meta.url).href;return;}
 // Pre-composited crewed sprite: the stored image is the final painted 288x320 canvas.
 const crewFile=!skipCrew&&!CREW_BAKE_MODE&&new URLSearchParams(location.search).get('mech')!=='0'?crewArtFile(key):null;
 if(crewFile){let crewTries=0;const url=new URL(`./crew-baked/${crewFile}`,import.meta.url);
  if(revisedPlanform(key))url.searchParams.set('v',planformRevision);
  if(key==='bomber-transfer-gotha')url.searchParams.set('v','gotha-native-20261112');
  // Decode off-thread before the copy: a sync decode inside drawImage is a mid-combat hitch.
  img.onload=()=>{if(settled)return;(img.decode?img.decode():Promise.resolve()).catch(()=>{}).then(()=>{
   if(settled)return;
   try{
    const out=document.createElement('canvas');out.width=288;out.height=320;
    const c=out.getContext('2d'),scale=NPC_STOCK_CREW_ART[key]?.scale??1;
    c.drawImage(img,144*(1-scale),152*(1-scale),img.naturalWidth*scale,img.naturalHeight*scale);
    // The shared paintings already have a black rim at the approved art scale.
    if(NPC_STOCK_CREW_ART[key]){setPainted(key,out);finish(true);}
    else commitPainted(out);
   }catch{finish(false)}
  })};
  img.onerror=()=>{if(++crewTries<4){url.searchParams.set('r',crewTries);img.src=url.href;return}img.onload=null;img.onerror=null;decodePainted(key,true).then(finish,()=>finish(false))};img.src=url.href;return;}
 // Crew step for art without a baked file: decide synchronously when the bake knows the key has no
 // crew; otherwise load the compositor lazily. Bake mode records the final painted canvas.
 const withCrew=(canvas,path,cell,done)=>{
  if(revisedPlanform(key)||(!CREW_BAKE_MODE&&crewNone.has(key))){done();return}
  crewModule().then(m=>{const seats=m.npcCrewSeats(path,cell);if(!seats){if(CREW_BAKE_MODE)window.__headonCrewBake?.none.push(key);done();return}
   afterCrew(queueCrew(()=>m.composeNpcCrew(canvas,cell?{path,cell}:{path})),()=>{done();if(CREW_BAKE_MODE)window.__headonCrewBake?.out.push({key,canvas:painted.get(key)})})},()=>done());
 };
 img.onload=()=>{if(settled)return;try{
  if(PHOTO_RECON_ART[key]){const out=document.createElement('canvas');out.width=288;out.height=320;paintPhotoReconSprite(out.getContext('2d'),img,key);queueCrew(()=>outlineUnbakedAircraft(out)).then(o=>{if(settled)return;setPainted(key,o||out);finish(true)});return;}
  if(bakedArt){const out=document.createElement('canvas');out.width=288;out.height=320;out.getContext('2d').drawImage(img,0,0);const done=()=>{commitPainted(out)};if(!SORTIE_FITS[key]?.crewBaked){withCrew(out,bakedArt,null,done);return}done();return;}
  // Pre-cropped transparent stock-bank art needs no full image pixel readback.
  // Downsample once on first appearance; the established cache/shadow pipeline follows.
  if(key.startsWith('bank_')||BOMBER_TRANSFER_ART[key]){
    const out=document.createElement('canvas');out.width=288;out.height=320;
    const oc=out.getContext('2d');oc.imageSmoothingEnabled=true;oc.imageSmoothingQuality='high';
    const art=BANK_ART[key]||BOMBER_TRANSFER_ART[key];if(!art){finish(false);return;}
    oc.drawImage(img,art.x,art.y,art.w,art.h,0,0,288,320);
    if(key==='bomber-transfer-gotha'){const pixels=oc.getImageData(0,0,288,320);clearAircraftMatte(key,pixels.data,288,320);oc.putImageData(pixels,0,0);}
    // The rim (21 full-canvas blits) runs in an idle slot, not inside a combat frame.
    // This corrected night cell and both retained atlas cells already include their authored rim.
    const done=()=>{if(!(key.startsWith('bank_')&&key!=='bank_livery_pup__night'&&!art.path.startsWith('asset-bank/outlined/'))){commitPainted(out);return}queueCrew(()=>outlineUnbakedAircraft(out)).then(o=>{if(settled)return;setPainted(key,o||out);finish(true)})};if(!art.crewBaked){withCrew(out,art.path,art,done);return}
    done();return;
  }
  const scan=document.createElement('canvas');scan.width=Math.ceil(img.naturalWidth/2);scan.height=Math.ceil(img.naturalHeight/2);const sc=scan.getContext('2d',{willReadFrequently:true});sc.drawImage(img,0,0,scan.width,scan.height);const pixels=sc.getImageData(0,0,scan.width,scan.height),rgba=pixels.data;if(key==='nieuport_italian')for(let i=0;i<rgba.length;i+=4){const r=rgba[i],g=rgba[i+1],b=rgba[i+2];if(rgba[i+3]>0&&b>70&&b>r*1.18&&b>g*1.05){rgba[i]=55;rgba[i+1]=132;rgba[i+2]=78}}clearAircraftMatte(key,rgba,scan.width,scan.height);clearCrewMatte(key,rgba,scan.width,scan.height);sc.putImageData(pixels,0,0);let minX=scan.width,minY=scan.height,maxX=-1,maxY=-1;
  for(let y=0;y<scan.height;y++)for(let x=0;x<scan.width;x++)if(rgba[(y*scan.width+x)*4+3]>128){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
  if(maxX>=minX&&maxY>=minY){const out=document.createElement('canvas');out.width=288;out.height=320;const oc=out.getContext('2d');oc.imageSmoothingEnabled=true;oc.imageSmoothingQuality='high';const w=maxX-minX+1,h=maxY-minY+1,k=Math.min(228/w,264/h)*spriteScale(key),dw=Math.round(w*k),dh=Math.round(h*k);oc.drawImage(scan,minX,minY,w,h,Math.round((288-dw)/2),Math.round(152-dh/2),dw,dh);const sil=document.createElement('canvas');sil.width=288;sil.height=320;const sx=sil.getContext('2d');sx.drawImage(out,0,0);sx.globalCompositeOperation='source-in';sx.fillStyle='#140f08';sx.fillRect(0,0,288,320);const rim=document.createElement('canvas');rim.width=288;rim.height=320;const rc=rim.getContext('2d');for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(dx*dx+dy*dy<=5)rc.drawImage(sil,dx,dy);rc.drawImage(out,0,0);const done=()=>{setPainted(key,rim);finish(true)},path=`${mechDir}${sourceKey}.webp`;withCrew(rim,path,null,done);return}finish(true);}catch{finish(false)}
 };let tries=0;const sourceKey=key==='nieuport_italian'?'nieuport':key;const mechDir=new URLSearchParams(location.search).get('mech')==='0'?'':'mech/';
 const stock=key.startsWith('bank_')||!!BOMBER_TRANSFER_ART[key],stockArt=BANK_ART[key]||BOMBER_TRANSFER_ART[key];if(stock&&!stockArt){finish(false);return;}
 const artRevision=key==='barker_snipe'&&mechDir?'barker-alpha-20261015':'347';
 const bakedArt=key==='salamander_trial'?'asset-bank/outlined/native/elite-patch/assets/salamander-squadron.webp':!stock&&(SORTIE_FITS[key]?`sortie-aircraft/flight/${key}.webp`:(AIRCRAFT_OUTLINE_ART[mechDir+key]||AIRCRAFT_OUTLINE_ART['mech/'+key]));
 const paintUrl=new URL(albatrosD1Source(key)||(PHOTO_RECON_ART[key]?`./${PHOTO_RECON_ART[key].path}`:bakedArt?`./${bakedArt}?v=${paintedRevision(key)}`:stock?`./${stockArt.path}?v=${AIRCRAFT_ART_REVISION}`:`./${mechDir}${sourceKey}.webp?v=gal1&b=${artRevision}`),import.meta.url);
 if(stock&&revisedPlanform(key))paintUrl.searchParams.set('v',planformRevision);
 const base=paintUrl.href;
 // A failed fetch must never cache the plane as permanently invisible: retry with
 // a cache-busting tag so stale error responses and flaky mobile radio recover.
 img.onerror=()=>{if(++tries<(stock?2:8)){img.src=base+'&r='+tries;return}finish(false)};img.src=base;
});
// Shared promise ownership prevents spawn gates and drawing from decoding twice.
const paintedLoads=new Map(),bankLoadQueue=[];let bankDecodes=0;
function loadPainted(key){
 if(painted.has(key))return Promise.resolve(true);
 if(paintedLoads.has(key))return paintedLoads.get(key);
 const bank=key.startsWith('bank_');let complete;
 const result=new Promise(resolve=>{complete=resolve});paintedLoads.set(key,result);
 const run=()=>{if(bank)bankDecodes++;decodePainted(key).then(complete,()=>complete(false)).finally(()=>{
  paintedLoads.delete(key);if(bank){bankDecodes--;bankLoadQueue.shift()?.();}
 });};
 if(bank&&bankDecodes>=2)bankLoadQueue.push(run);else run();
 return result;
}
// Sprites that failed or arrived late get re-requested on demand instead of the
// plane staying invisible for the rest of the session.
const paintedPending=new Set();
// A failing key waits a few seconds before the next draw retries it — otherwise an
// unreachable file spawns a new request on every frame the plane is on screen.
let activeBankLoads=0;
function ensurePainted(key){
 if(!key||painted.has(key)||paintedPending.has(key))return;
 const bank=key.startsWith('bank_');
 // Bank aircraft load only when first visible; cap concurrent image decode on mobile.
 if(bank&&activeBankLoads>=2)return;
 paintedPending.add(key);if(bank)activeBankLoads++;
 loadPainted(key).finally(()=>{if(bank)activeBankLoads--;setTimeout(()=>paintedPending.delete(key),bank?10000:4000)});
}
if(CREW_BAKE_MODE){
 const keys=[...new Set([...PAINTED_KEYS,...HANGAR_KEYS,...Object.keys(BANK_ART),...Object.keys(BOMBER_TRANSFER_ART)])];
 const authored=Object.fromEntries(Object.entries(CREW_BAKED).filter(([key])=>revisedPlanform(key)));
 window.__headonCrewBake={keys,load:loadPainted,out:[],none:[],authored};
}
export const hangarArtReady=Promise.all(HANGAR_KEYS.map(loadPainted));
// Gates a single painted sprite — the hangar waits on just the shown airframe
// instead of the whole painted set.
// The hangar passes aircraftKey() ids (fokker_red, fokker_voss…); resolve them to the painted file the
// sprite actually draws, as planeSprite does. Asking for 'fokker_red' fetched a file that does not exist
// and held the hangar splash through eight failed retries.
const paintedSource=key=>campaignSpriteAliases[key]||(key==='fokker_red'?'fokker':key==='fokker_voss'?'fokker_f1':key==='fokker'?'fokker_standard':key);
// Exact same baked source as decodePainted; boot prioritization must not warm raw/foreign art.
export function aircraftFlightSource(key){
 const source=paintedSource(key);if(albatrosD1Source(source))return new URL(albatrosD1Source(source),import.meta.url).href;if(SQUADRON_FLIGHT_ART[source])return new URL('./'+SQUADRON_FLIGHT_ART[source],import.meta.url).href;const mech=new URLSearchParams(location.search).get('mech')==='0'?'':'mech/';
 if(!CREW_BAKE_MODE&&mech&&crewArtFile(source)){
  const url=new URL(`./crew-baked/${crewArtFile(source)}`,import.meta.url);
  if(revisedPlanform(source))url.searchParams.set('v',planformRevision);
  return url.href;
 }
 // The D.I reward keeps an approved raw master and uses decodePainted's
 // scan/crop path. Its preload URL must match that request as well.
 if(source==='prinz_friedrich_albatros_d1')return new URL(`./${mech}${source}.webp?v=gal1&b=347`,import.meta.url).href;
 const path=PHOTO_RECON_ART[source]?.path||(SORTIE_FITS[source]?`sortie-aircraft/flight/${source}.webp`:(AIRCRAFT_OUTLINE_ART[mech+source]||AIRCRAFT_OUTLINE_ART['mech/'+source]));
 return path?new URL(`./${path}?v=${paintedRevision(source)}`,import.meta.url).href:'';
}
// Cache by decoded image so repainting or evicting a sprite refreshes its colors.
const trailPalettes=new WeakMap();
let trailColorContext;
export function aircraftTrailPalette(key){
 const image=painted.get(paintedSource(key));
 if(!image)return;
 if(trailPalettes.has(image))return trailPalettes.get(image);
 trailPalettes.set(image,undefined);
 const sample=()=>{
  try{
   if(!trailColorContext){
    const surface=document.createElement('canvas');
    surface.width=surface.height=24;
    trailColorContext=surface.getContext('2d',{willReadFrequently:true});
   }
   trailColorContext.clearRect(0,0,24,24);
   trailColorContext.drawImage(image,0,0,24,24);
   trailPalettes.set(image,trailPaletteFromPixels(trailColorContext.getImageData(0,0,24,24).data));
  }catch{/* Leave the neutral trail available if artwork cannot be sampled. */}
 };
 if(typeof requestIdleCallback==='function')requestIdleCallback(sample,{timeout:250});
 else setTimeout(sample,0);
}
export const paintedReady=key=>{const source=paintedSource(key);return painted.has(source)?Promise.resolve(true):loadPainted(source)};
const squadronWarmAttempts=new Map();
export function warmSquadronAircraft(id){
 const keys={cigognes:['cigognes_cannon_paint','cigognes_escort_paint'],'hat-ring':['hat_ring_paint'],jasta18:['jasta18_paint'],lafayette:['lafayette_paint'],jasta5:['jasta5_patrol'],spa65:['spa65_paint','dfw_cv'],sqn56:['sqn56_paint'],jasta2:['jasta2_paint']}[id];
 if(!keys||typeof Image==='undefined')return Promise.resolve(false);
 if(keys.every(hasPaintedAircraft))return Promise.resolve(true);
 const last=squadronWarmAttempts.get(id);if(last&&Date.now()-last.at<30000)return last.promise;
 const promise=Promise.all(keys.map(paintedReady)).then(result=>result.every(Boolean)).catch(()=>false);squadronWarmAttempts.set(id,{at:Date.now(),promise});return promise;
}

// Boot paints the hangar set and every generic airframe type (any stage may field them, often
// close to the player). Named ace / squadron liveries — about 100 keys, a few per stage — are
// painted on demand by app.js warmIncomingAircraft as they approach: painting all ~170 keys
// kept ~230 canvases (≈80 MB) alive while a stage draws 10–20 of them.
const LIVERY_KEY=/^[a-z0-9]+_(albatros|fokkerd7|fokkerdv|camel|spad|se5a|nieuport\d*|dr1|pfalz|phonix|aviatik|sva5|macchi|snipe|sopwith)$/;
const individualAircraftReady=[hangarArtReady,hangarArtReady.then(()=>Promise.all(PAINTED_KEYS.filter(k=>!HANGAR_KEYS.includes(k)&&!LIVERY_KEY.test(k)).map(loadPainted)))];
// The four aces once cut from this 2x2 atlas now ship as individual PNGs and are
// loaded through individualAircraftReady; keeping the list empty skips the atlas
// fetch entirely and prevents it overwriting the newer painted sprites.
const NEW_ACE_AIRCRAFT=[];
function clearNavyAtlasMatte(data,w,h){
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;
 const matte=i=>{const r=data[i],g=data[i+1],b=data[i+2];return b<86&&g<70&&r<54&&b>=g*.92&&g>=r*.9};
 const add=(x,y)=>{if(x<0||x>=w||y<0||y>=h)return;const n=y*w+x;if(seen[n])return;seen[n]=1;const i=n*4;if(!matte(i))return;data[i+3]=0;queue[tail++]=n};
 for(let x=0;x<w;x++){add(x,0);add(x,h-1)}for(let y=0;y<h;y++){add(0,y);add(w-1,y)}
 while(head<tail){const n=queue[head++],x=n%w,y=Math.floor(n/w);add(x-1,y);add(x+1,y);add(x,y-1);add(x,y+1)}
}
const newAceAircraftReady=!NEW_ACE_AIRCRAFT.length?Promise.resolve(true):new Promise(resolve=>{
 const img=new Image();img.onload=()=>{
  const cellW=Math.floor(img.naturalWidth/2),cellH=Math.floor(img.naturalHeight/2);
  NEW_ACE_AIRCRAFT.forEach((key,index)=>{
   const scan=document.createElement('canvas');scan.width=cellW;scan.height=cellH;const sc=scan.getContext('2d',{willReadFrequently:true});
   sc.drawImage(img,(index%2)*cellW,Math.floor(index/2)*cellH,cellW,cellH,0,0,cellW,cellH);
   const pixels=sc.getImageData(0,0,cellW,cellH),rgba=pixels.data;clearNavyAtlasMatte(rgba,cellW,cellH);sc.putImageData(pixels,0,0);
   let minX=cellW,minY=cellH,maxX=-1,maxY=-1;for(let y=0;y<cellH;y++)for(let x=0;x<cellW;x++)if(rgba[(y*cellW+x)*4+3]>128){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
   if(maxX<minX||maxY<minY)return;const out=document.createElement('canvas');out.width=288;out.height=320;const oc=out.getContext('2d');oc.imageSmoothingEnabled=true;oc.imageSmoothingQuality='high';
   const w=maxX-minX+1,h=maxY-minY+1,k=Math.min(236/w,272/h)*spriteScale(key),dw=Math.round(w*k),dh=Math.round(h*k);oc.drawImage(scan,minX,minY,w,h,Math.round((288-dw)/2),Math.round(152-dh/2),dw,dh);setPainted(key,out);
  });resolve(true);
 };img.onerror=()=>resolve(false);img.src=new URL('./new-aces-aircraft124.webp?v=gal1&b=345',import.meta.url).href;
});
// Painted battle-damage marks (bullet holes, torn canvas, scorch) applied over the
// authored sprites once a hull drops below half durability.
const damageDecals=[],damageCache=new Map(),damageOpaque=new WeakMap();
const damageDecalReady=new Promise(resolve=>{
 const img=new Image();img.onload=()=>{
  const cellW=Math.floor(img.naturalWidth/3),cellH=Math.floor(img.naturalHeight/3);
  for(let i=0;i<9;i++){
   const sc=document.createElement('canvas');sc.width=cellW;sc.height=cellH;const c=sc.getContext('2d',{willReadFrequently:true});
   c.drawImage(img,(i%3)*cellW,Math.floor(i/3)*cellH,cellW,cellH,0,0,cellW,cellH);
   const d=c.getImageData(0,0,cellW,cellH).data;let l=cellW,t=cellH,r=0,b=0,any=false;
   for(let y=0;y<cellH;y++)for(let x=0;x<cellW;x++)if(d[(y*cellW+x)*4+3]>40){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);any=true}
   if(!any){damageDecals.push(null);continue}
   const cell=document.createElement('canvas');cell.width=r-l+1;cell.height=b-t+1;cell.getContext('2d').drawImage(sc,l,t,r-l+1,b-t+1,0,0,r-l+1,b-t+1);damageDecals.push(cell);
  }damageCache.clear();resolve(true);
 };img.onerror=()=>resolve(false);img.src=new URL('./damage-decals.webp?v=gal1&b=345',import.meta.url).href;
});
// Deterministic per-airframe mark layout so a plane's scars stay put between frames.
function damageSeed(key){let h=2166136261;for(const ch of key){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function damageRand(a){return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296}}
function damagedSprite(base,key,stage=0){
 if(damageCache.has(key))return damageCache.get(key);
 const out=document.createElement('canvas');out.width=base.width;out.height=base.height;const c=out.getContext('2d',{willReadFrequently:true});
 c.drawImage(base,0,0);
 // All damage stages share this silhouette; read back its pixels once.
 let opaque=damageOpaque.get(base);
 if(!opaque){const px=c.getImageData(0,0,out.width,out.height).data,indices=[];
  for(let i=0;i<px.length;i+=4)if(px[i+3]>128)indices.push(i/4);
  opaque=Uint32Array.from(indices);damageOpaque.set(base,opaque);
 }
 // Marks paint on a separate layer first so they can be clipped to the
 // airframe silhouette — a scar must never float on open sky.
 const layer=document.createElement('canvas');layer.width=out.width;layer.height=out.height;const lc=layer.getContext('2d');
 const rnd=damageRand(damageSeed(key)),spots=(stage?2+stage*2:3)+Math.floor(rnd()*2);
 for(let s=0;s<spots&&opaque.length;s++){
  const d=damageDecals[Math.floor(rnd()*damageDecals.length)];if(!d)continue;
  const at=opaque[Math.floor(rnd()*opaque.length)],tx=at%out.width,ty=Math.floor(at/out.width);
  const w=4.5+rnd()*7,h=w*d.height/d.width,a=(rnd()-.5)*.9;
  lc.save();lc.translate(tx,ty);lc.rotate(a);lc.globalAlpha=.75+rnd()*.25;lc.drawImage(d,-w/2,-h/2,w,h);lc.restore();
 }
 c.globalCompositeOperation='source-atop';c.drawImage(layer,0,0);c.fillStyle='rgba(24,19,12,.12)';c.fillRect(0,0,out.width,out.height);c.globalCompositeOperation='source-over';
 damageCache.set(key,out);return out;
}
export const aircraftReady=Promise.all([...individualAircraftReady,newAceAircraftReady,damageDecalReady]);
function build(key){
 key=campaignSpriteAliases[key]||key;

 if(key==='fokker_red')key='fokker';
 if(painted.has(key))return painted.get(key);
 const p=AIRFRAMES[key]||AIRFRAMES.camel,canvas=document.createElement('canvas');canvas.width=144;canvas.height=160;const c=canvas.getContext('2d');c.translate(72,76);const [dark,shade,base,light]=p.paint;
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const line=(x0,y0,x1,y1,color)=>{let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;while(true){r(x0,y0,1,1,color);if(x0===x1&&y0===y1)break;let e=2*err;if(e>=dy){err+=dy;x0+=sx}if(e<=dx){err+=dx;y0+=sy}}};
 const oval=(x,y,rx,ry,color)=>{for(let yy=-ry;yy<=ry;yy++){let w=Math.floor(rx*Math.sqrt(Math.max(0,1-yy*yy/(ry*ry))));r(x-w,y+yy,2*w+1,1,color)}};
 function cross(x,y){
  // 1917-style flared cross: white edging stays legible under rotation.
  // Draw a cross pattée with concave sides, not a plus or a roundel.
  const filled=(xx,yy)=>{let ax=Math.abs(xx-8),ay=Math.abs(yy-8);return (ay>=ax&&ax<=2+Math.floor(Math.max(0,ay-3)*.6))||(ax>=ay&&ay<=2+Math.floor(Math.max(0,ax-3)*.6))};
  for(let yy=0;yy<17;yy++)for(let xx=0;xx<17;xx++)if(filled(xx,yy))r(x+xx-9,y+yy-9,3,3,'#f3eada');
  for(let yy=0;yy<17;yy++)for(let xx=0;xx<17;xx++)if(filled(xx,yy))r(x+xx-8,y+yy-8,1,1,'#19201e');
 }
 function roundel(x,y){if(p.country==='italy'){oval(x,y,9,9,'#b94a42');oval(x,y,6,6,'#eee8d3');oval(x,y,3,3,'#39834f');return}oval(x,y,9,9,p.country==='france'?'#a44739':'#354d67');oval(x,y,6,6,'#e8e5ce');oval(x,y,3,3,p.country==='france'?'#354d67':'#b85243')}
 function wing(span,y,chord,top){
  // Rounded tips, fabric ribs, trailing aileron seam and layered shadow.
  r(-span+4,y-1,span*2-8,chord+3,dark);r(-span+1,y+2,span*2-2,chord-3,dark);r(-span+3,y,span*2-6,chord,shade);r(-span+5,y,span*2-10,chord-3,base);r(-span+6,y,span*2-12,2,light);
  for(let x=-span+11;x<span-5;x+=7){r(x,y+3,1,chord-6,light);r(x+1,y+3,1,chord-5,shade)}
  r(-span+6,y+chord-5,span*2-12,1,dark);r(-span+7,y+chord-4,span*2-14,1,base);
  for(let side of [-1,1]){r(side<0?-span+15:span-16,y+chord-5,1,4,dark);r(side<0?-span+30:span-31,y+chord-5,1,4,dark)}
  if(top){if(p.cross){cross(-span+17,y+10);cross(span-17,y+10)}else{roundel(-span+16,y+10);roundel(span-16,y+10)}}
 }
 // Undercarriage and lowest wing remain visible in the shallow overhead view.
 r(-13,5,3,24,'#202b26');r(10,5,3,24,'#202b26');line(-11,8,0,-12,'#4c5142');line(11,8,0,-12,'#4c5142');r(-14,26,6,10,'#242925');r(9,26,6,10,'#242925');
 const tailY=p.nose+p.body-8;
 oval(0,tailY,p.tail,9,dark);oval(0,tailY-1,p.tail-2,7,base);r(-p.tail+6,tailY-5,p.tail*2-12,1,light);r(-p.tail+4,tailY+2,p.tail*2-8,1,shade);
 // Long plywood taper on Albatros; compact radial fuselage on Dr.I.
 const end=p.nose+p.body;for(let y=p.nose+6;y<=end;y++){let f=(y-p.nose)/p.body;let half=key==='albatros'?Math.max(3,Math.round(11*(1-f)+3*Math.sin(f*Math.PI))):Math.max(3,Math.round(10*(1-f)+2));r(-half,y,half*2+1,1,dark);r(-half+2,y,half*2-3,1,shade);r(-half+2,y,half+1,1,base);r(-2,y,2,1,light)}
 if(key==='albatros')for(let y=0;y<end-7;y+=10){line(-5,y,5,y+2,'#9b764e');r(-5,y+3,1,1,'#e2bd7b')}
 if(key==='spad'){r(-10,-38,4,21,'#3b4331');r(4,14,4,11,'#665942')}
 // Rudder with aircraft-specific national colors.
 if(p.cross){oval(0,end-3,6,11,'#e8dfc8');r(-1,end-11,2,16,'#30342d');r(-4,end-5,8,3,'#30342d')}else{oval(0,end-3,6,10,'#e4e0c6');if(p.country==='italy'){r(-5,end-9,3,13,'#39834f');r(3,end-9,3,13,'#b94a42')}else{r(-5,end-9,3,13,p.country==='france'?'#385575':'#aa4c40');r(3,end-9,3,13,p.country==='france'?'#ad4c3e':'#385575')}}
 // Paint lower wings first. The separated chord bands deliberately expose all
 // three planes on Dr.I at gameplay size, while preserving its compact body.
 for(let i=0;i<p.wings.length;i++){const [span,y,chord]=p.wings[i];if(i){const previous=p.wings[i-1];for(let side of [-1,1]){line(side*34,previous[1]+4,side*34,y+chord-1,'#242b27');line(side*35,previous[1]+4,side*35,y+chord-1,'#d0b887');if(key!=='fokker'){line(side*12,previous[1]+8,side*35,y+chord-1,'#b7b39b');line(side*34,previous[1]+6,side*13,y+chord-1,'#383e32')}}}wing(span,y,chord,i===p.wings.length-1)}
 // Cabane struts, twin machine-guns and open cockpit.
 line(-8,-8,-13,-18,'#262b24');line(8,-8,13,-18,'#262b24');r(-5,-24,3,14,'#242c29');r(3,-24,3,14,'#242c29');r(-5,-24,1,12,'#a6a99b');r(3,-24,1,12,'#a6a99b');
 oval(0,6,7,10,dark);oval(0,5,5,7,'#222b29');r(-4,0,8,2,'#d6bd87');r(-3,2,6,3,'#73938c');oval(0,8,3,4,'#ad8153');r(-2,6,4,2,'#e0ba79');
 if(key==='camel'){r(-8,-9,16,6,shade);r(-6,-10,12,2,light)}
 // Engine cowling, cooling vents, brass hub and a wooden two-blade propeller.
 const ny=p.nose;
 if(key==='albatros'||key==='spad'){oval(0,ny+5,10,9,dark);oval(0,ny+4,8,8,base);r(-5,ny+1,10,2,light);for(let i=-6;i<=6;i+=3)r(i,ny+6,1,5,'#353b31')}
 else{oval(0,ny+6,12,11,dark);oval(0,ny+4,11,9,key==='fokker'?'#bc3d35':'#a8aca0');oval(0,ny+6,8,7,'#343d37');for(let x=-6;x<=6;x+=3)r(x,ny+2,1,7,'#7f8575');r(-8,ny-2,16,2,key==='fokker'?'#ea7458':'#dbdecb')}
 line(-22,ny-6,22,ny-2,'#573f2b');line(-22,ny-5,22,ny-1,'#9e7442');line(-19,ny-5,19,ny-2,'#dab57a');oval(0,ny-3,3,3,'#c9b78b');r(-1,ny-5,2,3,'#efdcaa');
 // Small scuffs stay sparse so insignia and wing structure carry the silhouette.
 r(-24,p.wings.at(-1)[1]+3,3,1,'#e8d1a066');r(20,p.wings.at(-1)[1]+15,2,1,dark);
 return canvas;
}
export function aircraftKey(key,enemy=false,pilot=null){if(!enemy&&PILOT_RENDER_ART[pilot]?.[key])return PILOT_RENDER_ART[pilot][key];if(key==='fokker'&&!enemy){if(pilot==='baron')return 'fokker_red';if(pilot==='voss')return 'fokker_voss';if(pilot==='jacobs')return 'fokker_jacobs'}return key}
const SHADOW_SOFTNESS=3.2;
// 20261111 bank light (prototype). A banked wing is read from its light, not its size: the
// lowered wing falls into shade and the raised wing catches the sun. Two overlays per
// sprite are baked once; a turning aircraft costs one extra blit, a level one costs none.
let pendingLean=0;const leans=new Map();
export function setPlaneLean(v){pendingLean=Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0}
function leanOverlay(sprite,key,right){
 const id=key+(right?'#leanR':'#leanL');let cv=leans.get(id);if(cv)return cv;
 cv=document.createElement('canvas');cv.width=144;cv.height=160;const g=cv.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(sprite,0,0,144,160);
 const grad=g.createLinearGradient(8,0,136,0),dark='rgba(10,16,26,.5)',lit='rgba(255,241,206,.34)',none0='rgba(10,16,26,0)',none1='rgba(255,241,206,0)';
 // art space: nose up, +x is the right wing. Right bank lowers the right wing.
 grad.addColorStop(0,right?lit:dark);grad.addColorStop(.4,right?none1:none0);grad.addColorStop(.6,right?none0:none1);grad.addColorStop(1,right?dark:lit);
 g.globalCompositeOperation='source-in';g.fillStyle=grad;g.fillRect(0,0,144,160);
 if(leans.size>160)leans.delete(leans.keys().next().value);leans.set(id,cv);return cv;
}
// World light comes from the upper left, opposite the cast shadow.
const MEADOW_LIGHT_DIRECTIONS=12,MEADOW_LIGHT_STEP=2*Math.PI/MEADOW_LIGHT_DIRECTIONS;
const meadowSurfaces=new Map();
function meadowAirframeSurface(sprite,key,heading){
 const bearing=Math.round((-2.16-heading-Math.PI/2)/MEADOW_LIGHT_STEP);
 const direction=((bearing%MEADOW_LIGHT_DIRECTIONS)+MEADOW_LIGHT_DIRECTIONS)%MEADOW_LIGHT_DIRECTIONS;
 const id=key+'#sun'+direction;
 const cached=meadowSurfaces.get(id);
 if(cached?.sprite===sprite)return cached.surface;
 const surface=document.createElement('canvas');surface.width=144;surface.height=160;
 const g=surface.getContext('2d');
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(sprite,0,0,144,160);
 g.globalCompositeOperation='source-atop';
 const angle=direction*MEADOW_LIGHT_STEP,dx=Math.cos(angle)*65,dy=Math.sin(angle)*65;
 const daylight=g.createLinearGradient(72+dx,76+dy,72-dx,76-dy);
 daylight.addColorStop(0,'rgba(255,229,184,.26)');
 daylight.addColorStop(.28,'rgba(245,224,191,.10)');
 daylight.addColorStop(.55,'rgba(43,49,49,0)');
 daylight.addColorStop(1,'rgba(43,49,49,.25)');
 g.fillStyle=daylight;g.fillRect(0,0,144,160);
 // Retain the original sprite dimensions and cap the cache across all liveries.
 if(!cached&&meadowSurfaces.size>=72)meadowSurfaces.delete(meadowSurfaces.keys().next().value);
 meadowSurfaces.set(id,{sprite,surface});
 return surface;
}
export function planeSprite(c,x,y,a,key,scale=1,enemy=false,shadow=false,flash=0,damaged=false,meadowHeading=null){
 const redAce=key==='fokker_red',variant=key==='fokker_voss',standard=key==='fokker';const cacheKey=redAce?'fokker':variant?'fokker_voss':standard?'fokker_standard':key;
 const sourceKey=campaignSpriteAliases[key]||(redAce?'fokker':variant?'fokker_f1':standard?'fokker_standard':key);
 // Never fall back to the retired procedural planes while the authored art is
 // loading (or if an asset fails). A blank frame is preferable to a visual swap.
 if(!painted.has(sourceKey)){ensurePainted(sourceKey);return}
 if(sourceKey.startsWith('bank_')){bankTouched.delete(sourceKey);bankTouched.set(sourceKey,1);}
 if(!cache.has(cacheKey)){const source=cache.get(cacheKey)||build(redAce?'fokker':variant?'fokker_f1':standard?'fokker_standard':key);cache.set(cacheKey,source)}const damageStage=typeof damaged==='number'?Math.min(5,damaged):0;const sprite=damaged&&damageDecals.length?damagedSprite(cache.get(cacheKey),damageStage?cacheKey+'#stage'+damageStage:cacheKey,damageStage):cache.get(cacheKey);
 c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.rotate(a+Math.PI/2);
 const s=scale*.54;c.scale(s,s);
 const meadow=Number.isFinite(meadowHeading);
 if(shadow){const shadowKey=meadow?cacheKey+'#meadow':cacheKey,pad=meadow?7:0;
  if(!shadows.has(shadowKey)){const sh=document.createElement('canvas');sh.width=144+2*pad;sh.height=160+2*pad;const sc=sh.getContext('2d');sc.imageSmoothingEnabled=true;sc.imageSmoothingQuality='high';// 20261111 soft cast shadow, baked once per sprite: the silhouette is stamped in a small
  // ring so its edge feathers like a shadow thrown from height (no per-frame cost, no
  // canvas filter, which Safari lacks). The draw stays a single drawImage.
  const R=meadow?6:SHADOW_SOFTNESS;for(let i=0;i<12;i++){const t=i/12*Math.PI*2,r=i%2?R:R*.5;sc.globalAlpha=meadow?.12:.16;sc.drawImage(sprite,pad+Math.cos(t)*r,pad+Math.sin(t)*r,144,160)}
  sc.globalAlpha=meadow?.2:.3;sc.drawImage(sprite,pad,pad,144,160);sc.globalAlpha=1;sc.globalCompositeOperation='source-in';sc.fillStyle=meadow?'#28271e':'#14211a';sc.fillRect(0,0,sh.width,sh.height);shadows.set(shadowKey,sh)}c.globalAlpha*=.36;drawCombatSprite(c,'aircraft',shadows.get(shadowKey),-72-pad,-76-pad)}
 else {c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';drawCombatSprite(c,'aircraft',meadow?meadowAirframeSurface(sprite,damaged?cacheKey+'#d'+damageStage:cacheKey,meadowHeading):sprite,-72,-76,144,160);{const lean=pendingLean;pendingLean=0;if(Math.abs(lean)>.04){const a0=c.globalAlpha;c.globalAlpha=a0*Math.abs(lean);drawCombatSprite(c,'aircraft',leanOverlay(sprite,damaged?cacheKey+'#d'+damageStage:cacheKey,lean>0),-72,-76);c.globalAlpha=a0}}if(flash>0 && enemy){
   // Relight the painted hull. Dark ribs, insignia and prior damage stay visible
   // under bursts; the contact renderer supplies the short hot core at the hit.
   c.globalCompositeOperation='screen';
   c.globalAlpha*=Math.min(.88,flash/.16);
   c.drawImage(sprite,-72,-76,144,160);
  }else if(flash>0){
   // Reflect warm light off the painted wing and fuselage. The markings and
   // damage remain legible through the existing player damage pulse.
   const fk=damaged?cacheKey+'#d'+damageStage:cacheKey;
   if(!flashes.has(fk)){
    const f=document.createElement('canvas');f.width=144;f.height=160;
    const fc=f.getContext('2d');fc.imageSmoothingEnabled=true;fc.imageSmoothingQuality='high';
    fc.drawImage(sprite,0,0,144,160);
    fc.globalCompositeOperation='source-atop';fc.fillStyle='rgba(255,231,181,.12)';
    fc.fillRect(0,0,144,160);flashes.set(fk,f);
   }
   c.globalCompositeOperation='screen';
   c.globalAlpha*=Math.min(.9,flash/.16);c.drawImage(flashes.get(fk),-72,-76);
  }}
 c.restore();
}

// Restore the pre-enlargement support silhouette (about 96px Staaken / 150px
// Handley Page) while preserving the shared solo/co-op renderer and baked crew.
export const FRIENDLY_BOMBER_SCALE=Object.freeze({staaken:2.4,'handley-page':1.9});
export function drawFriendlyBomber(c,b,x=b.x,y=b.y){
 const scale=FRIENDLY_BOMBER_SCALE[b.airframe]||1.9,key=b.airframe==='staaken'?'support_staaken':b.airframe;
 planeSprite(c,x+14,y+22,b.a,key,scale,false,true);
 planeSprite(c,x,y,b.a,key,scale,false,false,b.hitFlash||0);
}

// Campaign aircraft mostly have dedicated PNGs; only the Mark IV tank remains on
// the atlas. The alias defaults below resolve the remaining campaign ids even when
// registerCampaignSpriteAliases has not run in this module instance.
// The smooth, dark bank D.I uses a different drawing style. Keep its flight identity,
// but draw the existing game-native D.I artwork, including its outline and cockpit.
const campaignSpriteAliases={'bank_livery_junkers_d1__night':'junkers_d1','white-fokkerdv55':'goering_fokkerd7',dh2:'airco_dh2',fokker_e1:'eindecker',fokker_d7_campaign:'fokkerd7',albatros_d5:'albatros_d5a',oeffag:'albatros',bristol:'bristol_duo',spad7:'spad',halberstadt:'halberstadt_duo',fokker_campaign:'fokker_standard'};
export function registerCampaignSpriteAliases(aliases){Object.assign(campaignSpriteAliases,aliases)}
// The review gallery also exercises alternate pilots, mission aircraft and transfer paints.
export function aircraftReviewKeys(){
 return new Set([
  ...PAINTED_KEYS,...HANGAR_KEYS,...Object.keys(campaignSpriteAliases),
  ...Object.keys(BANK_ART),...Object.keys(SORTIE_FITS),...Object.values(PILOT_RENDER_ART).flatMap(Object.values),
  ...Object.keys(SQUADRON_FLIGHT_ART),...Object.keys(PHOTO_RECON_ART),...Object.keys(BOMBER_TRANSFER_ART),
  ...Object.keys(AIRCRAFT_OUTLINE_ART).map(key=>key.replace(/^mech\//,'')),
  'fokker_red','fokker_voss','support_staaken','salamander_trial','zero_sector_junkers_d1'
 ]);
}
export const campaignArtReady=new Promise(resolve=>{
 const img=new Image();img.onload=()=>{
  for(const [i,key] of ['markiv'].entries()){
   const out=document.createElement('canvas');out.width=288;out.height=320;const c=out.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   const boxes=[[75,18,364,445]];
   const cell=i===0?5:i;
   const [x,y,w,h]=boxes[i],k=Math.min(228/w,264/h),dw=Math.round(w*k),dh=Math.round(h*k);
   c.drawImage(img,cell%3*512+x,Math.floor(cell/3)*512+y,w,h,Math.round((288-dw)/2),Math.round(152-dh/2),dw,dh);setPainted(key,out);
  }resolve(true);
 };img.onerror=()=>resolve(false);img.src=new URL('./campaign-units.webp?v=gal1&b=345',import.meta.url).href;
});


configurePhotoReconArt({ready:hasPaintedAircraft,load:paintedReady});

configureTransportArt({ready:hasPaintedAircraft,load:paintedReady});

configureCigognesArt({ready:squadronPaintReady,load:loadSquadronPaint,fxReady:()=>cigognesFxReady('cannonMotor')&&cigognesFxReady('muzzleHeavy')&&cigognesFxReady('gunSmoke')});
configureHatRingArt({ready:squadronPaintReady,load:loadSquadronPaint});
configureFamousWingArt({ready:squadronPaintReady,load:loadSquadronPaint});

configureExpansionArt({ready:squadronPaintReady,load:loadSquadronPaint});

configureLegendArt({ready:squadronPaintReady,load:loadSquadronPaint});
