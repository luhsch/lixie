const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3000)};
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,'');
const money=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const id=c=>encodeURIComponent(c);
const localToday=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const validBirthDate=value=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value||''));if(!m)return false;const y=Number(m[1]),month=Number(m[2]),day=Number(m[3]),d=new Date(Date.UTC(y,month-1,day));return d.getUTCFullYear()===y&&d.getUTCMonth()===month-1&&d.getUTCDate()===day&&String(value)<=localToday()};
const hasMarketAccess=()=>{if(!S.user||S.user.anon||!validBirthDate(S.birthDate))return false;const [y,m,d]=S.birthDate.split('-').map(Number),now=new Date();let age=now.getFullYear()-y;if(now.getMonth()+1<m||now.getMonth()+1===m&&now.getDate()<d)age--;return age>=15};
const validNick=value=>{const nick=String(value||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(!/^[a-z0-9_]{3,20}$/.test(nick))return false;const words=nick.split('_').filter(Boolean),blockedRoots=['nazi','hitler','nigga','nigger','kkk','fascis'],blockedWords=/^(puta|puto|putinha|putinhas|putaria|putarias|putao|putoes|merda|merdas|porra|porras|caralho|caralhos|foda|fodas|foder|fodase|fuck|fucker|fucking|shit|bitch|bitches|cunt|cunts)([0-9]+)?$/;return !words.some(w=>blockedRoots.some(root=>w.includes(root))||blockedWords.test(w))&&!blockedRoots.some(root=>words.join('').includes(root))&&!(words.length>1&&blockedWords.test(words.join('')))};
const printedCode=c=>String(c).replace(/-day$/,'+').replace(/-night$/,'-').replace(/^(※?BP03-ER\d{2})-[ABC]$/,'$1+').replace(/^(※?BP03-ER\d{2})-[ABC]2$/,'$1-');
const waifuCardImage=code=>{const m=/^QY10-(.+)$/.exec(String(code));return m?`https://waifucards.ru/img/cards/MLP-T2W10/${encodeURIComponent(m[1])}.webp`:null};
const RAW=window.RAW||'';
const FIREBASE=window.FIREBASE||{apiKey:''};

// The catalog uses short tokens for recurring characters. Keep these local
// fallbacks here so the whole app can still initialize when no token script is loaded.
const PONY_TOKENS=window.PONY_TOKENS||{
  1:'Twilight Sparkle',2:'Twilight Sparkle - Seapony',3:'Pinkie Pie',4:'Rainbow Dash',5:'Rarity',6:'Fluttershy',7:'Applejack',
  11:'Princess Celestia',12:'Princess Luna',13:'Princess Cadance',14:'Shining Armor',15:'Spike',
  16:'Apple Bloom',17:'Sweetie Belle',18:'Scootaloo',21:'DJ Pon-3 (Vinyl Scratch)',22:'Maud Pie',23:'Big McIntosh',24:'Zecora'
};
const CHARACTER_PRIORITY_LIST=window.CHARACTER_PRIORITY_LIST||[];

/* catálogo sem duplicadas: uma carta por código, com todas as boxes */
const cards=new Map(), boxes=[], meta={}, includes=[];let box;
for(const l of RAW.split('\n').map(x=>x.trim())){
  const p=l.split('|');
  const canonRarity=r=>String(r).replace(/^(.+)※$/,'※$1');
  const add=(r,code,n)=>{r=canonRarity(r);n=n.trim().replace(/^\$(\d+)$/,(m,i)=>PONY_TOKENS[i]||m);
    const k=cards.get(code)||{code,r,n,boxes:[]};if(!k.boxes.includes(box))k.boxes.push(box);cards.set(code,k)};
  if(p[0]=='@SET'){boxes.push(box=p[1]);meta[box]={date:p[2],group:p[3]}}
  else if(p[0]=='@INCLUDE')includes.push([box,p[1]]);
  else if(p[0]=='B')p.slice(6).join('|').split(';').forEach((n,i)=>add(p[1],p[2]+String((+p[3]||1)+i).padStart(+p[4]||0,'0')+(p[5]||''),n));
  else if(p[0]=='I')add(p[1],p[2],p.slice(3).join('|'));
}
includes.forEach(([target,source])=>cards.forEach(c=>{if(c.boxes.includes(source)&&!c.boxes.includes(target))c.boxes.push(target)}));
const all=[...cards.values()];
const CARD_CHARACTER_NAMES={
  'QY03-N-019L1':'Applejack & Fluttershy — Peaks of Peril, S.08, Ep.23',
  'QY03-◇N-019L1':'Applejack & Fluttershy — Peaks of Peril, S.08, Ep.23',
  'QY06-N-001L1':'Mane Six — Travel-map scene card 01'
};
const MESES={january:1,february:2,march:3,april:4,may:5,june:6,july:7,august:8,september:9,october:10,november:11,december:12};
const dateKey=s=>{s=String(s||'');const y=+(/(\d{4})/.exec(s)||[])[1]||9999,m=MESES[((/[A-Za-z]+/.exec(s)||[''])[0]).toLowerCase()]||(/\d{4}\s*-\s*\d{4}/.test(s)?1:12),d=+(/\b(\d{1,2}),/.exec(s)||[])[1]||0;return y*400+m*32+d};
all.forEach(c=>{c.o=c.n;c.d=Math.min(...c.boxes.map(b=>dateKey(meta[b]?.date)));c.bi=Math.min(...c.boxes.map(b=>boxes.indexOf(b)))});
const dateOrig=Object.fromEntries(boxes.map(b=>[b,meta[b].date]));
/* códigos antigos (HY06-PRT-…) → corretos (HY06-PTR-…): migra dados já salvos */
const fx=k=>String(k).replace('HY06-PRT-','HY06-PTR-'), oldk=k=>String(k).replace('HY06-PTR-','HY06-PRT-');
const legacyStarterPhotoKey=k=>{const m=/^SD01-(RR|ER)0([1-6])$/.exec(String(k));if(!m)return k;return `SD01${String.fromCharCode(64+Number(m[2]))}-${m[1]}0${m[2]}`};
const fotoKey=k=>S.fotos[k]?k:S.fotos[oldk(k)]?oldk(k):S.fotos[legacyStarterPhotoKey(k)]?legacyStarterPhotoKey(k):k;
const nk=code=>id(code).replace(/\./g,'%2E'); /* chave do nome editado no Firestore */
/* Ordem de raridades por linha conforme a sequência definida para cada box. */
const RARITY_ORDERS={
  moon:'R SR HR SSR UR LSR SGR ZR SC ◇ZR',
  moon6:'R PTR SR HR SSR UR LSR SGR ZR SC ◇ZR',
  rainbow:'R FR SR TR SSR MTR UR TGR USR XR',
  rainbow5:'BASE ST TR R FR SR SSR UR TGR USR XR',
  funMoments:'N R SR ◇N SSR UR UGR <CR ◇CR',
  adventureTrip:'MTR SSR SCR UR USR AR OR BP ◇AR SE',
  tcg:'C U SPR ER SR CR GR ※ER ※GR RR ※SPR ※CR ※RR',
  dispelCold:'C TK U SPR ER SR CR GR ※ER ※GR RR ※SPR ※CR ※RR',
  equestriaGirls:'SF ZP YD DA SP',
  fallback:'N ◇N C U R FR ST BASE SR SF ER RR SSR SCR HR PTR MTR TR ZP L3 UR UGR USR TGR LSR YD L4 L4A L4B UR01 SPR SGR GR ZR SC CR XR AR OR BP SP DA L5 PR TPR K9PR K9 40TH TK PLD AP KS Ag Au DHK MT ZH CH SE'
};
const RARITY_ORDER=RARITY_ORDERS.fallback.split(' ');
const rarityOrderFor=boxName=>{
  const name=String(boxName||'').toLowerCase();
  if(name==='moon edition box 6')return RARITY_ORDERS.moon6;
  if(name.startsWith('moon edition box'))return RARITY_ORDERS.moon;
  if(name.includes('dispel cold'))return RARITY_ORDERS.dispelCold;
  if(name.startsWith('rainbow pack series 5'))return RARITY_ORDERS.rainbow5;
  if(name.startsWith('rainbow box'))return RARITY_ORDERS.rainbow;
  if(name.startsWith('fun moments box'))return RARITY_ORDERS.funMoments;
  if(name.startsWith('adventure trip suitcase'))return RARITY_ORDERS.adventureTrip;
  if(name.startsWith('equestria girls'))return RARITY_ORDERS.equestriaGirls;
  if(/starter deck|starter booster pack|fantasy wonderland|discord moment|nightmere night|dispel cold|princess coronation/.test(name))return RARITY_ORDERS.tcg;
  return RARITY_ORDERS.fallback;
};
const rarRank=(r,boxName)=>{
  const order=rarityOrderFor(boxName),exact=order.indexOf(r);
  if(exact>=0)return exact;
  const base=r.replace(/^[?◇※]+|[◇※]+$/g,''),i=order.indexOf(base);
  return i<0?1000:i+.5;
};

const rarityLevel=r=>{const b=r.replace(/^[?◇※]+|[◇※]+$/g,''),i=RARITY_ORDER.indexOf(b);let n=i<0?2:i<=6?0:i<=10?1:i<=18?2:i<=33?3:4;return /[◇※]/.test(r)?Math.min(4,n+1):n};
const pullOdds=v=>{const s=String(v||'').trim().toLowerCase().replace(',','.');let m=/^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)/.exec(s);if(m)return Number(m[1])/Number(m[2]);m=/^(\d+(?:\.\d+)?)\s+(?:por|per)\s+(?:pacote|pack|box)/.exec(s);return m?Number(m[1]):null};
const rarsOf=box=>[...new Set(all.filter(c=>!box||c.boxes.includes(box)).map(c=>c.r))].sort((a,b)=>rarRank(a,box)-rarRank(b,box)||a.localeCompare(b));
const rarOpts=(list,cur)=>'<option value="">Raridades</option>'+list.map(r=>`<option value="${esc(r)}"${r==cur?' selected':''}>${esc(r)}</option>`).join('');
const S={ob:new Set(),user:null,birthDate:'',birthDateChanges:0,admin:false,edit:false,wish:new Set(),wishKnown:new Set(),wishLoaded:false,wishLoadPromise:null,own:{},hearts:{},heartCountsLoaded:new Set(),prices:{},priceDrafts:{},heartCountsVisible:false,fotos:{},cache:{},imageEls:{},f:{},txt:window.__LIXIE_TEXT_CACHE__||{},boxes:{},names:{}};
const PRICE_CACHE_TTL=5*60*1000,priceCacheAt=new Map(),pricePending=new Set();
const heartCacheAt=new Map(),heartPending=new Set();
const wishCacheAt=new Map(),wishPending=new Set();
const SHOP={page:'list',sellerId:'',manage:false,mode:'Venda',step:'select',q:'',box:'',rarity:'',sellerQuery:'',directoryRows:[],sellerOrder:[],cart:{},have:{},want:{},offers:[],wantedCards:[],profiles:[],profile:null,pendingPhoto:'',pickedCodes:[],profileOffers:{},profileOfferTimes:{},offerPending:new Map(),wantedLists:{},wantedTimes:{},wantedPending:new Map(),directoryFetchedAt:0,offersOpen:false,wantedOpen:false,offerSearch:'',wantedSearch:''};
const SHOP_CACHE_TTL=30*60*1000;
let shopDirectorySearchTimer;
const cacheText=()=>{window.__LIXIE_TEXT_CACHE__=S.txt;try{localStorage.setItem('lixie-text-cache-v1',JSON.stringify(S.txt))}catch{}};
let F,A,db,auth;
const PEN='style="width:auto;margin:0 0 0 6px;padding:2px 7px;font-size:12px;vertical-align:middle"';
const pen=(act,attrs='')=>S.admin&&S.edit?` <button class="soft-button" data-act="${act}" ${attrs} title="Editar" ${PEN}>✏️</button>`:'';

let PRICE_FILE={version:0,updatedAt:null,prices:{}},priceDraftUid='',priceDraftPromise=null;
let CONTENT_FILE={version:0,texts:{},boxes:{},names:{}},PULL_FILE={version:0,rates:{}};
const staticContentMode=()=>Number(CONTENT_FILE.version)>=1,staticPullMode=()=>Number(PULL_FILE.version)>=1;
let PUBLISHED_SHOP={version:0,updatedAt:null,order:[],sellers:{}};
const staticShopMode=()=>Number(PUBLISHED_SHOP.version)>=1;
let shopPendingSummary=[],shopPendingSummaryAt=0,shopPendingSummaryPromise=null;
const shopPlain=value=>value==null?null:JSON.parse(JSON.stringify(value));
const shopComparable=value=>{if(Array.isArray(value))return value.map(shopComparable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).filter(k=>k!=='atualizado').sort().map(k=>[k,shopComparable(value[k])]));return value};
async function loadPublishedShopFile(){try{const r=await fetch(new URL('./shop.json',document.baseURI),{cache:'no-cache'});if(!r.ok)return;const d=await r.json();if(Number(d?.version)>=1&&d.sellers&&typeof d.sellers==='object')PUBLISHED_SHOP=d}catch(error){console.warn('Arquivo estático da Loja indisponível; mantendo a fonte atual.',error)}}
async function loadShopPending(uid){if(!staticShopMode()||!uid)return null;try{const d=await F.getDoc(F.doc(db,'loja_pendentes',uid));return d.exists()?d.data():null}catch(error){console.warn('Não foi possível ler a alteração pendente da Loja.',error);return null}}
async function saveShopPending(uid,profile,offers,wanted,deleted=false){if(!uid)throw new Error('Vendedor não identificado.');const cleanProfile=shopPlain(profile)||{};delete cleanProfile.atualizado;const value={uid,profile:cleanProfile,offers:shopPlain(offers)||[],wanted:shopPlain(wanted)||[],deleted:!!deleted,updatedAt:Date.now()};await F.setDoc(F.doc(db,'loja_pendentes',uid),value);shopPendingSummaryAt=0;return value}
async function loadShopPendingSummary(force=false){if(!S.admin||!staticShopMode())return [];if(!force&&Date.now()-shopPendingSummaryAt<5*60*1000)return shopPendingSummary;if(shopPendingSummaryPromise)return shopPendingSummaryPromise;shopPendingSummaryPromise=(async()=>{try{const s=await F.getDocs(F.collection(db,'loja_pendentes'));shopPendingSummary=s.docs.map(d=>({uid:d.id,...d.data()}));shopPendingSummaryAt=Date.now();return shopPendingSummary}catch(error){console.warn('Não foi possível carregar alterações pendentes da Loja.',error);shopPendingSummaryAt=Date.now();return shopPendingSummary}finally{shopPendingSummaryPromise=null}})();return shopPendingSummaryPromise}
function downloadShopJson(data){downloadJsonFile('shop.json',data)}
async function exportShopJson(){if(!S.admin||!db)return;try{let data;if(staticShopMode()){data=shopPlain(PUBLISHED_SHOP);const [pend,order]=await Promise.all([F.getDocs(F.collection(db,'loja_pendentes')),F.getDoc(F.doc(db,'meta','sellerOrder'))]);if(Array.isArray(order.data()?.uids))data.order=order.data().uids;for(const d of pend.docs){const v=d.data();if(v.deleted)delete data.sellers[d.id];else data.sellers[d.id]={...(v.profile||{}),uid:d.id,offers:v.offers||[],wanted:v.wanted||[]}}}else{const [profiles,order]=await Promise.all([F.getDocs(F.query(F.collection(db,'lojas'),F.where('ativo','==',true))),F.getDoc(F.doc(db,'meta','sellerOrder'))]);const sellers={};for(const doc of profiles.docs){const [offers,wanted]=await Promise.all([F.getDocs(F.collection(db,'lojas',doc.id,'ofertas')),F.getDocs(F.collection(db,'lojas',doc.id,'quer'))]);sellers[doc.id]={...doc.data(),uid:doc.id,offers:offers.docs.map(x=>x.data()),wanted:wanted.docs.map(x=>x.data())}}data={version:1,updatedAt:new Date().toISOString(),order:Array.isArray(order.data()?.uids)?order.data().uids:[],sellers}}downloadShopJson({...data,version:1,updatedAt:new Date().toISOString()});toast('shop.json exportado. Publique-o no GitHub para atualizar a Loja.')}catch(error){console.error(error);toast('Não foi possível exportar shop.json.')}}
async function clearPublishedShopChanges(){if(!S.admin||!staticShopMode())return;const pending=await loadShopPendingSummary(true),ready=pending.filter(x=>JSON.stringify(shopPlain(PUBLISHED_SHOP.sellers?.[x.uid]||null))===JSON.stringify(x.deleted?null:shopPlain({...x.profile,uid:x.uid,offers:x.offers||[],wanted:x.wanted||[]})));if(!ready.length)return toast('Nenhuma alteração da Loja já aparece no shop.json publicado.');if(!confirm(`Remover ${ready.length} alteração(ões) da Loja que já aparecem no JSON publicado?`))return;try{for(let i=0;i<ready.length;i+=400){const batch=F.writeBatch(db);ready.slice(i,i+400).forEach(x=>batch.delete(F.doc(db,'loja_pendentes',x.uid)));await batch.commit()}shopPendingSummary=shopPendingSummary.filter(x=>!ready.some(y=>y.uid===x.uid));shopPendingSummaryAt=Date.now();account();toast(`${ready.length} alteração(ões) da Loja removida(s) do Firestore.`)}catch(error){console.error(error);toast('Não foi possível limpar as alterações publicadas.')}}
const staticPriceMode=()=>Number(PRICE_FILE.version)>=1;
const priceDraftDiffers=(key,draft)=>{if(!draft)return false;const base=PRICE_FILE.prices[fx(key)];return draft.remove?base!==undefined:Number(draft.p)!==Number(base)};
const price=c=>{const key=id(c.code);if(staticPriceMode()){const draft=S.priceDrafts[key];return priceDraftDiffers(key,draft)?(draft.remove?null:Number(draft.p)):(PRICE_FILE.prices[key]??null)}return S.prices[key]?.p??null};
async function loadPublishedPriceFile(){try{const response=await fetch(new URL('./prices.json',document.baseURI),{cache:'no-cache'});if(!response.ok)return;const data=await response.json();if(data&&Number(data.version)>=1&&data.prices&&typeof data.prices==='object')PRICE_FILE={version:Number(data.version),updatedAt:data.updatedAt||null,prices:Object.fromEntries(Object.entries(data.prices).map(([k,v])=>[fx(k),Number(v)]).filter(([,v])=>Number.isFinite(v)))}}catch(error){console.warn('Arquivo de preços estáticos indisponível; mantendo a fonte atual.',error)}}
async function loadPublishedContentFiles(){try{const [c,p]=await Promise.all(['content.json','pullrates.json'].map(async file=>{const r=await fetch(new URL('./'+file,document.baseURI),{cache:'no-cache'});return r.ok?r.json():null}));if(c&&Number(c.version)>=1){CONTENT_FILE=c;S.txt={...(c.texts||{})};S.names=Object.fromEntries(Object.entries(c.names||{}).map(([k,v])=>[fx(k),v]));S.boxes={...(c.boxes||{})}}if(p&&Number(p.version)>=1)PULL_FILE=p}catch(error){console.warn('Arquivos estáticos de conteúdo indisponíveis; mantendo a fonte atual.',error)}}
function downloadJsonFile(filename,data){const blob=new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}
async function exportContentFiles(){if(!S.admin||!db)return;try{const [names,texts,boxes]=await Promise.all(['nomes','textos','boxes'].map(n=>F.getDoc(F.doc(db,'meta',n))));const n=names.data()||{},t=texts.data()||{},raw=boxes.data()||{},cleanBoxes={},rates={};for(const [key,val]of Object.entries(raw)){const item={...val};const rate={};for(const k of ['pull','pullSets','pullMode','pullHidden'])if(Object.hasOwn(item,k)){rate[k]=item[k];delete item[k]}cleanBoxes[key]=item;if(Object.keys(rate).length)rates[key]=rate}downloadJsonFile('content.json',{version:1,updatedAt:new Date().toISOString(),texts:t,boxes:cleanBoxes,names:n});downloadJsonFile('pullrates.json',{version:1,updatedAt:new Date().toISOString(),rates});toast('content.json e pullrates.json exportados. Publique os dois no GitHub.')}catch(error){console.error(error);toast('Não foi possível exportar conteúdo e pull rates.')}}
async function loadPriceDrafts(force=false){if(!S.admin||!db||!staticPriceMode())return;if(!force&&priceDraftUid===S.user?.uid)return;if(priceDraftPromise)return priceDraftPromise;const uid=S.user?.uid;if(!uid)return;priceDraftPromise=(async()=>{try{const snap=await F.getDocs(F.collection(db,'precos_pendentes'));S.priceDrafts=Object.fromEntries(snap.docs.map(doc=>[fx(doc.id),{...doc.data(),_docId:doc.id}]));priceDraftUid=uid;return true}catch(error){console.warn('Não foi possível carregar alterações de preço.',error);toast('Não foi possível carregar alterações de preço.');return false}finally{priceDraftPromise=null}})();return priceDraftPromise}
async function savePriceDraftChanges(changes){if(!S.admin||!db)return;const entries=Object.entries(changes);for(let i=0;i<entries.length;i+=400){const batch=F.writeBatch(db);for(const [key,value]of entries.slice(i,i+400)){const old=S.priceDrafts[key],docId=old?._docId||key,ref=F.doc(db,'precos_pendentes',docId);if(value==null)batch.delete(ref);else batch.set(ref,{...value,code:key,updatedAt:Date.now()})}await batch.commit()}for(const [key,value]of entries){if(value==null)delete S.priceDrafts[key];else S.priceDrafts[key]={...value,_docId:S.priceDrafts[key]?._docId||key}}account();redraw()}
function downloadPriceJson(prices){const content={version:1,updatedAt:new Date().toISOString(),prices:Object.fromEntries(Object.entries(prices).sort(([a],[b])=>a.localeCompare(b)))};const blob=new Blob([JSON.stringify(content,null,2)+'\n'],{type:'application/json'}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='prices.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}
async function exportPriceJson(){if(!S.admin||!db)return;try{let prices={};if(staticPriceMode()){const loaded=await loadPriceDrafts();if(loaded===false)throw new Error('A leitura das alterações pendentes falhou.');prices={...PRICE_FILE.prices};for(const [key,draft]of Object.entries(S.priceDrafts)){if(draft.remove)delete prices[key];else if(Number.isFinite(Number(draft.p)))prices[key]=Number(draft.p)}}else{const snap=await F.getDocs(F.collection(db,'precos'));snap.docs.forEach(doc=>{const value=doc.data()?.p;if(typeof value==='number'&&Number.isFinite(value))prices[fx(doc.id)]=value})}downloadPriceJson(prices);toast('Arquivo prices.json exportado. Publique-o no repositório para atualizar os preços do site.')}catch(error){console.error(error);toast('Não foi possível exportar os preços.')}}
async function clearPublishedPriceDrafts(){if(!S.admin||!staticPriceMode())return;await loadPriceDrafts();const ready=Object.entries(S.priceDrafts).filter(([key,draft])=>!priceDraftDiffers(key,draft));if(!ready.length)return toast('Nenhuma alteração pendente já está publicada no JSON.');if(!confirm(`Remover ${ready.length} alteração(ões) que já aparecem no JSON publicado?`))return;try{for(let i=0;i<ready.length;i+=400){const batch=F.writeBatch(db);ready.slice(i,i+400).forEach(([key,draft])=>batch.delete(F.doc(db,'precos_pendentes',draft._docId||key)));await batch.commit()}ready.forEach(([key])=>delete S.priceDrafts[key]);account();redraw();toast(`${ready.length} alteração(ões) publicada(s) removida(s) do Firestore.`)}catch(error){console.error(error);toast('Não foi possível limpar as alterações publicadas.')}}
/* sem preço até o admin definir */
async function loadWishCards(codes){
  if(!db||!S.user||S.wishLoaded)return;
  const uid=S.user.uid,now=Date.now(),items=[...new Map([...codes].map(code=>[id(code),fx(code)])).entries()],keys=items.map(([key])=>key).filter(key=>!wishPending.has(key)&&now-(wishCacheAt.get(key)||0)>=PRICE_CACHE_TTL);
  if(!keys.length)return;
  keys.forEach(key=>wishPending.add(key));const chunks=[];for(let i=0;i<keys.length;i+=30)chunks.push(keys.slice(i,i+30));let failed=false;
  try{
    for(let i=0;i<chunks.length;i+=5){const group=chunks.slice(i,i+5),results=await Promise.all(group.map(async chunk=>({chunk,snap:await F.getDocs(F.query(F.collection(db,'usuarios',uid,'desejos'),F.where(F.documentId(),'in',chunk)))})));
      for(const {chunk,snap} of results){const found=new Set();snap.docs.forEach(doc=>{const code=fx(doc.data()?.code||doc.id);S.wish.add(code);S.wishKnown.add(doc.id);found.add(doc.id)});chunk.forEach(key=>{if(!found.has(key)){const code=items.find(([k])=>k===key)?.[1];if(code)S.wish.delete(code);S.wishKnown.add(key)}wishCacheAt.set(key,Date.now())})}}
  }catch(err){failed=true;keys.forEach(key=>wishCacheAt.delete(key));console.warn('Não foi possível carregar os favoritos dos cartões visíveis.',err)}
  finally{keys.forEach(key=>wishPending.delete(key))}
  if(!failed&&S.user?.uid===uid)redraw();
}
async function loadFullWishlist(){
  if(!db||!S.user||S.wishLoaded)return;
  if(S.wishLoadPromise)return S.wishLoadPromise;
  const uid=S.user.uid;S.wishLoadPromise=(async()=>{try{const snap=await F.getDocs(F.collection(db,'usuarios',uid,'desejos'));if(S.user?.uid!==uid)return;S.wish=new Set(snap.docs.map(d=>fx(d.data()?.code||d.id)));snap.docs.forEach(d=>S.wishKnown.add(d.id));S.wishLoaded=true}catch(err){console.warn('Não foi possível carregar a lista de desejos.',err);toast('Não foi possível carregar a lista de desejos.')}finally{S.wishLoadPromise=null}})();
  return S.wishLoadPromise;
}
async function loadCardPrices(codes,refresh=true){
  if(!db)return;
  if(staticPriceMode()){if(S.admin){const before=Object.keys(S.priceDrafts).length;await loadPriceDrafts();if(refresh&&Object.keys(S.priceDrafts).length!==before)redraw()}return}  const now=Date.now(),keys=[...new Set([...codes].map(code=>id(code)))].filter(key=>!pricePending.has(key)&&now-(priceCacheAt.get(key)||0)>=PRICE_CACHE_TTL);
  if(!keys.length)return;
  keys.forEach(key=>pricePending.add(key));
  const chunks=[];for(let i=0;i<keys.length;i+=30)chunks.push(keys.slice(i,i+30));
  let changed=false,failed=false;
  try{
    for(let i=0;i<chunks.length;i+=5){
      const group=chunks.slice(i,i+5),results=await Promise.all(group.map(async chunk=>({chunk,snap:await F.getDocs(F.query(F.collection(db,'precos'),F.where(F.documentId(),'in',chunk)))})));
      for(const {chunk,snap} of results){
        const found=new Set();snap.docs.forEach(doc=>{S.prices[fx(doc.id)]=doc.data();found.add(doc.id);changed=true});
        chunk.forEach(key=>{if(!found.has(key)){S.prices[key]={p:null};changed=true}priceCacheAt.set(key,Date.now())});
      }
    }
  }catch(err){failed=true;keys.forEach(key=>priceCacheAt.delete(key));console.warn('Não foi possível carregar os preços visíveis.',err)}
  finally{keys.forEach(key=>pricePending.delete(key))}
  if(changed&&refresh&&!failed)redraw();
}
const rank=c=>{let best=999,pos=1e9;CHARACTER_PRIORITY_LIST.forEach((e,i)=>{const m=e.regex.exec(c.n);if(m&&m.index<pos){pos=m.index;best=i}});return best};
const WELCOME_DEFAULTS={hero_kicker:'✦ um cantinho mágico ✦',hero_title:'Bem-vinda ao mundo das cartas!',hero_desc:'Explore o catálogo, encontre suas favoritas e guarde cada descoberta.',hero_alt:'Trixie, a grande e poderosa, com sua capa mágica'};
function updateWelcome(){
  $('#welcomeKicker').textContent=S.txt.hero_kicker??WELCOME_DEFAULTS.hero_kicker;
  $('#welcomeTitle').textContent=S.txt.hero_title??WELCOME_DEFAULTS.hero_title;
  $('#welcomeDescription').textContent=S.txt.hero_desc??WELCOME_DEFAULTS.hero_desc;
  const img=$('#welcomeImage'),src=S.txt.hero_image||'assets/trixie-portrait.png';
  if(img.getAttribute('src')!==src)img.src=src;
  img.alt=S.txt.hero_alt??WELCOME_DEFAULTS.hero_alt;
  const visible=S.txt.hero_visible!==false,editing=S.admin&&S.edit;
  $('#welcomeCard').hidden=!visible&&!editing;
  $('#welcomeEditorBar').hidden=!editing;
  $('#welcomeVisibility').checked=visible;
  $('#welcomeHiddenNote').hidden=visible||!editing;
  const reset=$('#welcomeImageReset');if(reset)reset.hidden=!S.txt.hero_image;
}

/* telas de cartas: Preços, Checklist e Lista de Desejos */
const views=['checklist','desejos','boxcards','boxsearch'];
function setup(v){
  const isBoxSearch=v==='boxsearch';
  const f=S.f[v]={q:'',box:'',r:'',st:'',n:60,by:'rar',dir:(v==='boxcards'||isBoxSearch)?'desc':'asc'}, el=$(`[data-view=${v}]`);
  const sel=(k,first,list)=>`<select class="control" data-k="${k}"><option value="">${first}</option>${list.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join('')}</select>`;
  const body=`<div class="chips order"></div><div class="chips tools"></div><div class="results-bar"></div><div class="card-grid"></div><div class="pagination"><button>Carregar mais</button><span class="page-count"></span></div>`;
  el.innerHTML=isBoxSearch
    ?`<div class="toolbar box-search-toolbar"><input class="control" data-k="q" placeholder="Pesquisar código ou personagem em todas as boxes" aria-label="Pesquisar cartas por código ou personagem"><select class="control" data-k="r" aria-label="Filtrar por raridade">${rarOpts(rarsOf(''),'')}</select><button type="button" class="soft-button box-search-clear" data-act="boxsearch-clear" hidden>Limpar</button></div><div class="box-search-results" hidden>${body}</div>`
    :`<div class="toolbar"><input class="control" data-k="q" placeholder="Código ou personagem">${sel('box','Todas as boxes',visibleBoxes().map(b=>[b,boxDisplayName(b)]))}<select class="control" data-k="r">${rarOpts(rarsOf(''),'')}</select>${v=='checklist'?sel('st','Todas',[['miss','Faltam'],['has','Tenho'],['dup','Repetidas']]):''}</div>${body}`;
  el.oninput=e=>{const k=e.target.dataset.k;if(!k)return;f[k]=e.target.value;f.n=60;
    if(k=='box'){const rs=rarsOf(f.box);if(!rs.includes(f.r))f.r='';el.querySelector('[data-k=r]').innerHTML=rarOpts(rs,f.r)}
    draw(v)};
  if(isBoxSearch)el.querySelector('[data-k=q]').onkeydown=e=>{if(e.key==='Escape'&&(f.q||f.r)){f.q='';f.r='';f.n=60;e.target.value='';el.querySelector('[data-k=r]').value='';draw(v)}};
  el.querySelector('.pagination button').onclick=()=>{f.n+=60;draw(v)};
  el.querySelector('.order').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;
    if(b.dataset.t=='by'){const m=v=='checklist'?['rar','date','qty']:(v=='boxcards'||isBoxSearch)?(S.admin?['rar','price','date','hearts']:['rar','price','date']):['rar','price','date'];f.by=m[(m.indexOf(f.by)+1)%m.length]}
    else f.dir=f.dir=='asc'?'desc':'asc';
    f.n=60;draw(v)};
}
function draw(v){
  const f=S.f[v], el=$(`[data-view=${v}]`), grid=el.querySelector('.card-grid'), isBoxSearch=v==='boxsearch', searchActive=isBoxSearch&&Boolean(f.q.trim()||f.r);
  const existingImages=new Map([...grid.querySelectorAll('.card-item')].map(card=>[card.dataset.code,card.querySelector('.card-image img')]).filter(([,img])=>img));
  grid.querySelectorAll('.card-item').forEach(card=>io.unobserve(card));
  if(isBoxSearch){
    const res=el.querySelector('.box-search-results'), clr=el.querySelector('[data-act="boxsearch-clear"]');
    if(res)res.hidden=!searchActive;
    if(clr)clr.hidden=!searchActive;
    if($('#boxDetail').hidden){$('#boxList').hidden=searchActive;$('#boxes').classList.toggle('box-search-active',searchActive)}
    if(!searchActive){grid.innerHTML='';el.querySelector('.results-bar').textContent='';el.querySelector('.pagination').hidden=true;return}
  }
  el.querySelector('.tools').innerHTML=S.admin&&S.edit&&v!='desejos'?`<label class="soft-button">📷 Várias imagens<input type="file" multiple accept="image/*" data-bulk hidden></label>${v!='checklist'?'<button class="soft-button" data-act="bulkprice">💲 Preço por raridade</button>':''}`:'';
  if(v!='precos'&&v!='boxcards'&&!isBoxSearch&&!S.user){grid.innerHTML=`<p>${db?'Conectando…':'Configure o Firebase em config.js.'}</p>`;el.querySelector('.pagination').hidden=true;el.querySelector('.results-bar').textContent='';return}
  if(v==='desejos'&&el.closest('.page')?.classList.contains('active')&&S.user&&!S.wishLoaded){grid.innerHTML='<p class="muted">Carregando lista de desejos…</p>';el.querySelector('.pagination').hidden=true;void loadFullWishlist().then(()=>{if(el.closest('.page')?.classList.contains('active')&&S.wishLoaded)draw('desejos')});return}
  const terms=norm(f.q).split(' ').filter(Boolean),visibleBoxSet=new Set(visibleBoxes());
  let L=all.filter(c=>{const q=S.own[c.code]||0, text=norm(c.code+' '+c.n+' '+c.r);
    return c.boxes.some(b=>visibleBoxSet.has(b))&&(v!='desejos'||S.wish.has(c.code))&&(!f.box||c.boxes.includes(f.box))&&(!f.r||c.r==f.r)&&terms.every(t=>text.includes(t))
    &&(!f.st||(f.st=='miss'?!q:f.st=='has'?q>0:q>1))});
  if(v=='checklist'&&f.by=='price')f.by='rar';
  const dm=f.dir=='desc'?-1:1, ord=el.querySelector('.order');
  ord.innerHTML=`<button class="subtab active" data-t="by">Ordem: ${{rar:'Raridade',price:'Preço',date:'Data',qty:'Quantidade',hearts:'Corações'}[f.by]}</button><button class="subtab active" data-t="dir">${f.dir=='desc'?'↓ Decrescente':'↑ Crescente'}</button>`;
  const byPrice=(a,b)=>{const pa=price(a),pb=price(b);if(pa==null||pb==null)return pa==pb?rarRank(a.r,f.box)-rarRank(b.r,f.box):pa==null?1:-1;return (pa-pb)*dm||rarRank(a.r,f.box)-rarRank(b.r,f.box)};
  const byDate=(a,b)=>(a.d-b.d)*dm||(a.bi-b.bi)*dm||rarRank(a.r,f.box)-rarRank(b.r,f.box);
  const byQuantity=(a,b)=>((S.own[a.code]||0)-(S.own[b.code]||0))*dm||rarRank(a.r,f.box)-rarRank(b.r,f.box);
  const byHearts=(a,b)=>((S.hearts[id(a.code)]||0)-(S.hearts[id(b.code)]||0))*dm||rarRank(a.r,f.box)-rarRank(b.r,f.box);
  const by=f.by=='price'?byPrice:f.by=='date'?byDate:f.by=='qty'?byQuantity:f.by=='hearts'?byHearts:(a,b)=>(rarRank(a.r,f.box)-rarRank(b.r,f.box))*dm;
  L.sort(by);
  el.querySelector('.results-bar').textContent=`${L.length} ${L.length==1?'carta':'cartas'}`+(v=='checklist'?` · você tem ${L.filter(c=>S.own[c.code]).length}`:isBoxSearch?' em todas as boxes':'')+(f.by==='price'&&f.n<L.length?' · preços ordenados entre as cartas carregadas; use “Carregar mais” para incluir outras':'');
  grid.innerHTML=L.slice(0,f.n).map(c=>{const q=S.own[c.code]||0, code=esc(c.code), printed=esc(printedCode(c.code)), p=price(c), priceKey=id(c.code), pendingPrice=staticPriceMode()&&S.admin&&priceDraftDiffers(priceKey,S.priceDrafts[priceKey]);
    return `<article class="card-item" data-code="${code}" data-owned="${v=='checklist'?(q?'true':'false'):'all'}" data-rarity="${esc(c.r)}" data-rarity-level="${rarityLevel(c.r)}"><div class="card-image" data-act="img">${printed}<span class="card-rarity card-rarity-overlay">${esc(c.r)}</span></div><div class="card-body">
    ${v!='checklist'?`<div class="card-top"><button class="heart ${S.wish.has(c.code)?'active':''}" data-act="heart" aria-pressed="${S.wish.has(c.code)}" aria-label="${S.wish.has(c.code)?'Remover da lista de desejos':'Adicionar à lista de desejos'}">${S.wish.has(c.code)?'♥':'♡'}</button></div>`:''}
    <p class="card-name"${S.admin&&S.edit?' data-act="name" title="Editar nome" style="cursor:pointer"':''}>${esc(c.n)}${S.admin&&S.edit?' ✏️':''}</p><p class="card-code">${printed}</p>
    <div class="card-meta">${c.boxes.length>1?`<button type="button" class="meta-pill meta-more" data-act="boxes" aria-expanded="${S.ob.has(c.code)}">Em ${c.boxes.length} boxes ${S.ob.has(c.code)?'▴':'▾'}</button><ul class="box-list"${S.ob.has(c.code)?'':' hidden'}>${c.boxes.map(x=>`<li>${esc(boxDisplayName(x))}</li>`).join('')}</ul>`:`<span class="meta-pill">${esc(boxDisplayName(c.boxes[0]))}</span>`}</div>
    ${v=='checklist'?`<div class="quantity"><button data-act="minus">−</button><span>${q}</span><button data-act="plus">+</button></div>`
    :`<p class="card-price"${pendingPrice?' style="color:#e8a447" title="Alteração no Firestore ainda não publicada"':''}><button data-act="price">${p==null?'Sem preço':money(p)}</button>${pendingPrice?' <small title="Ainda não publicada no JSON">● pendente</small>':''}${pen('price')}${S.admin&&S.heartCountsVisible?`<br><small>♥ ${S.heartCountsLoaded.has(id(c.code))?(S.hearts[id(c.code)]||0):'…'}</small>`:''}</p>`}</div></article>`}).join('')||(isBoxSearch?'<p class="muted box-search-empty">Nenhuma carta encontrada para esta pesquisa.</p>':'');
  {const shown=Math.min(f.n,L.length),rest=L.length-shown,pg=el.querySelector('.pagination');
    pg.hidden=!L.length;
    const btn=pg.querySelector('button');btn.hidden=rest<=0;btn.textContent=`Carregar mais (faltam ${rest} ${rest==1?'carta':'cartas'})`;
    pg.querySelector('.page-count').textContent=rest>0?`Mostrando ${shown} de ${L.length}`:`Todas as ${L.length} ${L.length==1?'carta carregada':'cartas carregadas'}`}
  grid.querySelectorAll('.card-item').forEach(card=>{
    const image=existingImages.get(card.dataset.code)||S.imageEls[`${v}:${id(card.dataset.code)}`];
    if(image?.complete&&image.naturalWidth)card.querySelector('.card-image').append(image);
    else if(!image)io.observe(card);
  });
  if(v!=='checklist'&&el.closest('.page')?.classList.contains('active')&&(!isBoxSearch||$('#boxDetail').hidden)){
    const visible=L.slice(0,f.n).map(c=>c.code);
    void loadCardPrices(visible);if(S.admin&&S.heartCountsVisible)void loadHeartCounts(visible);if(S.user)void loadWishCards(visible);
  }
}
const redraw=()=>views.forEach(v=>{if(v=='boxcards'&&!S.f.boxcards.box)return;if(v=='boxsearch'&&!(S.f.boxsearch?.q?.trim()||S.f.boxsearch?.r))return;draw(v)});
function setHeartUI(code,on){
  document.querySelectorAll('.card-item').forEach(card=>{if(card.dataset.code!==code)return;
    const button=card.querySelector('[data-act="heart"]');if(!button)return;
    button.classList.toggle('active',on);button.textContent=on?'♥':'♡';button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',on?'Remover da lista de desejos':'Adicionar à lista de desejos');
    if(on){button.classList.remove('pop');void button.offsetWidth;button.classList.add('pop');setTimeout(()=>button.classList.remove('pop'),360)}
  });
  if(!on&&S.f.desejos)draw('desejos');
}
function setHeartCount(code,count){
  document.querySelectorAll('.card-item').forEach(card=>{if(card.dataset.code!==code)return;
    const label=card.querySelector('.card-price small');if(label)label.textContent=`♥ ${count||0}`;
  });
}
async function loadHeartCounts(codes){
  if(!S.admin||!db)return;
  const now=Date.now(),keys=[...new Set([...codes].map(code=>id(code)))].filter(key=>!heartPending.has(key)&&now-(heartCacheAt.get(key)||0)>=PRICE_CACHE_TTL);
  if(!keys.length)return;
  keys.forEach(key=>heartPending.add(key));const chunks=[];for(let i=0;i<keys.length;i+=30)chunks.push(keys.slice(i,i+30));let failed=false;
  try{
    for(let i=0;i<chunks.length;i+=5){const group=chunks.slice(i,i+5),results=await Promise.all(group.map(async chunk=>({chunk,snap:await F.getDocs(F.query(F.collection(db,'coracoes'),F.where(F.documentId(),'in',chunk)))})));
      for(const {chunk,snap} of results){const found=new Set();snap.docs.forEach(doc=>{S.hearts[fx(doc.id)]=Number(doc.data().n)||0;found.add(doc.id)});chunk.forEach(key=>{if(!found.has(key))S.hearts[key]=0;S.heartCountsLoaded.add(key);heartCacheAt.set(key,Date.now())})}}
  }catch(err){failed=true;keys.forEach(key=>heartCacheAt.delete(key));console.warn('Não foi possível carregar os corações dos cartões visíveis.',err)}
  finally{keys.forEach(key=>heartPending.delete(key))}
  if(!failed)redraw();
}
function setCardPrice(code,value){
  document.querySelectorAll('.card-item').forEach(card=>{if(card.dataset.code!==code)return;
    const button=card.querySelector('.card-price button');if(button)button.textContent=value==null?'Sem preço':money(value);
  });
}
function setCardImage(code,src){
  document.querySelectorAll('.card-item').forEach(card=>{if(card.dataset.code!==code)return;
    const view=card.closest('[data-view]')?.dataset.view||'boxcards',key=`${view}:${id(code)}`,im=new Image();S.imageEls[key]=im;
    im.onload=()=>{if(S.imageEls[key]!==im)return;im.classList.toggle('land',im.naturalWidth>im.naturalHeight);const current=[...document.querySelectorAll(`[data-view="${view}"] .card-item,.card-item[data-view="${view}"]`)].find(item=>item.dataset.code===code),old=current?.querySelector('.card-image img');if(current)old?old.replaceWith(im):current.querySelector('.card-image').append(im)};
    im.src=src;
  });
}
function setOwnedUI(code,count){
  document.querySelectorAll('.card-item').forEach(card=>{if(card.dataset.code!==code)return;const value=card.querySelector('.quantity span');if(value)value.textContent=count;if(card.closest('[data-view="checklist"]'))card.dataset.owned=Number(count)>0?'true':'false'});
  const f=S.f.checklist,el=$('[data-view="checklist"]');if(!f||!el)return;
  const terms=norm(f.q).split(' ').filter(Boolean),matches=all.filter(c=>{const q=S.own[c.code]||0,text=norm(c.code+' '+c.n+' '+c.r);return(!f.box||c.boxes.includes(f.box))&&(!f.r||c.r==f.r)&&terms.every(t=>text.includes(t))&&(!f.st||(f.st=='miss'?!q:f.st=='has'?q>0:q>1))});
  el.querySelector('.results-bar').textContent=`${matches.length} cartas · você tem ${matches.filter(c=>S.own[c.code]).length}`;
}

/* imagens: mesmo esquema do site pessoal (reduz, salva no Firestore, carrega só na tela) */
const io=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;io.unobserve(e.target);
  const code=e.target.dataset.code,k=id(code),view=e.target.closest('[data-view]')?.dataset.view||'boxcards',imageKey=`${view}:${k}`;
  const attach=im=>{if(S.imageEls[imageKey]!==im)return;im.classList.toggle('land',im.naturalWidth>im.naturalHeight);const current=[...document.querySelectorAll(`[data-view="${view}"] .card-item,.card-item[data-view="${view}"]`)].find(card=>card.dataset.code===code);if(current&&!current.querySelector('.card-image img'))current.querySelector('.card-image').append(im)};
  if(S.imageEls[imageKey]){const im=S.imageEls[imageKey];if(im.complete&&im.naturalWidth)attach(im);return}
  const im=new Image();S.imageEls[imageKey]=im;
  const remoteImage=waifuCardImage(code);im.onload=()=>attach(im);im.onerror=()=>{if(S.imageEls[imageKey]!==im)return;if(remoteImage&&im.src===remoteImage){im.src=`img/${k}.png`;return}delete S.imageEls[imageKey]};
  try{const fk=fotoKey(k);if(S.fotos[fk]&&!S.cache[k])S.cache[k]=(await F.getDoc(F.doc(db,'imagens',fk))).data()?.img}catch{}
  im.src=S.cache[k]||remoteImage||`img/${k}.png`}),{rootMargin:'100px'});
async function shrink(file){const im=await createImageBitmap(file),c=document.createElement('canvas');c.width=Math.min(420,im.width);c.height=Math.round(im.height*c.width/im.width);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}
async function upload(files,forced){
  const key=s=>s.toUpperCase().replace(/[^A-Z0-9◇?※]/g,''), map=new Map([...all.map(c=>[key(c.code),c.code]),...boxes.map(b=>[key(boxKey(b)),boxKey(b)])]);let ok=0;const bad=[];
  for(const f of files){const code=forced||map.get(key(f.name.replace(/\.[^.]+$/,'')));
    try{if(!code)throw 0;const k=id(code),img=await shrink(f),t=Date.now(),b=F.writeBatch(db);
      b.set(F.doc(db,'imagens',k),{img});b.set(F.doc(db,'meta','fotos'),{[k]:t},{merge:true});await b.commit();S.cache[k]=img;S.fotos[k]=t;if(cards.has(code))setCardImage(code,img);toast(`Enviando ${++ok}/${files.length}`)}
    catch(e){bad.push(f.name)}}
  redraw();drawBoxes();toast(`${ok} salvas`+(bad.length?` · falharam: ${bad.slice(0,3).join(', ')}`:''));
}
document.addEventListener('change',e=>{if(e.target.matches('[data-bulk]'))upload([...e.target.files]);
  if(e.target.matches('[data-import]')){const f=e.target.files[0];e.target.value='';importar(f)}
  if(e.target.matches('[data-welcome-image]')){const f=e.target.files[0];e.target.value='';saveWelcomeImage(f)}
  if(e.target.id=='welcomeVisibility')setWelcomeVisibility(e.target.checked)});

/* preço de todas as cartas de uma raridade (modo edição, só admin) */
async function bulkPrice(v){
  if(!S.admin||!db)return;
  if(staticPriceMode())await loadPriceDrafts();
  const bx=S.f[v]?.box||'', inBox=c=>!bx||c.boxes.includes(bx);
  let d=$('#bulkPrice');if(!d){d=document.createElement('dialog');d.id='bulkPrice';document.body.append(d)}
  d.innerHTML=`<div class="account-card"><h3>Preço por raridade</h3><select class="control" id="bpR"><option value="">Escolha a raridade</option>${rarsOf(bx).map(r=>`<option value="${esc(r)}">${esc(r)} (${all.filter(c=>c.r==r&&inBox(c)).length})</option>`).join('')}</select>
    <input class="control" id="bpP" inputmode="decimal" placeholder="Preço em R$ (vazio remove o preço)" style="margin-top:8px">
    <p class="muted">${bx?`Vale só para as cartas dessa raridade na box <b>${esc(bx)}</b>. Se a carta também estiver em outra box, o preço dela muda lá também (o preço é por carta).`:'Vale para todas as cartas dessa raridade, em todas as boxes.'}</p>
    <button class="primary-button" id="bpOk">Aplicar</button> <button class="soft-button" id="bpNo">Cancelar</button></div>`;
  $('#bpNo').onclick=()=>d.close();
  $('#bpOk').onclick=async()=>{
    const r=$('#bpR').value,x=$('#bpP').value.trim(),v=x?parseFloat(x.replace(',','.')):null;
    if(!r)return toast('Escolha a raridade');
    if(x&&!(v>=0))return toast('Preço inválido');
    const L=all.filter(c=>c.r==r&&inBox(c)),vp=v;
    if(!confirm(`${vp==null?'Remover o preço de':`Definir ${money(vp)} para`} ${L.length} cartas ${r}${bx?` da box ${bx}`:''}?`))return;
    $('#bpOk').disabled=true;
    try{
      if(staticPriceMode()){const changes={};L.forEach(c=>{const k=id(c.code),base=PRICE_FILE.prices[k];changes[k]=v==null?(base===undefined?null:{remove:true}):(Number(v)===Number(base)?null:{p:v})});await savePriceDraftChanges(changes)}
      else{for(let i=0;i<L.length;i+=400){const w=F.writeBatch(db);
        L.slice(i,i+400).forEach(c=>{const ref=F.doc(db,'precos',id(c.code));v==null?w.delete(ref):w.set(ref,{p:v})});await w.commit()}
        L.forEach(c=>{const k=id(c.code);v==null?delete S.prices[k]:S.prices[k]={p:v};priceCacheAt.set(k,Date.now());setCardPrice(c.code,v)})}
      d.close();toast(`${L.length} cartas ${r} atualizadas.`);
    }catch(err){console.error(err);$('#bpOk').disabled=false;toast('Não foi possível salvar.')}
  };
  d.showModal();
}

/* checklist em JSON (mesmo formato do site pessoal: owned + acquiredAt) */
function exportar(){
  const owned=Object.fromEntries(Object.entries(S.own).filter(([,q])=>q>0));
  const blob=new Blob([JSON.stringify({app:'MLP-Kayou-Checklist',version:2,exportedAt:new Date().toISOString(),owned,acquiredAt:{}},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`mlp-kayou-checklist-${new Date().toISOString().slice(0,10)}.json`;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  toast(`${Object.keys(owned).length} cartas exportadas.`);
}
async function importar(file){
  if(!file)return;
  if(!S.user||S.user.anon)return toast('Entre na sua conta para importar.');
  try{
    const d=JSON.parse(await file.text());
    if(!d||!d.owned||typeof d.owned!='object'||Array.isArray(d.owned))return toast('Arquivo de backup inválido.');
    const key=s=>String(s).toUpperCase().replace(/[^A-Z0-9◇?※]/g,''),map=new Map(all.map(c=>[key(c.code),c.code])),q={};let skip=0;
    for(const[c,n]of Object.entries(d.owned)){const v=parseInt(n,10);if(!(v>0))continue;const code=map.get(key(c));code?q[code]=v:skip++}
    const n=Object.keys(q).length,cur=Object.keys(S.own).length;
    if(!n)return toast('Nenhuma carta reconhecida no arquivo.');
    if(!confirm(`Importar ${n} cartas${skip?` (${skip} não reconhecidas serão ignoradas)`:''}?\nIsso substitui a sua coleção atual (${cur} cartas).`))return;
    await F.setDoc(F.doc(db,'colecoes',S.user.uid),{q,...(S.birthDate?{nascimento:S.birthDate,nascimentoAlteracoes:S.birthDateChanges}:{})});
    S.own=q;draw('checklist');refreshAccountBoxProgress();toast(`${n} cartas importadas.`);
  }catch(err){console.error(err);toast('Erro ao ler o arquivo JSON.')}
}

document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act;
  if(act=='edit'){setEdit(!S.edit);return}
  if(act=='welcome-edit'){return editWelcome()}
  if(act=='welcome-image-reset'){return resetWelcomeImage()}
  if(act=='boxlogo'){if(!S.admin)return;const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>upload([i.files[0]],b.dataset.key);i.click();return}
  if(act=='boxname'){return boxAct(b,act)}
  if(act=='pulltoggle'){const panel=document.getElementById(b.dataset.panel);if(!panel)return;const open=panel.hidden;panel.hidden=!open;b.setAttribute('aria-expanded',String(open));b.querySelector('[data-pull-label]').textContent=`${open?'Ocultar':'Ver'} ${b.dataset.label}`;b.querySelector('[data-pull-icon]').textContent=open?'−':'＋';return}
  if(act=='del'){return apagarPergunta(b)}
  if(act=='bulkprice'){return bulkPrice(b.closest('[data-view]')?.dataset.view)}
  if(act=='boxsearch-clear'){const f=S.f.boxsearch,el=$('[data-view=boxsearch]');if(!f||!el)return;f.q='';f.r='';f.n=60;el.querySelector('[data-k=q]').value='';el.querySelector('[data-k=r]').value='';draw('boxsearch');el.querySelector('[data-k=q]').focus();return}
  if(act=='export'){return exportar()}
  if(['txtedit','blocoadd','blocoedit','blocodel','blocomove'].includes(act))return textAct(b,act);
  if(act=='boxedit')return editBox(S.f.boxcards.box);
  if(['boxtoggle','boxfield','boxnota','boxdate','pullmode','pullset','pulldel','pulladd','pullsetadd','pullsetedit','pullsetdel','lblboxes'].includes(act))return boxAct(b,act);
  if(['grupoedit','rodapeedit','tabsedit'].includes(act))return miscAct(b,act);
  const code=b.closest('.card-item').dataset.code, k=id(code);
  try{
    if(act=='boxes'){const l=b.nextElementSibling,open=l.hidden,n=cards.get(code).boxes.length;l.hidden=!open;open?S.ob.add(code):S.ob.delete(code);
      b.setAttribute('aria-expanded',open);b.textContent=`Em ${n} boxes ${open?'▴':'▾'}`;return}
    if(act=='img'){if(S.admin&&S.edit){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>upload([i.files[0]],code);i.click()}
      else{const im=b.querySelector('img');if(im){$('#zoom img').src=im.src;$('#zoom').showModal()}}return}
    if(act=='price'){if(!S.admin||!S.edit)return;if(staticPriceMode())await loadPriceDrafts();const c=cards.get(code),cur=price(c),values=await fieldsDlg('Editar preço',[{label:`Preço da carta ${code} (R$)`,cur:cur==null?'':String(cur).replace('.',','),def:'Ex.: 12,50'}],'Deixe vazio para remover o preço.');if(!values)return;
      const x=values[0].trim();if(staticPriceMode()){const base=PRICE_FILE.prices[k];if(!x){await savePriceDraftChanges({[k]:base===undefined?null:{remove:true}});return}const v=parseFloat(x.replace(',','.'));if(!(v>=0))return toast('Preço inválido');await savePriceDraftChanges({[k]:Number(v)===Number(base)?null:{p:v}});return}
      if(!x){delete S.prices[k];await F.deleteDoc(F.doc(db,'precos',k));priceCacheAt.set(k,Date.now());setCardPrice(code,null);return}
      const v=parseFloat(x.replace(',','.'));if(!(v>=0))return toast('Preço inválido');
      S.prices[k]={p:v};await F.setDoc(F.doc(db,'precos',k),S.prices[k]);priceCacheAt.set(k,Date.now());setCardPrice(code,v);return}
    if(act=='name'){if(!S.admin||!S.edit)return;const c=cards.get(code),t=prompt('Nome da carta — deixe vazio para voltar ao original',c.n);if(t===null)return;
      const x=t.trim(),ref=F.doc(db,'meta','nomes');
      if(!x||x==c.o){await F.setDoc(ref,{[nk(code)]:F.deleteField()},{merge:true});delete S.names[nk(code)];c.n=c.o}
      else{await F.setDoc(ref,{[nk(code)]:x},{merge:true});S.names[nk(code)]=x;c.n=x}
      redraw();return}
    if(!S.user)return toast('Ainda conectando…');
    if(act=='heart'){b.disabled=true;const ref=F.doc(db,'usuarios',S.user.uid,'desejos',k);if(!S.wishLoaded&&!S.wishKnown.has(k)){const current=await F.getDoc(ref);current.exists()?S.wish.add(code):S.wish.delete(code);S.wishKnown.add(k);wishCacheAt.set(k,Date.now())}const on=!S.wish.has(code),w=F.writeBatch(db);
      on?w.set(ref,{code}):w.delete(ref);w.set(F.doc(db,'coracoes',k),{n:F.increment(on?1:-1)},{merge:true});await w.commit();
      on?S.wish.add(code):S.wish.delete(code);S.wishKnown.add(k);wishCacheAt.set(k,Date.now());
      if(S.admin&&S.heartCountsLoaded.has(k)){S.hearts[k]=Math.max(0,(S.hearts[k]||0)+(on?1:-1));setHeartCount(code,S.hearts[k])}
      setHeartUI(code,on);b.disabled=false;if(S.f.boxcards.by==='hearts'&&!$('#boxDetail').hidden)draw('boxcards');if(S.f.boxsearch?.by==='hearts'&&$('#boxDetail').hidden&&(S.f.boxsearch.q.trim()||S.f.boxsearch.r))draw('boxsearch');return}
    const before=S.own[code]||0,q=Math.max(0,before+(act=='plus'?1:-1));q?S.own[code]=q:delete S.own[code];
    const statusFits=n=>{const filter=S.f.checklist.st;return !filter||(filter=='miss'?!n:filter=='has'?n>0:n>1)};
    if(S.f.checklist.by=='qty'||S.f.checklist.st&&statusFits(before)!==statusFits(q))draw('checklist');else setOwnedUI(code,q);
    await F.setDoc(F.doc(db,'colecoes',S.user.uid),{q:S.own,...(S.birthDate?{nascimento:S.birthDate,nascimentoAlteracoes:S.birthDateChanges}:{})});refreshAccountBoxProgress();
  }catch(err){console.error(err);b.disabled=false;toast('Não foi possível salvar.')}
});

/* aba Boxes: logo, pull rate, pacotes e cartas de cada box (dados em boxes.js) */
const slug=b=>b.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/,''), boxKey=b=>{const m=/^Moon Edition Box (\d+)$/.exec(b);return m?'box-brilliant-bright-moon-box-'+m[1]:'box-'+slug(b)};
const boxDisplayName=b=>S.boxes[boxKey(b)]?.nome||b;
function boxInfoData(b){
  const defaults=(window.BOX_INFO||{})[b]||{},rawSaved=S.boxes[boxKey(b)]||{},publishedRate=(!S.admin&&staticPullMode()?PULL_FILE.rates?.[boxKey(b)]||{}:{}),saved=Object.keys(publishedRate).length?{...rawSaved,...publishedRate}:rawSaved,normalizePull=p=>Object.fromEntries(Object.entries(p||{}).map(([r,v])=>[String(r).replace(/^(.+)※$/,'※$1'),v])),defPull=normalizePull(defaults.pull),savedPull=normalizePull(saved.pull),pull={...defPull,...savedPull},hidden=new Set((saved.pullHidden||[]).map(r=>String(r).replace(/^(.+)※$/,'※$1')));
  Object.entries(savedPull).forEach(([r,v])=>{if(v===null)delete pull[r]});hidden.forEach(r=>delete pull[r]);
  return {...defaults,...saved,...(defaults.pull||saved.pull?{pull}:{}),pullSets:Object.hasOwn(saved,'pullSets')?saved.pullSets:defaults.pullSets};
}
function visibleBoxes(){return boxes.filter(b=>!boxInfoData(b).hidden)}
const GRUPOS={'Main':'Moon Edition','Rainbow':'Rainbow','Fun Moments':'Fun Moments','Especial':'Especiais','Decks & Boxes':'Decks e Boxes','Promo':'Promos'};
const boxCount={};all.forEach(c=>c.boxes.forEach(b=>boxCount[b]=(boxCount[b]||0)+1));
const logoIO=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;logoIO.unobserve(e.target);
  const k=e.target.dataset.logo;
  try{if(S.fotos[k]&&!S.cache[k]&&db)S.cache[k]=(await F.getDoc(F.doc(db,'imagens',k))).data()?.img}catch{}
  const im=new Image();im.alt='';im.onload=()=>e.target.append(im);im.src=S.cache[k]||`img/${k}.png`}),{rootMargin:'100px'});
function drawBoxes(){
  const el=$('#boxList');if(!el)return;const edit=S.admin&&S.edit,shown=boxes.filter(b=>!boxInfoData(b).hidden||edit);
  const tools=S.admin?`<div class="chips tools"><label class="soft-button">📷 Várias logos<input type="file" multiple accept="image/*" data-bulk hidden></label></div>`:'';
  el.innerHTML=tools+[...new Set(shown.map(b=>meta[b].group))].map(g=>`<h3 class="box-group">${esc(S.txt['grupo_'+slug(g)]??(GRUPOS[g]||g))}${pen('grupoedit',`data-g="${esc(g)}"`)}</h3><div class="box-grid">`
    +shown.filter(b=>meta[b].group==g).map(b=>{const hidden=!!boxInfoData(b).hidden;return `<div class="box-tile" data-box="${esc(b)}" style="${hidden?'opacity:.62':''}"><div class="box-logo" data-logo="${esc(boxKey(b))}"><span>${esc(boxDisplayName(b))}</span></div><div class="box-name">${esc(boxDisplayName(b))}</div><div class="box-sub">${hidden?'Oculta · ':''}${esc(meta[b].date)} · ${boxCount[b]||0} cartas</div>${edit?`<button class="soft-button" data-act="boxtoggle" data-box="${esc(b)}">${hidden?'👁️ Mostrar box':'🙈 Esconder box'}</button> <button class="soft-button" data-act="boxname" data-box="${esc(b)}">✏️ Nome</button> <button class="soft-button" data-act="boxlogo" data-key="${esc(boxKey(b))}">📷 Trocar logo</button>`:''}</div>`}).join('')+'</div>').join('');
  document.querySelectorAll('[data-k="box"]').forEach(sel=>{const current=shown.some(b=>b===sel.value&&!boxInfoData(b).hidden)?sel.value:'';if(sel.value&&!current){const v=sel.closest('[data-view]')?.dataset.view;if(v&&S.f[v])S.f[v].box=''}const first=sel.options[0]?.textContent||'Todas as boxes';sel.innerHTML=`<option value="">${esc(first)}</option>${visibleBoxes().map(b=>`<option value="${esc(b)}">${esc(boxDisplayName(b))}</option>`).join('')}`;sel.value=current});
  el.querySelectorAll('[data-logo]').forEach(x=>logoIO.observe(x));
}
const LBL={pac:'pacotes por box',car:'cartas por pacote',dif:'cartas diferentes',pull:'Pull rate',rar:'Raridade',col:'Pull rate',cnt:'Cartas na box'};
const lbl=k=>esc(S.txt['lbl_'+k]??LBL[k]);
function boxInfo(b){
  const I=boxInfoData(b), M=meta[b], got=I.pull||{}, sets=Array.isArray(I.pullSets)?I.pullSets:[], pullMode=I.pullMode||(sets.length?'divisao':'raridade'), cnt={}, ed=S.admin&&S.edit;
  all.forEach(c=>{if(c.boxes.includes(b))cnt[c.r]=(cnt[c.r]||0)+1});
  const rs=[...new Set([...Object.keys(cnt),...Object.keys(got)])].sort((x,y)=>{const a=pullOdds(got[x]),c=pullOdds(got[y]);return a!=null&&c!=null&&a!==c?c-a:a!=null&&c==null?-1:a==null&&c!=null?1:rarRank(x,box)-rarRank(y,box)||x.localeCompare(y)});
  const val=v=>v==null||v===''?'—':esc(v);
  const showRarity=pullMode!=='divisao',showPackages=pullMode!=='raridade';
  const rarityContent=Object.keys(got).length?`<div class="table-wrap"><table class="pull-table"><thead><tr><th>${lbl('rar')}</th><th>${lbl('col')}</th><th>${lbl('cnt')}</th></tr></thead><tbody>${rs.map(r=>`<tr><td>${esc(r)}</td><td>${val(got[r])}${ed?pen('pullset',`data-r="${esc(r)}"`)+(got[r]!=null?pen('pulldel',`data-r="${esc(r)}"`).replace('✏️','🗑'):''):''}</td><td>${cnt[r]||'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Pull rate por raridade ainda não cadastrado para esta box.</p>';
  const packageContent=sets.length?`<div class="table-wrap"><table class="pull-table"><thead><tr><th>Proporção dos pacotes</th><th>Composição</th>${ed?'<th>Ações</th>':''}</tr></thead><tbody>${sets.map((x,i)=>`<tr><td>${esc(x.pacotes)} de ${esc(x.total)}</td><td>${esc(x.composicao)}</td>${ed?`<td><button class="soft-button" data-act="pullsetedit" data-i="${i}" style="width:auto;padding:5px 8px">✏️</button> <button class="soft-button" data-act="pullsetdel" data-i="${i}" style="width:auto;padding:5px 8px">🗑️</button></td>`:''}</tr>`).join('')}</tbody></table></div>`:'<p class="muted">Composição dos pacotes ainda não cadastrada para esta box.</p>';
  const rarityTable=`<section class="pull-section"><button type="button" class="soft-button pull-toggle" data-act="pulltoggle" data-panel="pull-rarity-panel" data-label="pull rate por raridade" aria-expanded="false" aria-controls="pull-rarity-panel" style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:10px 12px;margin:8px 0;text-align:left"><span data-pull-label>Ver pull rate por raridade</span><span data-pull-icon aria-hidden="true">＋</span></button><div id="pull-rarity-panel" hidden>${rarityContent}${ed?'<button class="soft-button" data-act="pulladd" style="width:auto;padding:8px 12px;margin-top:10px">➕ Adicionar raridade ao pull rate</button>':''}</div></section>`;
  const packageTable=`<section class="pull-section"><button type="button" class="soft-button pull-toggle" data-act="pulltoggle" data-panel="pull-package-panel" data-label="composição dos pacotes" aria-expanded="false" aria-controls="pull-package-panel" style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:10px 12px;margin:8px 0;text-align:left"><span data-pull-label>Ver composição dos pacotes</span><span data-pull-icon aria-hidden="true">＋</span></button><div id="pull-package-panel" hidden>${packageContent}${ed?'<button class="soft-button" data-act="pullsetadd" style="width:auto;padding:8px 12px;margin:10px 0 0">➕ Adicionar composição de pacote</button>':''}</div></section>`;
  $('#boxInfo').innerHTML=`<div><div class="box-head"><div class="box-logo big" data-logo="${esc(boxKey(b))}"><span>${esc(boxDisplayName(b))}</span></div><div><h3>${esc(boxDisplayName(b))}${pen('boxname',`data-box="${esc(b)}"`)}</h3><p class="muted">${esc(M.date)}${pen('boxdate')} · ${esc(S.txt['grupo_'+slug(M.group)]??(GRUPOS[M.group]||M.group))}</p>
    <div class="box-stats"><div><b>${val(I.pacotes)}${pen('boxfield','data-f="pacotes"')}</b><span>${lbl('pac')}</span></div><div><b>${val(I.cartas)}${pen('boxfield','data-f="cartas"')}</b><span>${lbl('car')}</span></div><div><b>${boxCount[b]||0}</b><span>${lbl('dif')}</span></div></div>
    ${I.nota||ed?`<p class="muted"${textFormatStyle(I.notaStyle)?` style="${textFormatStyle(I.notaStyle)}"`:''}>${I.nota?esc(I.nota):'(sem observações)'}${pen('boxnota')}</p>`:''}${ed?'<button class="soft-button" data-act="boxedit" style="width:auto;padding:8px 12px;margin:8px 0">✏️ Editar tudo desta box de uma vez</button>':''}</div></div>
    <h3>${lbl('pull')}${pen('lblboxes')}</h3>${ed?`<button class="soft-button" data-act="pullmode" data-box="${esc(b)}" style="width:auto;padding:7px 10px;margin:0 0 10px">⚙️ Exibição: ${pullMode==='divisao'?'Por pacote':pullMode==='ambos'?'Ambas as tabelas':'Por raridade'} · Mudar</button>`:''}${showRarity?rarityTable:''}${showPackages?packageTable:''}
    </div>`;
  $('#boxInfo').querySelectorAll('[data-logo]').forEach(x=>logoIO.observe(x));
}
function openBox(b,push=true){
  const f=S.f.boxcards,el=$('[data-view=boxcards]');f.box=b;f.r='';f.q='';f.by='rar';f.dir='desc';f.n=60;
  if(push)history.pushState({lixie:true,page:'boxes',box:b},'',`#box/${encodeURIComponent(b)}`);
  el.querySelector('[data-k=q]').value='';
  el.querySelector('[data-k=r]').innerHTML=rarOpts(rarsOf(b),'');
  const bs=el.querySelector('[data-k=box]');bs.value=b;bs.hidden=true;
  $('#boxList').hidden=true;$('#boxDetail').hidden=false;$('#boxes').classList.remove('box-search-active');$('#boxes').classList.add('box-detail-open');boxInfo(b);draw('boxcards');scrollTo(0,0);
}
$('#boxList').onclick=e=>{if(e.target.closest('[data-act],[data-bulk],label'))return;const t=e.target.closest('[data-box]');if(t)openBox(t.dataset.box)};
$('#boxBack').onclick=()=>{if(history.state?.lixie&&history.state.box)history.back();else go('boxes')};

/* conta */
function accountBoxProgressMarkup(){
  return visibleBoxes().map(b=>{
    const total=boxCount[b]||0,owned=all.reduce((sum,c)=>sum+(c.boxes.includes(b)&&Number(S.own[fx(c.code)]||S.own[c.code]||0)>0?1:0),0),percent=total?Math.round(owned/total*100):0;
    return `<article class="account-box-progress"><div class="account-box-progress-head"><b>${esc(boxDisplayName(b))}</b><span>${percent}%</span></div><div class="account-box-progress-track" role="progressbar" aria-label="Progresso em ${esc(boxDisplayName(b))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div><p>${owned} de ${total} cartas</p></article>`;
  }).join('');
}
function refreshAccountBoxProgress(){const el=$('#accountBoxProgress');if(el)el.innerHTML=accountBoxProgressMarkup()}
function account(first=false){
  const el=$('#account');const logged=S.user&&!S.user.anon;$('#accountTab').textContent=logged?S.user.nome:'Entrar';$('#divisoesTab').hidden=!hasMarketAccess();$('#lojaTab').hidden=!hasMarketAccess();
  if(!db){el.innerHTML='<p role="status" aria-live="polite">Carregando, aguarde…</p>';return}
  if(logged){const authProviders=auth?.currentUser?.providerData?.map(p=>p.providerId)||[],canRemovePassword=S.admin&&authProviders.includes('google.com')&&authProviders.includes('password');el.innerHTML=`<div class="account-layout${S.admin?' has-moderator':''}"><section class="account-card account-personal"><h3>${esc(S.user.nome)}</h3>${S.birthDateChanges>=1?`<section class="account-box-progress-section"><label for="birthDateInput">Data de nascimento</label><div class="chips"><input class="control" id="birthDateInput" type="date" value="${esc(S.birthDate)}" disabled><span class="muted">A data já foi alterada.</span></div></section>`:`<form class="account-box-progress-section" id="birthDateForm"><label for="birthDateInput">Data de nascimento</label><div class="chips"><input class="control" id="birthDateInput" name="birthDate" type="date" value="${esc(S.birthDate)}" max="${localToday()}" required><button class="soft-button" type="submit">Salvar</button></div></form>`}${S.admin?`<section class="account-box-progress-section"><h4>Contagem de corações</h4><p class="muted">A busca começa quando você ativar a contagem. Ela vale para as cartas visíveis nas boxes.</p><button type="button" class="soft-button" data-heartcounts-toggle aria-pressed="${S.heartCountsVisible}">${S.heartCountsVisible?'Ocultar':'Mostrar'} contagem de corações</button></section><section class="account-box-progress-section"><h4>Preços das cartas</h4><p class="muted" id="priceExportStatus">${staticPriceMode()?`${Object.keys(S.priceDrafts).length} alteração(ões) pendente(s) de publicação.`:'Faça a primeira exportação para gerar o arquivo prices.json.'}</p><div class="chips"><button type="button" class="soft-button" id="priceJsonExport">⬇️ Exportar preços JSON</button>${staticPriceMode()?'<button type="button" class="soft-button" id="priceJsonClean">Limpar já publicadas</button>':''}</div><small class="muted">Depois, substitua prices.json no GitHub pelo arquivo exportado.</small></section><section class="account-box-progress-section"><h4>Conteúdo das boxes e pull rates</h4><p class="muted">${staticContentMode()?'Exporte depois de editar textos, dados das boxes, nomes ou pull rates.':'Faça a primeira exportação para gerar content.json e pullrates.json.'}</p><button type="button" class="soft-button" id="contentJsonExport">⬇️ Exportar conteúdo e pull rates JSON</button><small class="muted">Publique content.json e pullrates.json no GitHub. O pull rate fica em arquivo separado. Depois da publicação, os visitantes deixam de ler esses documentos do Firestore.</small></section><section class="account-box-progress-section"><h4>Loja</h4><p class="muted">${staticShopMode()?`${shopPendingSummary.length} alteração(ões) pendente(s) de publicação.`:'Faça a primeira exportação para gerar shop.json com os vendedores, anúncios e cartas procuradas.'}</p><div class="chips"><button type="button" class="soft-button" id="shopJsonExport">⬇️ Exportar loja JSON</button>${staticShopMode()?'<button type="button" class="soft-button" id="shopJsonClean">Limpar já publicadas</button>':''}</div><small class="muted">Publique shop.json no GitHub. Depois da publicação, visitantes usam o arquivo estático e deixam de ler perfis, anúncios e listas de troca no Firestore.</small></section></section>`:'' }<h4>Meu checklist</h4><div class="chips"><button class="soft-button" data-act="export">⬇️ Exportar checklist (.json)</button> <label class="soft-button">⬆️ Importar checklist<input type="file" accept=".json,application/json" data-import hidden></label></div><div class="chips">${authProviders.includes('google.com')?'<span class="tag">Google conectado</span>':'<button type="button" class="soft-button" data-google-link>Conectar com Google</button>'}</div>${canRemovePassword?'<div class="account-password-removal"><p class="muted">Remova o login por senha desta conta para entrar somente com o Google.</p><button type="button" class="soft-button" data-auth-action="remove-password">Remover login por senha</button></div>':''}<section class="account-box-progress-section"><button type="button" class="soft-button account-box-progress-toggle" aria-expanded="false" aria-controls="accountBoxProgress"><span>Progresso das boxes</span><span class="account-box-progress-chevron" aria-hidden="true">⌄</span></button><div id="accountBoxProgress" class="account-box-progress-grid" hidden>${accountBoxProgressMarkup()}</div></section><button class="soft-button" id="out">Sair</button></section>${S.admin?'<aside class="account-card account-moderator"><h3>Moderação</h3><div id="users"></div></aside>':''}</div>`;$('#out').onclick=()=>A.signOut(auth);const birthForm=el.querySelector('#birthDateForm');if(birthForm)birthForm.onsubmit=async event=>{event.preventDefault();const value=el.querySelector('#birthDateInput').value;if(!validBirthDate(value))return toast('Confira a data informada.');const button=birthForm.querySelector('button[type=submit]');button.disabled=true;let blocked=false,latestDate=S.birthDate,latestCount=S.birthDateChanges;try{await F.runTransaction(db,async tx=>{const ref=F.doc(db,'colecoes',S.user.uid),snap=await tx.get(ref),data=snap.data()||{},currentDate=data.nascimento||'',count=Math.max(0,Number(data.nascimentoAlteracoes)||0),changed=!!currentDate&&currentDate!==value;latestDate=currentDate;latestCount=count;if(changed&&count>=1){blocked=true;return}latestCount=count+(changed?1:0);tx.set(ref,{nascimento:value,nascimentoAlteracoes:latestCount},{merge:true})});if(blocked){S.birthDate=latestDate;S.birthDateChanges=latestCount;account();return toast('A data de nascimento já foi alterada uma vez.')}S.birthDate=value;S.birthDateChanges=latestCount;account();if(sharedDivisionId&&hasMarketAccess())showPage('divisoes',false)}catch(error){console.error(error);button.disabled=false;toast('Não foi possível salvar a data. Confira as regras do Firebase.')}};const heartToggle=el.querySelector('[data-heartcounts-toggle]');if(heartToggle)heartToggle.onclick=()=>{S.heartCountsVisible=!S.heartCountsVisible;account();redraw()};const priceExport=el.querySelector('#priceJsonExport');if(priceExport)priceExport.onclick=exportPriceJson;const priceClean=el.querySelector('#priceJsonClean');if(priceClean)priceClean.onclick=clearPublishedPriceDrafts;const contentExport=el.querySelector('#contentJsonExport');if(contentExport)contentExport.onclick=exportContentFiles;const shopExport=el.querySelector('#shopJsonExport');if(shopExport)shopExport.onclick=exportShopJson;const shopClean=el.querySelector('#shopJsonClean');if(shopClean)shopClean.onclick=clearPublishedShopChanges;if(S.admin&&staticPriceMode()&&priceDraftUid!==S.user?.uid)loadPriceDrafts().then(ok=>{if(ok)account()});if(S.admin&&staticShopMode()&&!shopPendingSummaryAt)loadShopPendingSummary().then(()=>account());const toggle=el.querySelector('.account-box-progress-toggle'),progress=$('#accountBoxProgress');toggle.onclick=()=>{progress.hidden=!progress.hidden;toggle.setAttribute('aria-expanded',String(!progress.hidden));toggle.querySelector('.account-box-progress-chevron').textContent=progress.hidden?'⌄':'⌃'};const googleLink=el.querySelector('[data-google-link]');if(googleLink)googleLink.onclick=()=>authenticateWithGoogle(true);const removePassword=el.querySelector('[data-auth-action="remove-password"]');if(removePassword)removePassword.onclick=async()=>{if(!S.admin||!auth.currentUser)return;if(!confirm('Remover o login por usuário e senha desta conta? Depois, você poderá entrar somente com o Google.'))return;removePassword.disabled=true;try{const current=auth.currentUser;await A.unlink(current,'password');await current.reload();toast('Login por senha removido; o Google continua conectado.');account()}catch(err){console.error(err);removePassword.disabled=false;toast('Não foi possível remover o login por senha.')} };if(S.admin&&$('#conta').classList.contains('active'))users();return}
  el.innerHTML=`<form class="account-card account-login-form"><p>${sharedDivisionId?'Para ver e reservar esta divisão, entre ou crie uma conta.':'A conta é opcional.'}</p><div class="account-login-fields"><input class="control" name="u" placeholder="Usuário" autocomplete="username" required><input class="control" name="p" type="password" placeholder="Senha (mín. 6)" minlength="6" required>${first?`<input class="control" name="p2" type="password" placeholder="Repita a senha" required><label for="signupBirthDate">Data de nascimento</label><input class="control" id="signupBirthDate" name="nascimento" type="date" max="${localToday()}" required>`:''}</div>
  <div class="account-login-actions"><button class="primary-button">${first?'Criar conta':'Entrar'}</button><button type="button" class="soft-button">${first?'Já tenho conta':'Primeiro acesso'}</button></div><p><button type="button" class="soft-button" data-google-signin>Continuar com Google</button></p><p class="muted">Se já tem uma conta Lixie, entre nela e conecte o Google para manter seus dados e permissões.</p>${first?'':'<p><button type="button" class="community-link" id="forgot">Esqueceu a senha?</button></p><div id="forgotBox" hidden></div>'}</form>`;
  el.querySelector('[data-google-signin]').onclick=()=>authenticateWithGoogle(false);
  if(!first)$('#forgot').onclick=()=>{const b=$('#forgotBox'),L=window.DISCORD_ADMINS||[];b.hidden=!b.hidden;
    b.innerHTML='<p>Chame um admin no Discord e informe o seu usuário.</p>'+(L.map(x=>`<p>${x.id?`<a href="https://discord.com/users/${esc(x.id)}" target="_blank" rel="noopener">${esc(x.nome)}</a>`:esc(x.nome)}</p>`).join('')||'<p>Contato ainda não cadastrado.</p>')};
  el.querySelector('.soft-button').onclick=()=>account(!first);
  el.querySelector('form').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),u=d.u.trim().toLowerCase(),mail=u+'@lixie.local';
    if(!/^[a-z0-9_]{3,20}$/.test(u))return toast('Usuário: 3 a 20 letras, números ou _.');
    if(first&&!validNick(u))return toast('Este usuário não pode ser usado.');
    if(first&&d.p!=d.p2)return toast('As senhas não são iguais');
    if(first&&!validBirthDate(d.nascimento))return toast('Confira a data de nascimento informada.');
    try{
      if(first&&auth.currentUser?.isAnonymous){const credential=await A.linkWithCredential(auth.currentUser,A.EmailAuthProvider.credential(mail,d.p));await F.setDoc(F.doc(db,'colecoes',credential.user.uid),{nascimento:d.nascimento,nascimentoAlteracoes:0},{merge:true});await auth.currentUser.getIdToken(true);location.reload()}
      else if(first){const credential=await A.createUserWithEmailAndPassword(auth,mail,d.p);await F.setDoc(F.doc(db,'colecoes',credential.user.uid),{nascimento:d.nascimento,nascimentoAlteracoes:0},{merge:true});location.reload()}
      else await A.signInWithEmailAndPassword(auth,mail,d.p)}
    catch(x){toast(x.code=='auth/email-already-in-use'?'Esse usuário já existe':'Usuário ou senha incorretos, ou sem conexão')}};
}
async function mergeAnonymousCollection(uid,own){
  if(!db||!uid||!Object.keys(own||{}).length)return;
  const ref=F.doc(db,'colecoes',uid);
  await F.runTransaction(db,async tx=>{
    const snap=await tx.get(ref),q={...(snap.data()?.q||{})};
    for(const [code,count] of Object.entries(own))q[code]=Math.max(Number(q[code])||0,Number(count)||0);
    tx.set(ref,{q},{merge:true});
  });
}
async function authenticateWithGoogle(linkExisting){
  if(!auth||!A)return toast('A autenticação ainda está carregando.');
  const user=auth.currentUser,provider=new A.GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  if(linkExisting&&!user)return toast('Entre na conta Lixie antes de conectar o Google.');
  const anonymousOwn=!linkExisting&&user?.isAnonymous?{...S.own}:null;
  try{
    if(linkExisting)await A.linkWithPopup(user,provider);
    else{
      const result=await A.signInWithPopup(auth,provider);
      if(anonymousOwn&&result.user.uid!==user.uid){
        try{await mergeAnonymousCollection(result.user.uid,anonymousOwn)}
        catch{toast('Login Google feito, mas não consegui mesclar o checklist anônimo.')}
      }
    }
    toast(linkExisting?'Conta Google conectada.':'Login com Google concluído.');
  }catch(err){
    const code=err?.code||'';
    toast(code==='auth/operation-not-allowed'?'Ative o provedor Google no Firebase Authentication.'
      :code==='auth/unauthorized-domain'?'Adicione o domínio do Lixie aos domínios autorizados do Firebase.'
      :code==='auth/credential-already-in-use'||code==='auth/account-exists-with-different-credential'?'Esta conta Google já está ligada a outro perfil Lixie. Entre nesse perfil para conectar a conta.'
      :code==='auth/popup-blocked'?'O navegador bloqueou a janela do Google. Permita pop-ups para este site.'
      :code==='auth/popup-closed-by-user'?'Login com Google cancelado.'
      :'Não foi possível autenticar com Google. Tente novamente.');
  }
}
function users(){
  $('#users').innerHTML='<h3>Usuários</h3><input class="control" id="usq" placeholder="Pesquisar usuário (começo do nome)" autocomplete="off"><div id="usr"></div>';
  let t;$('#usq').oninput=e=>{clearTimeout(t);t=setTimeout(()=>findUsers(e.target.value),300)};
  $('#usr').onclick=userAction;
  }
async function findUsers(q){
  const out=$('#usr');q=q.trim().toLowerCase();if(!out)return;
  if(!q){out.innerHTML='';return}
  out.innerHTML='<p>Buscando…</p>';
  try{
    const s=await F.getDocs(F.query(F.collection(db,'usuarios'),F.where('nome','>=',q),F.where('nome','<=',q+'\uf8ff'),F.limit(10)));
    const ids=s.docs.map(d=>d.id),b=ids.length?await F.getDocs(F.query(F.collection(db,'banidos'),F.where(F.documentId(),'in',ids))):{docs:[]};
    const ban=new Set(b.docs.map(d=>d.id));
    out.innerHTML=s.docs.map(d=>{const u=d.data(),me=d.id==S.user.uid,bn=ban.has(d.id);
      return `<div class="user-row" data-uid="${esc(d.id)}" data-loja="${u.loja?1:0}" data-ban="${bn?1:0}"><b>${esc(u.nome)}</b>${bn?' <span class="tag bad">banido</span>':''}${u.loja?' <span class="tag">na loja</span>':''}${me?' <span class="tag">você</span>':''}
      <div class="user-actions"><button class="soft-button" data-u="loja">${u.loja?'Remover da loja':'Adicionar à loja'}</button>${me?'':`<button class="soft-button" data-u="ban">${bn?'Desbanir':'Banir'}</button><button class="soft-button danger" data-u="del">Excluir</button>`}</div></div>`}).join('')||'<p>Nenhum usuário encontrado.</p>';
  }catch(e){console.error(e);out.innerHTML='<p>Não foi possível buscar.</p>'}
}
async function userAction(e){
  const bt=e.target.closest('[data-u]');if(!bt)return;
  const row=bt.closest('.user-row'),uid=row.dataset.uid,nome=row.querySelector('b').textContent,act=bt.dataset.u;
  try{
    if(act=='loja'){const enable=row.dataset.loja!='1';await F.updateDoc(F.doc(db,'usuarios',uid),{loja:enable});if(staticShopMode()){const base=PUBLISHED_SHOP.sellers?.[uid]||{},profile={...base,nome,contato:base.contato||'',aceitaTroca:!!base.aceitaTroca,apresentacao:base.apresentacao||'',foto:base.foto||'',destaques:base.destaques||[],ativo:enable};await saveShopPending(uid,profile,base.offers||[],base.wanted||[],!enable)}else if(enable){const ref=F.doc(db,'lojas',uid),old=(await F.getDoc(ref)).data()||{};if(!old.ativo)await F.setDoc(ref,{nome,contato:old.contato||'',aceitaTroca:old.aceitaTroca||false,apresentacao:old.apresentacao||'',foto:old.foto||'',destaques:old.destaques||[],ativo:true,atualizado:F.serverTimestamp()})}else await F.setDoc(F.doc(db,'lojas',uid),{ativo:false,atualizado:F.serverTimestamp()},{merge:true});drawStore()}
    else if(act=='ban'){
      if(row.dataset.ban=='1')await F.deleteDoc(F.doc(db,'banidos',uid));
      else{if(!confirm(`Banir ${nome}?`))return;await F.setDoc(F.doc(db,'banidos',uid),{nome,t:F.serverTimestamp()})}}
    else if(act=='del'){
      if(!confirm(`Excluir ${nome}? O perfil e a coleção dele são apagados e a conta fica bloqueada.`))return;
      const w=F.writeBatch(db);w.delete(F.doc(db,'usuarios',uid));w.delete(F.doc(db,'colecoes',uid));if(staticShopMode())w.set(F.doc(db,'loja_pendentes',uid),{uid,deleted:true,profile:{},offers:[],wanted:[],updatedAt:Date.now()});else w.set(F.doc(db,'lojas',uid),{ativo:false,atualizado:F.serverTimestamp()},{merge:true});w.delete(F.doc(db,'solicitacoes_loja',uid));w.set(F.doc(db,'banidos',uid),{nome,excluido:true,t:F.serverTimestamp()});await w.commit()}
    toast('Pronto.');findUsers($('#usq').value);drawStore();
  }catch(err){console.error(err);toast('Não foi possível concluir.')}
}
async function sellers(){return drawStore()}
const shopMoney=c=>money((Number(c)||0)/100),shopCard=code=>cards.get(code);
const validShopContact=value=>{const s=String(value||'').trim(),digits=s.replace(/\D/g,'');return /^[+\d\s().-]+$/.test(s)&&digits.length>=10&&digits.length<=15};
const shopCardInfo=code=>{const c=shopCard(code);return c?`${printedCode(c.code)} · ${c.n} · ${c.r}`:code};
function shopContactUrl(contact,message){
  if(!validShopContact(contact))return '';
  const digits=String(contact||'').replace(/\D/g,'');
  const phone=(digits.length===10||digits.length===11)?`55${digits}`:digits;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
function shopMessage(seller,mode){
  const rows=Object.entries(SHOP.cart).filter(([,n])=>n>0).map(([code,n])=>`• ${n}x ${shopCardInfo(code)}`);
  const have=Object.entries(SHOP.have).filter(([,n])=>n>0).map(([code,n])=>`• ${n}x ${shopCardInfo(code)}`);
  const total=Object.entries(SHOP.cart).reduce((sum,[code,n])=>sum+(SHOP.offers.find(o=>o.codigo===code)?.preco||0)*n,0);
  if(mode==='Contato')return `Olá, ${seller.nome}! Vi seu anúncio na Loja Lixie e gostaria de conversar.`;
  if(mode==='Troca')return `Olá, ${seller.nome}! Quero conversar sobre uma troca.\n\nCartas que procuro:\n${rows.length?rows.join('\n'):'(vou combinar com você)'}\n\nCartas que posso oferecer:\n${have.length?have.join('\n'):'Ainda vou te contar quais cartas tenho disponíveis.'}`;
  return `Olá, ${seller.nome}! Gostaria de reservar estas cartas:\n\n${rows.join('\n')}\n\nTotal estimado: ${shopMoney(total)}\nVocê pode confirmar a disponibilidade?`;
}
async function contactShopSeller(mode,uid=''){
  const seller=uid?(SHOP.profile?.uid===uid?SHOP.profile:SHOP.profiles.find(p=>p.uid===uid)):SHOP.profile;
  if(!seller)return toast('Não foi possível abrir o contato deste vendedor.');
  if(mode==='Venda'){const total=Object.entries(SHOP.cart).reduce((sum,[code,n])=>sum+(SHOP.offers.find(o=>o.codigo===code)?.preco||0)*n,0),minimum=Math.max(0,Number(seller.minimoCompra)||0);if(total<minimum)return toast(`A compra mínima deste vendedor é ${shopMoney(minimum)}.`)}
  const url=shopContactUrl(seller.contato,shopMessage(seller,mode));
  if(url)window.open(url,'_blank','noopener');else toast('Este vendedor ainda não cadastrou o WhatsApp.');
}
async function drawStore(){
  const el=$('#storeContent');if(!el)return;
  if(!el.dataset.bound){el.dataset.bound='1';el.addEventListener('click',shopClick);el.addEventListener('input',shopInput);el.addEventListener('change',shopChange);el.addEventListener('keydown',shopKeydown)}
  if(!db){el.innerHTML='<div class="shop-banner"><div><b>Loja temporariamente indisponível</b><p>Não foi possível conectar ao Firebase. Tente novamente mais tarde.</p></div></div>';return}
  if(!S.user||S.user.anon){el.innerHTML='<div class="empty-state"><div class="empty-inner"><h3>Acesse sua conta</h3><p>A Loja está disponível para pessoas com conta.</p><button class="primary-button" data-shop="account">Entrar ou criar conta</button></div></div>';return}
  if(!hasMarketAccess()){el.innerHTML='<div class="empty-state"><div class="empty-inner"><h3>Conteúdo indisponível</h3><p>Esta página não está disponível para esta conta.</p></div></div>';return}
  if(SHOP.page==='seller'&&SHOP.sellerId)return drawShopSeller();
  el.innerHTML=`<div class="shop-directory-tools"><label for="shopSellerSearch">Pesquisar vendedor</label><input class="control" id="shopSellerSearch" data-shop-seller-search type="search" value="${esc(SHOP.sellerQuery)}" placeholder="Nome do vendedor" autocomplete="off"></div><div id="shopSellers"><p class="muted">Carregando vendedores…</p></div>`;
  if(SHOP.directoryFetchedAt&&Date.now()-SHOP.directoryFetchedAt<SHOP_CACHE_TTL){renderShopDirectory();return}
  if(staticShopMode()){
    SHOP.sellerOrder=Array.isArray(PUBLISHED_SHOP.order)?PUBLISHED_SHOP.order:[];
    SHOP.profiles=Object.entries(PUBLISHED_SHOP.sellers||{}).filter(([,p])=>p?.ativo!==false).map(([uid,p])=>({uid,...p}));
    SHOP.directoryRows=SHOP.profiles.map(p=>({p,offers:Array.isArray(p.offers)?p.offers:[]}));SHOP.directoryFetchedAt=Date.now();renderShopDirectory();return;
  }
  try{
    const [snap,orderSnap]=await Promise.all([F.getDocs(F.query(F.collection(db,'lojas'),F.where('ativo','==',true))),F.getDoc(F.doc(db,'meta','sellerOrder'))]);
    SHOP.sellerOrder=Array.isArray(orderSnap.data()?.uids)?orderSnap.data().uids:[];
    SHOP.profiles=snap.docs.map(d=>({uid:d.id,...d.data()}));
    SHOP.directoryRows=SHOP.profiles.map(p=>({p,offers:SHOP.profileOffers[p.uid]||[]}));
    SHOP.directoryFetchedAt=Date.now();renderShopDirectory();
  }catch(err){console.error(err);const out=$('#shopSellers');if(out)out.innerHTML='<p class="muted">Não foi possível carregar a Loja.</p>'}
}
async function loadShopOffers(uid){
  if(staticShopMode()){const seller=PUBLISHED_SHOP.sellers?.[uid];const items=Array.isArray(seller?.offers)?seller.offers:[];cacheShopOffers(uid,items);return Promise.resolve(items)}
  if(shopOffersCached(uid))return SHOP.profileOffers[uid];
  delete SHOP.profileOffers[uid];
  if(SHOP.offerPending.has(uid))return SHOP.offerPending.get(uid);
  const task=(async()=>{try{const snap=await F.getDocs(F.collection(db,'lojas',uid,'ofertas'));SHOP.profileOfferTimes[uid]=Date.now();return SHOP.profileOffers[uid]=snap.docs.map(d=>d.data())}catch(err){console.warn('Não foi possível carregar as ofertas deste vendedor.',err);SHOP.profileOfferTimes[uid]=Date.now();return SHOP.profileOffers[uid]=[]}finally{SHOP.offerPending.delete(uid)}})();
  SHOP.offerPending.set(uid,task);return task;
}
const shopOffersCached=uid=>Object.prototype.hasOwnProperty.call(SHOP.profileOffers,uid)&&Date.now()-(SHOP.profileOfferTimes[uid]||0)<SHOP_CACHE_TTL;
function cacheShopWanted(uid,items){SHOP.wantedLists[uid]=items;SHOP.wantedTimes[uid]=Date.now()}
async function loadShopWanted(uid){
  if(staticShopMode()){const items=Array.isArray(PUBLISHED_SHOP.sellers?.[uid]?.wanted)?PUBLISHED_SHOP.sellers[uid].wanted:[];cacheShopWanted(uid,items);return items}
  if(Object.prototype.hasOwnProperty.call(SHOP.wantedLists,uid)&&Date.now()-(SHOP.wantedTimes[uid]||0)<SHOP_CACHE_TTL)return SHOP.wantedLists[uid];
  if(SHOP.wantedPending.has(uid))return SHOP.wantedPending.get(uid);
  const task=(async()=>{try{const snap=await F.getDocs(F.collection(db,'lojas',uid,'quer')),items=snap.docs.map(d=>d.data());cacheShopWanted(uid,items);return items}catch(err){console.warn('Não foi possível carregar as cartas procuradas pelo vendedor.',err);throw err}finally{SHOP.wantedPending.delete(uid)}})();
  SHOP.wantedPending.set(uid,task);return task;
}
function cacheShopOffers(uid,offers){
  SHOP.profileOffers[uid]=offers;SHOP.profileOfferTimes[uid]=Date.now();
  const row=SHOP.directoryRows.find(x=>x.p.uid===uid);if(row)row.offers=offers;
}
function renderShopDirectory(){
  const out=$('#shopSellers');if(!out)return;
  const q=norm(SHOP.sellerQuery);
  const orderedRows=orderedShopRows(),rows=orderedRows.filter(({p})=>!q||norm(p.nome||'').includes(q));
  out.innerHTML=rows.length?`${S.admin?'<p class="shop-admin-order-note">Admin: use as setas para mudar a ordem dos vendedores.</p>':''}<p class="shop-result-count">${rows.length} ${rows.length===1?'vendedor encontrado':'vendedores encontrados'}</p>${rows.map(({p,offers})=>shopSellerCard(p,offers)).join('')}`:SHOP.directoryRows.length?'<div class="empty-state"><div class="empty-inner"><div class="empty-icon">⌕</div><h3>Nenhum vendedor encontrado</h3><p>Tente outro nome de vendedor.</p></div></div>':'<div class="empty-state"><div class="empty-inner"><div class="empty-icon">✦</div><h3>Ainda não há vendedores</h3><p>Quando os primeiros vendedores forem aprovados, os anúncios aparecerão aqui.</p></div></div>';
}
function orderedShopRows(){
  const rank=new Map(SHOP.sellerOrder.map((uid,i)=>[uid,i]));
  return [...SHOP.directoryRows].sort((a,b)=>(rank.get(a.p.uid)??Number.MAX_SAFE_INTEGER)-(rank.get(b.p.uid)??Number.MAX_SAFE_INTEGER)||(a.p.nome||'').localeCompare(b.p.nome||'','pt-BR'));
}
async function reorderShopSeller(uid,delta){
  if(!S.admin||!uid)return;
  const rows=orderedShopRows(),from=rows.findIndex(row=>row.p.uid===uid),to=from+delta;
  if(from<0||to<0||to>=rows.length)return;
  [rows[from],rows[to]]=[rows[to],rows[from]];
  const uids=rows.map(row=>row.p.uid);
  try{await F.setDoc(F.doc(db,'meta','sellerOrder'),{uids,atualizado:F.serverTimestamp()});SHOP.sellerOrder=uids;renderShopDirectory()}
  catch(err){console.error('Falha ao reordenar vendedores:',err);toast('Não foi possível salvar a ordem dos vendedores.')}
}
function shopSellerCard(p,offers,matches=[]){
  const owner=S.user?.uid===p.uid;
  const ordered=orderedShopRows(),position=ordered.findIndex(row=>row.p.uid===p.uid);
  const matchedMarkup=matches.length?`<div class="shop-match-list"><b>${matches.length} ${matches.length===1?'carta corresponde':'cartas correspondem'} à busca</b><div>${matches.slice(0,4).map(o=>{const c=shopCard(o.codigo);return `<span>${esc(o.codigo)} · ${esc(c?.n||'Carta')}${c?.boxes?.[0]?` · ${esc(boxDisplayName(c.boxes[0]))}`:''}</span>`}).join('')}${matches.length>4?`<span>+ ${matches.length-4} outras</span>`:''}</div></div>`:'';
  return `<article class="shop-seller"><div class="shop-seller-main"><div class="shop-avatar">${p.foto?`<img src="${esc(p.foto)}" alt="">`:esc((p.nome||'?').slice(0,1).toUpperCase())}</div><div><h3>${esc(p.nome)}</h3><p>Aceito troca: <b>${p.aceitaTroca?'sim':'não'}</b></p><p>Compra mínima: <b>${Number(p.minimoCompra)>0?shopMoney(p.minimoCompra):'sem mínimo'}</b></p>${validShopContact(p.contato)?`<button class="shop-contact-link" data-shop="contact" data-uid="${esc(p.uid)}">Contato</button>`:'<p><span class="muted">Contato indisponível</span></p>'}${p.apresentacao?`<p>${esc(p.apresentacao)}</p>`:''}</div></div>${matchedMarkup}<div class="shop-seller-actions">${S.admin?`<button class="soft-button shop-order-button" data-shop="reorder-seller" data-uid="${esc(p.uid)}" data-delta="-1" aria-label="Mover ${esc(p.nome)} para cima" title="Mover para cima" ${position<=0?'disabled':''}>↑</button><button class="soft-button shop-order-button" data-shop="reorder-seller" data-uid="${esc(p.uid)}" data-delta="1" aria-label="Mover ${esc(p.nome)} para baixo" title="Mover para baixo" ${position>=ordered.length-1?'disabled':''}>↓</button>`:''}<button class="primary-button" data-shop="open" data-uid="${esc(p.uid)}">Ver cartas</button>${owner||S.admin?`<button class="soft-button" data-shop="manage" data-uid="${esc(p.uid)}">Editar anúncio</button>`:''}${S.admin?`<button class="soft-button danger" data-shop="admin-delete-shop" data-uid="${esc(p.uid)}">Excluir loja</button>`:''}</div></article>`
}
async function openShopSeller(uid,manage=false){
  if(!uid)return toast('Não foi possível identificar o anúncio. Volte à Loja e tente novamente.');
  try{const cached=SHOP.directoryRows.find(row=>row.p.uid===uid);let profile,offers,wanted;
    if(staticShopMode()){const seller=PUBLISHED_SHOP.sellers?.[uid];if(!seller)return toast('Esse anúncio não está disponível.');profile={uid,...seller};if(manage&&(S.admin||S.user?.uid===uid)){const pending=await loadShopPending(uid);if(pending){if(pending.deleted)return toast('Esse anúncio está pendente de exclusão.');profile={uid,...pending.profile};offers=pending.offers||[];wanted=pending.wanted||[]}}}
    else if(cached)profile=cached.p;
    else{const p=await F.getDoc(F.doc(db,'lojas',uid));if(!p.exists())return toast('Esse anúncio não está disponível.');profile={uid,...p.data()}}
    offers=offers||await loadShopOffers(uid);
    wanted=wanted||(profile.aceitaTroca?await loadShopWanted(uid):[]);
    SHOP.page='seller';SHOP.sellerId=uid;SHOP.manage=manage;SHOP.profile=profile;SHOP.offers=offers;SHOP.wantedCards=wanted;SHOP.mode='Venda';SHOP.step='select';SHOP.q='';SHOP.box='';SHOP.rarity='';SHOP.cart={};SHOP.have={};SHOP.want={};SHOP.pendingPhoto='';SHOP.pickedCodes=[];drawShopSeller();
  }catch(err){console.error('Falha ao abrir anúncio da Loja:',err);toast(err?.code==='permission-denied'?'O Firebase bloqueou o acesso a este anúncio. Confira as regras publicadas.':'Não foi possível abrir o anúncio.')}
}
function drawShopSeller(){
  const el=$('#storeContent'),p=SHOP.profile;if(!el||!p)return;
  if(!p.aceitaTroca)SHOP.mode='Venda';
  const own=S.user?.uid===p.uid,canEdit=own||S.admin;
  el.innerHTML=`<button class="soft-button" data-shop="back">← Voltar à Loja</button><div class="shop-panel shop-detail" style="margin-top:14px"><div class="shop-seller-main shop-detail-main"><div class="shop-avatar">${p.foto?`<img src="${esc(SHOP.pendingPhoto||p.foto)}" alt="">`:esc((p.nome||'?').slice(0,1).toUpperCase())}</div><div><h3>${esc(p.nome)}</h3><p>Aceito troca: <b>${p.aceitaTroca?'sim':'não'}</b></p><p>Compra mínima: <b>${Number(p.minimoCompra)>0?shopMoney(p.minimoCompra):'sem mínimo'}</b></p>${validShopContact(p.contato)?`<button class="shop-contact-link" data-shop="contact" data-uid="${esc(p.uid)}">Contato</button>`:'<p><span class="muted">Contato indisponível</span></p>'}${p.apresentacao?`<p>${esc(p.apresentacao)}</p>`:''}</div></div>${canEdit?`<div class="shop-seller-actions shop-detail-actions"><button class="soft-button" data-shop="manage" data-uid="${esc(p.uid)}">${SHOP.manage?'Ver anúncio':'Editar anúncio'}</button></div>`:''}
  ${SHOP.manage&&canEdit?drawShopManager(p):`${p.aceitaTroca?`<div class="shop-subnav"><button class="subtab ${SHOP.mode==='Venda'?'active':''}" data-shop="mode" data-mode="Venda">Venda</button><button class="subtab ${SHOP.mode==='Troca'?'active':''}" data-shop="mode" data-mode="Troca">Troca</button></div>`:''}${SHOP.mode==='Venda'?drawShopSales():drawShopTrade()}`}</div>`;
  if(SHOP.manage)el.querySelectorAll('[data-shop-manager-filter]').forEach(input=>{if(input.value)filterShopManagerRows(input)});
  if(!SHOP.manage)renderShopResults();
}
function shopToolbar(){return `<div class="toolbar"><input class="control" data-shop-search placeholder="Pesquisar código ou personagem" value="${esc(SHOP.q)}"><select class="control" data-shop-box><option value="">Todas as boxes</option>${boxes.map(b=>`<option value="${esc(b)}"${SHOP.box===b?' selected':''}>${esc(boxDisplayName(b))}</option>`).join('')}</select><select class="control" data-shop-rarity><option value="">Todas as raridades</option>${rarsOf(SHOP.box).map(r=>`<option value="${esc(r)}"${SHOP.rarity===r?' selected':''}>${esc(r)}</option>`).join('')}</select></div>`}
function drawShopSales(){
  if(SHOP.step==='cart'){
    const rows=Object.entries(SHOP.cart).filter(([,n])=>n>0).map(([code,n])=>{const o=SHOP.offers.find(x=>x.codigo===code);return o?{o,n}:null}).filter(Boolean),total=rows.reduce((s,x)=>s+x.o.preco*x.n,0),minimum=Math.max(0,Number(SHOP.profile?.minimoCompra)||0),belowMinimum=minimum>0&&total<minimum;
    return `<h3>Carrinho da reserva</h3><div class="shop-summary">${rows.map(({o,n})=>`<div class="shop-summary-row"><span>${esc(shopCardInfo(o.codigo))}<small>${shopMoney(o.preco)} cada · ${shopMoney(o.preco*n)} subtotal</small></span><div class="shop-quantity-step"><button type="button" aria-label="Diminuir quantidade" data-shop="qty-change" data-delta="-1" data-code="${esc(o.codigo)}">−</button><b>${n}</b><button type="button" aria-label="Aumentar quantidade" data-shop="qty-change" data-delta="1" data-code="${esc(o.codigo)}" ${n>=o.quantidade?'disabled':''}>+</button></div></div>`).join('')||'<p class="muted">Seu carrinho está vazio. Volte às cartas para adicionar itens.</p>'}</div><p class="shop-cart-total"><b>Total estimado: ${shopMoney(total)}</b></p><p class="shop-note">${minimum?`Compra mínima deste vendedor: ${shopMoney(minimum)}.${belowMinimum?` Adicione mais ${shopMoney(minimum-total)} para continuar.`:''}`:'A disponibilidade será confirmada diretamente com o vendedor pelo WhatsApp.'}</p><div class="shop-seller-actions shop-cart-actions"><button class="soft-button" data-shop="continue">← Voltar às cartas</button><button class="primary-button" data-shop="reserve" ${rows.length&&!belowMinimum?'':'disabled'}>Confirmar e abrir WhatsApp</button></div>`;
  }
  const count=Object.values(SHOP.cart).reduce((a,n)=>a+n,0);
  return `<h3>Cartas à venda</h3><p class="shop-note">Toque em <b>Adicionar</b> para colocar uma unidade. Use − e + para ajustar.</p>${shopToolbar()}<div id="shopResults" class="card-grid shop-card-grid"></div>${count?`<div class="shop-cart-dock"><span><b>Meu carrinho</b><small>${count} ${count===1?'carta':'cartas'}</small></span><button class="primary-button" data-shop="cart">Revisar carrinho →</button></div>`:'<p class="shop-note">Seu carrinho está vazio. Adicione cartas para continuar.</p>'}`;
}
function drawShopTrade(){
  if(SHOP.step==='trade-have')return `<h3>Troca · 1 de 2: cartas que você oferece</h3><p class="shop-note">Escolha entre as cartas que este vendedor procura. Se não tiver nenhuma, avance sem selecionar.</p>${shopToolbar()}<div id="shopResults" class="card-grid shop-card-grid"></div><div class="shop-seller-actions shop-cart-actions"><button class="soft-button" data-shop="trade-none">Não tenho essas cartas</button><button class="primary-button" data-shop="trade-next">Próximo: escolher o que quero →</button></div>`;
  if(SHOP.step==='trade-want')return `<h3>Troca · 2 de 2: cartas que você quer</h3><p class="shop-note">Escolha as cartas deste vendedor que gostaria de receber.</p>${shopToolbar()}<div id="shopResults" class="card-grid shop-card-grid"></div><div class="shop-seller-actions shop-cart-actions"><button class="soft-button" data-shop="trade-to-have">← Voltar</button><button class="primary-button" data-shop="trade-review">Revisar proposta →</button></div>`;
  const have=Object.entries(SHOP.have).filter(([,n])=>n>0),want=Object.entries(SHOP.want).filter(([,n])=>n>0);
  return `<h3>Revisar proposta de troca</h3><div class="shop-summary"><b>Você oferece</b>${have.map(([c,n])=>`<div class="shop-summary-row"><span>${n} × ${esc(shopCardInfo(c))}</span></div>`).join('')||'<p class="muted">Nenhuma selecionada. Você poderá contar ao vendedor pelo WhatsApp.</p>'}<b>Você quer</b>${want.map(([c,n])=>`<div class="shop-summary-row"><span>${n} × ${esc(shopCardInfo(c))}</span></div>`).join('')||'<p class="muted">Nenhuma selecionada.</p>'}</div><div class="shop-seller-actions shop-cart-actions"><button class="soft-button" data-shop="trade-back">← Voltar</button><button class="primary-button" data-shop="trade-confirm">Confirmar e abrir WhatsApp</button></div>`;
}
function renderShopResults(){
  const out=$('#shopResults');if(!out)return;
  out.querySelectorAll('.card-item').forEach(card=>io.unobserve(card));
  const search=norm(SHOP.q),isHave=SHOP.mode==='Troca'&&SHOP.step==='trade-have',sellerViewingOwnSale=S.user?.uid===SHOP.sellerId&&SHOP.mode==='Venda';
  const source=isHave?SHOP.wantedCards.map(c=>({codigo:c.codigo,quantidade:999,preco:0})):SHOP.offers.filter(o=>o.quantidade>0&&o.preco>0);
  const filtered=source.filter(o=>{const c=shopCard(o.codigo);return c&&(!search||norm(`${c.code} ${c.n} ${c.r}`).includes(search))&&(!SHOP.box||c.boxes.includes(SHOP.box))&&(!SHOP.rarity||c.r===SHOP.rarity)}).slice(0,80);
  out.innerHTML=filtered.map(o=>{const c=shopCard(o.codigo),selection=isHave?SHOP.have:SHOP.mode==='Troca'?SHOP.want:SHOP.cart,qty=selection[o.codigo]||0,max=isHave?999:o.quantidade;return `<article class="card-item shop-card" data-view="shop" data-code="${esc(c.code)}" data-rarity="${esc(c.r)}" data-rarity-level="${rarityLevel(c.r)}"><div class="card-image" data-act="img">${esc(printedCode(c.code))}<span class="card-rarity card-rarity-overlay">${esc(c.r)}</span></div><div class="card-body"><p class="card-name">${esc(c.n)}</p><p class="card-code">${esc(printedCode(c.code))}</p><div class="card-meta"><span class="meta-pill">${esc(boxDisplayName(c.boxes[0]))}</span></div>${!isHave?(sellerViewingOwnSale?`<label class="shop-inline-price">Seu preço (R$)<input class="control" type="text" inputmode="decimal" value="${(o.preco/100).toFixed(2)}" data-offer-price="${esc(o.codigo)}"></label><button class="soft-button shop-inline-save" data-shop="save-offer" data-code="${esc(c.code)}">Salvar preço</button><p class="shop-note">${o.quantidade} disponíveis</p>`:`<p class="card-price">${shopMoney(o.preco)}<br><small>${o.quantidade} disponíveis</small></p>`):''}<div class="shop-card-controls">${sellerViewingOwnSale?'':qty?`<div class="shop-quantity-step"><button type="button" aria-label="Diminuir quantidade" data-shop="qty-change" data-delta="-1" data-code="${esc(c.code)}">−</button><b>${qty}</b><button type="button" aria-label="Aumentar quantidade" data-shop="qty-change" data-delta="1" data-code="${esc(c.code)}" ${qty>=max?'disabled':''}>+</button></div>`:`<button class="primary-button shop-add-button" data-shop="add-qty" data-code="${esc(c.code)}">Adicionar</button>`}</div></div></article>`}).join('')||(isHave&&!SHOP.wantedCards.length?'<p class="muted">Este vendedor ainda não indicou cartas que procura. Você pode continuar sem especificar o que oferece.</p>':'<p class="muted">Nenhuma carta corresponde à pesquisa e aos filtros.</p>');
  out.querySelectorAll('.card-item').forEach(card=>io.observe(card));
}
function drawShopManager(p){
  const canEdit=S.admin||S.user?.uid===p.uid;if(!canEdit)return '';
  return `<section class="shop-panel shop-editor"><div class="shop-section-heading"><div><h3>Perfil do vendedor</h3><p>O nome vem automaticamente da sua conta. A foto é opcional.</p></div></div><div class="shop-form-grid"><label>WhatsApp com DDD<input class="control" id="spContact" type="tel" inputmode="tel" maxlength="22" value="${esc(p.contato||'')}" placeholder="(11) 99999-9999"></label><label>Aceita trocas?<select class="control" id="spTrade"><option value="no"${p.aceitaTroca?'':' selected'}>Não</option><option value="yes"${p.aceitaTroca?' selected':''}>Sim</option></select></label><label>Valor mínimo da compra (R$)<input class="control" id="spMinimum" type="number" min="0" max="100000" step="0.01" value="${Math.max(0,Number(p.minimoCompra)||0)/100}"><small>Use 0 para não exigir valor mínimo.</small></label><label>Foto do perfil (opcional)<input class="control shop-file" type="file" accept="image/*" data-shop-photo></label><label class="wide">Texto do anúncio<textarea class="control" id="spBio" maxlength="600" rows="3" style="height:auto;padding:10px" placeholder="Conte algo sobre suas cartas ou como prefere combinar.">${esc(p.apresentacao||'')}</textarea></label></div><div class="shop-form-actions"><button class="primary-button" data-shop="save-profile">Salvar perfil</button></div></section>
  <section class="shop-panel shop-editor"><div class="shop-section-heading"><div><h3>Adicionar cartas</h3><p>Pesquise e selecione várias. Todas recebem o mesmo preço e quantidade.</p></div></div><div class="shop-form-grid"><label class="wide">Pesquisar por código ou personagem<input class="control" data-shop-code-search autocomplete="off" placeholder="Ex.: YH-F01-001 ou Twilight"></label><div id="shopCodeSuggestions" class="shop-code-suggestions wide"></div><div id="shopSelectedCodes" class="shop-selected wide">${shopSelectedMarkup()}</div><label>Preço por carta (R$)<input class="control" type="text" id="spPrice" inputmode="decimal" autocomplete="off" placeholder="Ex.: 12,50"></label><label>Quantidade por carta<input class="control" type="number" id="spQty" min="1" max="999" step="1" value="1"></label></div><div class="shop-form-actions"><button class="primary-button" data-shop="add-offer">Adicionar selecionadas à venda</button>${p.aceitaTroca?'<button class="soft-button" data-shop="add-wanted">Adicionar selecionadas ao que procuro</button>':''}</div><p class="shop-note">A quantidade é aplicada a cada carta selecionada. Use vírgula ou ponto nos centavos.</p></section>
  <section class="shop-panel shop-editor"><div class="shop-section-heading"><div><h3>Cartas à venda <span class="shop-count">${SHOP.offers.length}</span></h3><p>Salve as alterações de uma vez ou por carta.</p></div><button class="primary-button" data-shop="save-all">Salvar tudo</button></div><div class="shop-form-actions"><button class="soft-button" data-shop="sync-checklist">Sincronizar repetidas do checklist</button><button class="soft-button" data-shop="sync-box-prices">Sincronizar preços da aba Boxes</button></div><p class="shop-note">“Salvar tudo” também salva o perfil do vendedor. A sincronização de repetidas copia apenas as cópias extras. A sincronização de preços substitui o preço atual das cartas anunciadas pelo valor da aba Boxes; cartas sem preço cadastrado não são alteradas.</p><button type="button" class="soft-button shop-manager-toggle" data-shop="manager-toggle" data-group="offers" aria-expanded="${SHOP.offersOpen}"><span data-shop-fold-icon>${SHOP.offersOpen?'−':'＋'}</span> Cartas à venda (${SHOP.offers.length})</button><div class="shop-manager-list" data-shop-manager-panel="offers" ${SHOP.offersOpen?'':'hidden'}><label class="shop-manager-search">Pesquisar por nome ou código<input class="control" type="search" data-shop-manager-filter="offers" value="${esc(SHOP.offerSearch)}" placeholder="Nome da carta ou código" autocomplete="off"></label>${SHOP.offers.length?SHOP.offers.map(o=>{const c=shopCard(o.codigo),linked=o.checklist===true,search=norm(`${c?.n||o.codigo} ${o.codigo}`);return `<div class="shop-product-row" data-shop-manager-row data-shop-manager-search="${esc(search)}"><div class="shop-product-title"><b>${esc(c?.n||o.codigo)}</b><p>${esc(o.codigo)}${c?` · ${esc(c.r)}`:''}${linked?` · ${o.quantidade>0?`${o.quantidade} repetida${o.quantidade===1?'':'s'} do checklist`:'sem repetidas no checklist'}`:''}</p></div><label>Preço (R$)<input class="control" type="text" inputmode="decimal" placeholder="Defina o preço" value="${o.preco>0?(o.preco/100).toFixed(2):''}" data-offer-price="${esc(o.codigo)}"></label><label>Qtd.<input class="control" type="number" min="${linked?0:1}" max="999" value="${o.quantidade}" data-offer-qty="${esc(o.codigo)}" ${linked?'disabled title="Atualizada ao sincronizar com o checklist"':''}></label><div class="shop-product-actions"><button class="soft-button" data-shop="save-offer" data-code="${esc(o.codigo)}">Salvar</button><button class="soft-button danger" data-shop="remove-offer" data-code="${esc(o.codigo)}">Remover</button></div></div>`}).join(''):'<p class="muted">Você ainda não adicionou cartas à venda.</p>'}<p class="muted shop-manager-no-results" data-shop-filter-empty hidden>Nenhuma carta encontrada.</p></div></section>
  ${p.aceitaTroca?`<section class="shop-panel shop-editor"><div class="shop-section-heading"><div><h3>Cartas que procuro em trocas <span class="shop-count">${SHOP.wantedCards.length}</span></h3><p>Essa lista ajuda os compradores a montar uma proposta.</p></div>${S.user?.uid===p.uid?'<button class="soft-button" data-shop="sync-wishlist">Sincronizar Wishlist</button>':''}</div>${S.user?.uid===p.uid?'<p class="shop-note">As cartas da Wishlist entram automaticamente nesta lista ao sincronizar. Se removê-las da Wishlist, elas saem daqui na próxima sincronização. Itens adicionados manualmente são mantidos.</p>':''}<button type="button" class="soft-button shop-manager-toggle" data-shop="manager-toggle" data-group="wanted" aria-expanded="${SHOP.wantedOpen}"><span data-shop-fold-icon>${SHOP.wantedOpen?'−':'＋'}</span> Cartas que procuro (${SHOP.wantedCards.length})</button><div class="shop-manager-list" data-shop-manager-panel="wanted" ${SHOP.wantedOpen?'':'hidden'}><label class="shop-manager-search">Pesquisar por nome ou código<input class="control" type="search" data-shop-manager-filter="wanted" value="${esc(SHOP.wantedSearch)}" placeholder="Nome da carta ou código" autocomplete="off"></label>${SHOP.wantedCards.length?SHOP.wantedCards.map(c=>{const card=shopCard(c.codigo),search=norm(`${card?.n||c.codigo} ${c.codigo}`);return `<div class="shop-product-row shop-wanted-row" data-shop-manager-row data-shop-manager-search="${esc(search)}"><div class="shop-product-title"><b>${esc(card?.n||c.codigo)}</b><p>${esc(c.codigo)}${c.wishlist===true?' · da Wishlist':''}</p></div><button class="soft-button danger" data-shop="remove-wanted" data-code="${esc(c.codigo)}">Remover</button></div>`}).join(''):'<p class="muted">Nenhuma carta selecionada ainda.</p>'}<p class="muted shop-manager-no-results" data-shop-filter-empty hidden>Nenhuma carta encontrada.</p></div></section>`:''}`;
}
function renderShopCodeSuggestions(query){
  const out=$('#shopCodeSuggestions');if(!out)return;const q=norm(query||''),matches=q?all.filter(c=>norm(`${c.code} ${c.n}`).includes(q)).slice(0,10):[];
  out.innerHTML=matches.map(c=>{const selected=SHOP.pickedCodes.includes(c.code);return `<button type="button" class="soft-button ${selected?'selected':''}" data-shop="pick-code" data-code="${esc(c.code)}">${selected?'✓ Selecionada · ':'＋ '}${esc(printedCode(c.code))} · ${esc(c.n)}</button>`}).join('');
}
function shopSelectedMarkup(){return SHOP.pickedCodes.length?`<span>Selecionadas (${SHOP.pickedCodes.length}):</span>${SHOP.pickedCodes.map(code=>`<button type="button" class="shop-selected-chip" data-shop="pick-code" data-code="${esc(code)}">${esc(code)} ×</button>`).join('')}`:'<span>Nenhuma carta selecionada. Toque nas sugestões para escolher.</span>'}
async function shopPhoto(file){
  if(!file)return;
  try{const image=await createImageBitmap(file),scale=Math.min(1,600/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();let data=canvas.toDataURL('image/jpeg',.82);if(data.length>390000)data=canvas.toDataURL('image/jpeg',.65);if(data.length>400000)return toast('Escolha uma imagem menor.');SHOP.pendingPhoto=data;const avatar=$('#storeContent .shop-avatar');if(avatar)avatar.innerHTML=`<img src="${esc(data)}" alt="">`}
  catch(err){console.error(err);toast('Não foi possível usar essa imagem.')}
}
async function saveShopProfile(){
  const p=SHOP.profile;
  if(!p||!(S.admin||S.user?.uid===p.uid))return;
  const profileName=String((S.user?.uid===p.uid?S.user?.nome:p.nome)||'').trim().slice(0,40);
  const contact=$('#spContact')?.value.trim()||'';
  const bio=$('#spBio')?.value.trim()||'';
  const trade=$('#spTrade')?.value==='yes';
  const minimumValue=Number($('#spMinimum')?.value||0);
  if(!Number.isFinite(minimumValue)||minimumValue<0||minimumValue>100000)return toast('Informe um valor mínimo entre R$ 0,00 e R$ 100.000,00.');
  if(!profileName)return toast('Não foi possível carregar o nome da conta. Saia e entre novamente.');
  if(!validShopContact(contact))return toast('Informe um número de WhatsApp válido com DDD.');
  if(bio.length>600)return toast('O texto do anúncio pode ter até 600 caracteres.');
  const button=$('[data-shop="save-profile"]');
  if(button){button.disabled=true;button.textContent='Salvando…'}
  try{
    const foto=SHOP.pendingPhoto||p.foto||'';
    if(typeof foto!=='string'||foto.length>400000)throw new Error('A foto é grande demais. Reduza a imagem ou remova-a antes de salvar.');
    const val={nome:profileName,contato:contact,aceitaTroca:trade,minimoCompra:Math.round(minimumValue*100),apresentacao:bio,foto,destaques:[],ativo:true,atualizado:F.serverTimestamp()};
    if(staticShopMode())await saveShopPending(p.uid,val,SHOP.offers,SHOP.wantedCards);else await F.setDoc(F.doc(db,'lojas',p.uid),val);
    SHOP.profile={...val,uid:p.uid};SHOP.profiles=SHOP.profiles.map(profile=>profile.uid===p.uid?SHOP.profile:profile);SHOP.directoryRows=SHOP.directoryRows.map(row=>row.p.uid===p.uid?{...row,p:SHOP.profile}:row);SHOP.pendingPhoto='';toast('Perfil atualizado.');
    try{drawShopSeller()}catch(renderErr){console.error('Perfil salvo, mas a tela não atualizou:',renderErr)}
  }catch(err){
    console.error('Falha ao salvar perfil da Loja:',err,err?.stack);
    toast(err?.code==='permission-denied'?'O Firebase recusou a gravação. Confira se as regras da Loja foram publicadas.':`Não foi possível salvar (${err?.code||'erro'}): ${err?.message||'erro desconhecido'}`);
  }finally{
    if(button?.isConnected){button.disabled=false;button.textContent='Salvar perfil'}
  }
}
async function addShopOffer(){
  const p=SHOP.profile,codes=[...new Set(SHOP.pickedCodes)];if(!p||!(S.admin||S.user?.uid===p.uid)||!codes.length)return toast('Pesquise e selecione uma ou mais cartas primeiro.');
  const priceText=String($('#spPrice')?.value||'').trim(),price=Number(priceText.replace(',','.')),qty=Number($('#spQty')?.value);if(!priceText||!Number.isFinite(price)||price<0||price>1000000||!Number.isInteger(qty)||qty<1||qty>999)return toast('Confira o preço e a quantidade.');
  if(codes.length>450)return toast('Selecione até 450 cartas por vez.');
  try{const values=codes.map(code=>({codigo:code,preco:Math.round(price*100),quantidade:qty,checklist:false})),next=SHOP.offers.filter(x=>!codes.includes(x.codigo)).concat(values);if(staticShopMode())await saveShopPending(p.uid,SHOP.profile,next,SHOP.wantedCards);else{const batch=F.writeBatch(db);values.forEach(val=>batch.set(F.doc(db,'lojas',p.uid,'ofertas',id(val.codigo)),val));await batch.commit()}SHOP.offers=next;cacheShopOffers(p.uid,SHOP.offers);SHOP.pickedCodes=[];drawShopSeller();toast(`${codes.length} carta${codes.length===1?'':'s'} adicionada${codes.length===1?'':'s'} à venda.`)}
  catch(err){console.error('Falha ao adicionar cartas na Loja:',err);toast(err?.code==='permission-denied'?'O Firebase bloqueou a gravação das cartas. Confira as regras publicadas.':'Não foi possível adicionar as cartas.')}
}
async function syncShopOfferPrices(){
  const p=SHOP.profile;if(!p||!(S.admin||S.user?.uid===p.uid)||!SHOP.offers.length)return toast('Não há cartas anunciadas para sincronizar.');
  if(!confirm('Atualizar os preços das cartas anunciadas com os valores atuais da aba Boxes? Os preços manuais serão substituídos; cartas sem preço cadastrado ficarão como estão.'))return;
  const button=$('[data-shop="sync-box-prices"]');if(button){button.disabled=true;button.textContent='Sincronizando…'}
  let stage='carregando preços do catálogo';
  try{
    const codes=[...new Set(SHOP.offers.map(o=>fx(o.codigo)).filter(code=>cards.has(code)))];
    await loadCardPrices(codes,false);
    const updates=[];
    for(const offer of SHOP.offers){const code=fx(offer.codigo),card=cards.get(code);if(!card)continue;const catalogPrice=price(card);if(typeof catalogPrice!=='number'||!Number.isFinite(catalogPrice)||catalogPrice<=0)continue;const cents=Math.round(catalogPrice*100);if(cents!==Number(offer.preco))updates.push({...offer,codigo:code,preco:cents})}
    if(!updates.length){toast('Nenhum preço precisa ser atualizado. Cartas sem preço no catálogo foram mantidas.');return}
    stage='salvando os preços sincronizados';
    if(staticShopMode()){const byCode=new Map(updates.map(offer=>[offer.codigo,offer])),next=SHOP.offers.map(offer=>byCode.get(fx(offer.codigo))||offer);await saveShopPending(p.uid,SHOP.profile,next,SHOP.wantedCards)}else for(let i=0;i<updates.length;i+=450){const batch=F.writeBatch(db);updates.slice(i,i+450).forEach(offer=>batch.set(F.doc(db,'lojas',p.uid,'ofertas',id(offer.codigo)),offer));await batch.commit()}
    const byCode=new Map(updates.map(offer=>[offer.codigo,offer]));SHOP.offers=SHOP.offers.map(offer=>byCode.get(fx(offer.codigo))||offer);cacheShopOffers(p.uid,SHOP.offers);drawShopSeller();toast(`${updates.length} preço${updates.length===1?'':'s'} atualizado${updates.length===1?'':'s'} com os valores da aba Boxes.`)
  }catch(error){console.error(`Falha ao sincronizar preços da Loja durante ${stage}:`,error);toast(error?.code==='permission-denied'?'O Firebase bloqueou a atualização. Confira as regras publicadas.':'Não foi possível sincronizar os preços.')}
  finally{if(button?.isConnected){button.disabled=false;button.textContent='Sincronizar preços da aba Boxes'}}
}
async function syncChecklistOffers(){
  const p=SHOP.profile;if(!p||!(S.admin||S.user?.uid===p.uid))return;
  const button=$('[data-shop="sync-checklist"]');if(button){button.disabled=true;button.textContent='Sincronizando…'}
  let stage='lendo checklist';
  try{
    const collectionSnap=await F.getDoc(F.doc(db,'colecoes',p.uid));
    const current=new Map((staticShopMode()?SHOP.offers:(await F.getDocs(F.collection(db,'lojas',p.uid,'ofertas'))).docs.map(d=>d.data())).map(offer=>[fx(offer.codigo),offer]));
    const owned=collectionSnap.data()?.q||{};
    const duplicates=new Map();
    for(const [rawCode,rawCount] of Object.entries(owned)){
      const cardCode=fx(rawCode),ownedCount=Number(rawCount);
      if(cards.has(cardCode)&&Number.isInteger(ownedCount)&&ownedCount>1)duplicates.set(cardCode,Math.min(999,ownedCount-1));
    }
    await loadCardPrices(duplicates.keys(),false);
    const writes=[],next=new Map(current);let linked=0,retired=0;
    for(const [cardCode,extraCount] of duplicates){
      const old=current.get(cardCode),suggestedPrice=price(cards.get(cardCode)),offer={codigo:cardCode,preco:Number(old?.preco)>0?old.preco:Math.round((suggestedPrice??0)*100),quantidade:extraCount,checklist:true};
      writes.push(offer);next.set(cardCode,offer);linked++;
    }
    for(const [cardCode,old] of current){
      if(old.checklist===true&&!duplicates.has(cardCode)&&Number(old.quantidade)!==0){
        const offer={...old,codigo:cardCode,quantidade:0,checklist:true};writes.push(offer);next.set(cardCode,offer);retired++;
      }
    }
    stage='salvando quantidades nos anúncios';
    if(staticShopMode())await saveShopPending(p.uid,SHOP.profile,[...next.values()],SHOP.wantedCards);else for(let i=0;i<writes.length;i+=450){const batch=F.writeBatch(db);writes.slice(i,i+450).forEach(offer=>batch.set(F.doc(db,'lojas',p.uid,'ofertas',id(offer.codigo)),offer));await batch.commit()}
    SHOP.offers=[...next.values()];cacheShopOffers(p.uid,SHOP.offers);drawShopSeller();
    toast(linked?`${linked} carta${linked===1?'':'s'} sincronizada${linked===1?'':'s'} com os preços sugeridos da aba Boxes; você pode editá-los.${retired?` ${retired} sem repetidas foram pausadas.`:''}`:'Nenhuma repetida encontrada no checklist.');
  }catch(err){console.error(`Falha ao sincronizar repetidas do checklist durante ${stage}:`,err);toast(err?.code==='permission-denied'?'O Firebase recusou. Publique as regras atualizadas de firestore.rules no console do Firebase.':`Falha ao ${stage} (${err?.code||'erro'}): ${err?.message||'Confira sua conexão e tente novamente.'}`)}
  finally{if(button?.isConnected){button.disabled=false;button.textContent='Sincronizar repetidas do checklist'}}
}
async function saveShopOffer(code){
  const p=SHOP.profile;if(!p||!(S.admin||S.user?.uid===p.uid))return;
  const current=SHOP.offers.find(x=>x.codigo===code),linked=current?.checklist===true,priceText=String($(`[data-offer-price="${CSS.escape(code)}"]`)?.value||'').trim(),price=Number(priceText.replace(',','.')),qty=linked?current.quantidade:Number($(`[data-offer-qty="${CSS.escape(code)}"]`)?.value);if(!priceText||!Number.isFinite(price)||price<0||price>1000000||!Number.isInteger(qty)||qty<(linked?0:1)||qty>999)return toast('Confira o preço e a quantidade.');
  try{const val={codigo:code,preco:Math.round(price*100),quantidade:qty,checklist:linked};const next=SHOP.offers.map(x=>x.codigo===code?val:x);if(staticShopMode())await saveShopPending(p.uid,SHOP.profile,next,SHOP.wantedCards);else await F.setDoc(F.doc(db,'lojas',p.uid,'ofertas',id(code)),val);SHOP.offers=next;cacheShopOffers(p.uid,SHOP.offers);drawShopSeller();toast('Anúncio atualizado.')}
  catch(err){console.error('Falha ao atualizar carta na Loja:',err);toast(err?.code==='permission-denied'?'O Firebase bloqueou a atualização. Confira as regras publicadas.':'Não foi possível atualizar a carta.')}
}
async function saveAllShopChanges(){
  const p=SHOP.profile;if(!p||!(S.admin||S.user?.uid===p.uid))return;
  const button=$('[data-shop="save-all"]'),profileName=String((S.user?.uid===p.uid?S.user?.nome:p.nome)||'').trim().slice(0,40),contact=$('#spContact')?.value.trim()||'',bio=$('#spBio')?.value.trim()||'',trade=$('#spTrade')?.value==='yes';
  if(!profileName)return toast('Não foi possível carregar o nome da conta. Saia e entre novamente.');
  if(!validShopContact(contact))return toast('Informe um número de WhatsApp válido com DDD.');
  if(bio.length>600)return toast('O texto do anúncio pode ter até 600 caracteres.');
  const photo=SHOP.pendingPhoto||p.foto||'';if(typeof photo!=='string'||photo.length>400000)return toast('A foto é grande demais. Reduza a imagem ou remova-a antes de salvar.');
  const values=[];
  for(const offer of SHOP.offers){
    const priceInput=$(`[data-offer-price="${CSS.escape(offer.codigo)}"]`),qtyInput=$(`[data-offer-qty="${CSS.escape(offer.codigo)}"]`),text=String(priceInput?.value??'').trim();
    const price=text?Number(text.replace(',','.')):Number(offer.preco||0),linked=offer.checklist===true,quantity=linked?Number(offer.quantidade):Number(qtyInput?.value);
    if(!Number.isFinite(price)||price<0||price>1000000||!Number.isInteger(quantity)||quantity<(linked?0:1)||quantity>999)return toast(`Confira o preço e a quantidade da carta ${offer.codigo}.`);
    values.push({codigo:offer.codigo,preco:Math.round(price*100),quantidade:quantity,checklist:linked});
  }
  if(button){button.disabled=true;button.textContent='Salvando tudo…'}
  let stage='perfil';
  try{
    const profile={nome:profileName,contato:contact,aceitaTroca:trade,apresentacao:bio,foto:photo,destaques:[],ativo:true,atualizado:F.serverTimestamp()};
    const refs=[{ref:F.doc(db,'lojas',p.uid),value:profile},...values.map(value=>({ref:F.doc(db,'lojas',p.uid,'ofertas',id(value.codigo)),value}))];
    if(staticShopMode())await saveShopPending(p.uid,profile,values,SHOP.wantedCards);else for(let i=0;i<refs.length;i+=450){stage=i===0?'perfil e cartas':'cartas restantes';const batch=F.writeBatch(db);refs.slice(i,i+450).forEach(item=>batch.set(item.ref,item.value));await batch.commit()}
    SHOP.profile={...profile,uid:p.uid};SHOP.pendingPhoto='';SHOP.offers=values;cacheShopOffers(p.uid,values);drawShopSeller();
    const drafts=values.filter(value=>value.preco===0||value.quantidade===0).length;
    toast(drafts?`Alterações salvas. ${drafts} carta${drafts===1?'':'s'} sem preço ou estoque disponível segue${drafts===1?'':'m'} oculta${drafts===1?'':'s'} dos compradores.`:'Perfil e cartas salvos.');
  }catch(err){console.error(`Falha ao salvar tudo (${stage}):`,err);toast(err?.code==='permission-denied'?'O Firebase recusou a gravação. Publique as regras atualizadas de firestore.rules.':`Não foi possível salvar ${stage} (${err?.code||'erro'}): ${err?.message||'Tente novamente.'}`)}
  finally{if(button?.isConnected){button.disabled=false;button.textContent='Salvar tudo'}}
}
async function removeShopOffer(code){
  const p=SHOP.profile;if(!p||!(S.admin||S.user?.uid===p.uid))return;
  const adminRemoving=S.admin&&S.user?.uid!==p.uid;
  if(adminRemoving&&!confirm(`Excluir ${code} do anúncio de ${p.nome}?`))return;
  try{
    const next=SHOP.offers.filter(x=>x.codigo!==code);if(staticShopMode())await saveShopPending(p.uid,SHOP.profile,next,SHOP.wantedCards);else await F.deleteDoc(F.doc(db,'lojas',p.uid,'ofertas',id(code)));
    SHOP.offers=next;cacheShopOffers(p.uid,SHOP.offers);drawShopSeller();toast('Carta removida do anúncio.')
  }
  catch(err){console.error('Falha ao remover carta da Loja:',err);toast(err?.code==='permission-denied'?'O Firebase bloqueou a remoção. Confira as regras publicadas.':'Não foi possível remover a carta.')}
}
async function deleteShopDocuments(refs){
  for(let i=0;i<refs.length;i+=450){const batch=F.writeBatch(db);refs.slice(i,i+450).forEach(ref=>batch.delete(ref));await batch.commit()}
}
async function adminDeleteShop(uid){
  if(!S.admin||!uid)return;
  const seller=SHOP.profiles.find(p=>p.uid===uid)||SHOP.profile;
  if(!seller||!confirm(`Excluir a loja de ${seller.nome} e todos os itens anunciados?`))return;
  if(staticShopMode()){try{const [userDoc,requestDoc]=await Promise.all([F.getDoc(F.doc(db,'usuarios',uid)),F.getDoc(F.doc(db,'solicitacoes_loja',uid))]);const batch=F.writeBatch(db);batch.set(F.doc(db,'loja_pendentes',uid),{uid,deleted:true,profile:{},offers:[],wanted:[],updatedAt:Date.now()});if(userDoc.exists())batch.update(F.doc(db,'usuarios',uid),{loja:false});if(requestDoc.exists())batch.update(F.doc(db,'solicitacoes_loja',uid),{status:'removida',revisado:F.serverTimestamp()});await batch.commit();shopPendingSummaryAt=0;SHOP.profiles=SHOP.profiles.filter(p=>p.uid!==uid);SHOP.directoryRows=SHOP.directoryRows.filter(row=>row.p.uid!==uid);if(SHOP.sellerId===uid){SHOP.page='list';SHOP.sellerId='';SHOP.manage=false;SHOP.profile=null;SHOP.offers=[];SHOP.wantedCards=[]}toast('Exclusão da Loja pendente de publicação.');await drawStore()}catch(error){console.error('Falha ao excluir loja:',error);toast('Não foi possível registrar a exclusão pendente.')}return}
  try{
    const [offers,wanted]=await Promise.all([F.getDocs(F.collection(db,'lojas',uid,'ofertas')),F.getDocs(F.collection(db,'lojas',uid,'quer'))]);
    const refs=[...offers.docs,...wanted.docs].map(d=>d.ref);await deleteShopDocuments(refs);
    const userRef=F.doc(db,'usuarios',uid),requestRef=F.doc(db,'solicitacoes_loja',uid),[userDoc,requestDoc]=await Promise.all([F.getDoc(userRef),F.getDoc(requestRef)]);
    const batch=F.writeBatch(db);
    batch.delete(F.doc(db,'lojas',uid));if(userDoc.exists())batch.update(userRef,{loja:false});if(requestDoc.exists())batch.update(requestRef,{status:'removida',revisado:F.serverTimestamp()});
    await batch.commit();
    SHOP.profiles=SHOP.profiles.filter(p=>p.uid!==uid);delete SHOP.profileOffers[uid];delete SHOP.profileOfferTimes[uid];delete SHOP.wantedLists[uid];delete SHOP.wantedTimes[uid];SHOP.directoryFetchedAt=0;SHOP.directoryRows=SHOP.directoryRows.filter(x=>x.p.uid!==uid);
    if(SHOP.sellerId===uid){SHOP.page='list';SHOP.sellerId='';SHOP.manage=false;SHOP.profile=null;SHOP.offers=[];SHOP.wantedCards=[]}
    toast('Loja excluída.');await drawStore();
  }catch(err){console.error('Falha ao excluir loja:',err);toast(err?.code==='permission-denied'?'O Firebase bloqueou a exclusão. Confira as regras publicadas.':'Não foi possível excluir a loja.')}
}
function changeShopQuantity(code,delta){
  const isHave=SHOP.mode==='Troca'&&SHOP.step==='trade-have',selection=isHave?SHOP.have:SHOP.mode==='Troca'?SHOP.want:SHOP.cart;
  const current=Number(selection[code]||0),max=isHave?999:(SHOP.offers.find(o=>o.codigo===code)?.quantidade||0),next=Math.max(0,Math.min(max,current+delta));
  if(next===current)return;
  if(next)selection[code]=next;else delete selection[code];
  if(SHOP.mode==='Venda')drawShopSeller();else renderShopResults();
}
async function addShopWanted(){
  const p=SHOP.profile,codes=[...new Set(SHOP.pickedCodes)];if(!p||!(S.admin||S.user?.uid===p.uid)||!codes.length)return toast('Pesquise e selecione uma ou mais cartas primeiro.');
  if(codes.length>450)return toast('Selecione até 450 cartas por vez.');
  try{const next=SHOP.wantedCards.filter(c=>!codes.includes(c.codigo)).concat(codes.map(codigo=>({codigo})));if(staticShopMode())await saveShopPending(p.uid,SHOP.profile,SHOP.offers,next);else{const batch=F.writeBatch(db);codes.forEach(code=>batch.set(F.doc(db,'lojas',p.uid,'quer',id(code)),{codigo:code}));await batch.commit()}SHOP.wantedCards=next;cacheShopWanted(p.uid,SHOP.wantedCards);SHOP.pickedCodes=[];drawShopSeller();toast(`${codes.length} carta${codes.length===1?'':'s'} adicionada${codes.length===1?'':'s'} à lista de trocas.`)}
  catch(err){console.error('Falha ao adicionar cartas procuradas na Loja:',err);toast(err?.code==='permission-denied'?'O Firebase bloqueou a alteração. Confira as regras publicadas.':'Não foi possível adicionar as cartas.')}
}
async function syncWishlistToShopWanted(){
  const p=SHOP.profile;if(!p||S.user?.uid!==p.uid)return;
  const button=$('[data-shop="sync-wishlist"]');if(button){button.disabled=true;button.textContent='Sincronizando…'}
  try{
    const wishlist=await F.getDocs(F.collection(db,'usuarios',p.uid,'desejos'));
    const wishlistCodes=new Set(wishlist.docs.map(doc=>fx(doc.data()?.code||doc.id)).filter(code=>cards.has(code))),entries=(staticShopMode()?SHOP.wantedCards.map(data=>({code:fx(data.codigo),data,ref:null})):(await F.getDocs(F.collection(db,'lojas',p.uid,'quer'))).docs.map(doc=>({code:fx(doc.data()?.codigo||doc.id),data:doc.data(),ref:doc.ref}))),current=new Map(entries.map(item=>[item.code,item])),next=new Map(current);let added=0,removed=0;
    const operations=[];
    for(const item of entries){if(item.data.wishlist===true&&!wishlistCodes.has(item.code)){operations.push({type:'delete',ref:item.ref});next.delete(item.code);removed++}}
    for(const code of wishlistCodes){
      const old=next.get(code);
      if(old)continue; // Keep manually selected cards independent from the Wishlist.
      const ref=staticShopMode()?null:F.doc(db,'lojas',p.uid,'quer',id(code));operations.push({type:'set',ref,value:{codigo:code,wishlist:true}});next.set(code,{codigo:code,wishlist:true});added++;
    }
    if(staticShopMode())await saveShopPending(p.uid,SHOP.profile,SHOP.offers,[...next.values()]);else for(let i=0;i<operations.length;i+=450){const batch=F.writeBatch(db);operations.slice(i,i+450).forEach(op=>op.type==='delete'?batch.delete(op.ref):batch.set(op.ref,op.value));await batch.commit()}
    SHOP.wantedCards=[...next.values()];cacheShopWanted(p.uid,SHOP.wantedCards);drawShopSeller();
    toast(added||removed?`${added} adicionada${added===1?'':'s'} da Wishlist e ${removed} removida${removed===1?'':'s'} da lista de trocas.`:'A lista de trocas já está sincronizada com sua Wishlist.');
  }catch(err){console.error('Falha ao sincronizar Wishlist com as trocas:',err);toast(err?.code==='permission-denied'?'O Firebase bloqueou o acesso à Wishlist ou a gravação. Confira as regras publicadas.':`Não foi possível sincronizar a Wishlist (${err?.code||'erro'}).`)}
  finally{if(button?.isConnected){button.disabled=false;button.textContent='Sincronizar Wishlist'}}
}
async function removeShopWanted(code){const p=SHOP.profile;if(!p||!(S.admin||S.user?.uid===p.uid))return;try{const next=SHOP.wantedCards.filter(c=>c.codigo!==code);if(staticShopMode())await saveShopPending(p.uid,SHOP.profile,SHOP.offers,next);else await F.deleteDoc(F.doc(db,'lojas',p.uid,'quer',id(code)));SHOP.wantedCards=next;cacheShopWanted(p.uid,SHOP.wantedCards);drawShopSeller()}catch(err){console.error('Falha ao remover carta procurada na Loja:',err);toast(err?.code==='permission-denied'?'O Firebase bloqueou a remoção. Confira as regras publicadas.':'Não foi possível remover a carta.')}}
function filterShopManagerRows(input){const group=input.dataset.shopManagerFilter,query=norm(input.value.trim());SHOP[group==='offers'?'offerSearch':'wantedSearch']=input.value;const panel=input.closest('[data-shop-manager-panel]');let visible=0;panel.querySelectorAll('[data-shop-manager-row]').forEach(row=>{const match=!query||row.dataset.shopManagerSearch.includes(query);row.hidden=!match;if(match)visible++});const empty=panel.querySelector('[data-shop-filter-empty]');if(empty)empty.hidden=!query||visible>0}
function shopInput(e){
  if(e.target.matches('[data-shop-manager-filter]'))filterShopManagerRows(e.target);
  if(e.target.matches('[data-shop-search]')){SHOP.q=e.target.value;renderShopResults()}
  if(e.target.matches('[data-shop-seller-search]')){SHOP.sellerQuery=e.target.value;clearTimeout(shopDirectorySearchTimer);shopDirectorySearchTimer=setTimeout(renderShopDirectory,300)}
  if(e.target.matches('[data-shop-code-search]'))renderShopCodeSuggestions(e.target.value);
}
function shopKeydown(e){
  if(e.key!=='Enter'||!e.target.matches('[data-offer-price]'))return;
  e.preventDefault();
  saveShopOffer(e.target.dataset.offerPrice);
}
function shopChange(e){
  if(e.target.matches('[data-shop-box]')){SHOP.box=e.target.value;SHOP.rarity='';const r=e.target.parentElement.querySelector('[data-shop-rarity]');if(r)r.innerHTML=`<option value="">Todas as raridades</option>${rarsOf(SHOP.box).map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}`;renderShopResults()}
  if(e.target.matches('[data-shop-rarity]')){SHOP.rarity=e.target.value;renderShopResults()}
  if(e.target.matches('[data-shop-photo]'))shopPhoto(e.target.files?.[0]);
}
async function shopClick(e){
  const b=e.target.closest('[data-shop]');if(!b)return;const act=b.dataset.shop,code=b.dataset.code;
  if(act==='account')return go('conta');
  if(act==='manager-toggle'){const group=b.dataset.group,state=group==='offers'?'offersOpen':'wantedOpen',panel=$(`[data-shop-manager-panel="${group}"]`);if(!panel)return;SHOP[state]=panel.hidden;panel.hidden=!panel.hidden;b.setAttribute('aria-expanded',String(!panel.hidden));b.querySelector('[data-shop-fold-icon]').textContent=panel.hidden?'＋':'−';return}
  if(act==='reorder-seller')return reorderShopSeller(b.dataset.uid,Number(b.dataset.delta));
  if(act==='open')return openShopSeller(b.dataset.uid,false);
  if(act==='manage'){const uid=b.dataset.uid||SHOP.sellerId;if(SHOP.page==='seller'&&SHOP.sellerId===uid){SHOP.manage=!SHOP.manage;return drawShopSeller()}return openShopSeller(uid,true)}
  if(act==='back'){SHOP.page='list';SHOP.sellerId='';SHOP.manage=false;return drawStore()}
  if(act==='mode'){SHOP.mode=b.dataset.mode;SHOP.step=SHOP.mode==='Venda'?'select':'trade-have';SHOP.cart={};SHOP.have={};SHOP.want={};SHOP.q='';SHOP.box='';SHOP.rarity='';return drawShopSeller()}
  if(act==='cart'){if(!Object.values(SHOP.cart).some(n=>n>0))return;SHOP.step='cart';return drawShopSeller()}
  if(act==='continue'){SHOP.step='select';return drawShopSeller()}
  if(act==='cart-remove'){delete SHOP.cart[code];return drawShopSeller()}
  if(act==='add-qty'){
    return changeShopQuantity(code,1);
  }
  if(act==='qty-change')return changeShopQuantity(code,Number(b.dataset.delta)||0);
  if(act==='reserve'){
    const selected=Object.values(SHOP.cart).some(n=>n>0);if(!selected)return toast('Adicione pelo menos uma carta ao carrinho.');
    return contactShopSeller('Venda');
  }
  if(act==='trade-none'){SHOP.have={};SHOP.step='trade-want';SHOP.q='';SHOP.box='';SHOP.rarity='';return drawShopSeller()}
  if(act==='trade-next'){SHOP.step='trade-want';SHOP.q='';SHOP.box='';SHOP.rarity='';return drawShopSeller()}
  if(act==='trade-to-have'){SHOP.step='trade-have';return drawShopSeller()}
  if(act==='trade-back'){SHOP.step='trade-want';return drawShopSeller()}
  if(act==='trade-review'){SHOP.step='trade-review';return drawShopSeller()}
  if(act==='trade-confirm'){
    if(!Object.values(SHOP.want).some(n=>n>0))return toast('Selecione ao menos uma carta que deseja.');
    SHOP.cart=SHOP.want;const pending=contactShopSeller('Troca');SHOP.cart={};return pending;
  }
  if(act==='contact')return contactShopSeller('Contato',b.dataset.uid);
  if(act==='pick-code'){const i=SHOP.pickedCodes.indexOf(code);if(i>=0)SHOP.pickedCodes.splice(i,1);else if(SHOP.pickedCodes.length<450)SHOP.pickedCodes.push(code);else return toast('Selecione até 450 cartas por vez.');const input=$('[data-shop-code-search]');renderShopCodeSuggestions(input?.value||'');const selected=$('#shopSelectedCodes');if(selected)selected.innerHTML=shopSelectedMarkup();return}
  if(act==='save-profile')return saveShopProfile();
  if(act==='admin-delete-shop')return adminDeleteShop(b.dataset.uid);
  if(act==='add-offer')return addShopOffer();
  if(act==='sync-checklist')return syncChecklistOffers();
  if(act==='sync-box-prices')return syncShopOfferPrices();
  if(act==='save-offer')return saveShopOffer(code);
  if(act==='save-all')return saveAllShopChanges();
  if(act==='remove-offer')return removeShopOffer(code);
  if(act==='add-wanted')return addShopWanted();
  if(act==='sync-wishlist')return syncWishlistToShopWanted();
  if(act==='remove-wanted')return removeShopWanted(code);
}
const QA_LIST_TTL=5*60*1000,QA_ANSWER_TTL=5*60*1000;
let questionListCache=null,questionListCacheAt=0,questionListCacheKey='',questionListPending=null,questionListPendingKey='';
const questionAnswerCache=new Map(),questionCacheKey=id=>`${S.user?.uid||'anon'}:${id}`;
async function loadQuestionList(force=false){const key=`${S.user?.uid||'anon'}:${S.admin?'admin':'user'}`;if(!force&&questionListCache&&questionListCacheKey===key&&Date.now()-questionListCacheAt<QA_LIST_TTL)return questionListCache;if(questionListPending&&questionListPendingKey===key)return questionListPending;const col=F.collection(db,'perguntas'),query=S.admin?F.query(col,F.orderBy('t','desc'),F.limit(50)):F.query(col,F.where('uid','==',S.user.uid));const task=F.getDocs(query);questionListPending=task;questionListPendingKey=key;try{const snap=await task;if(S.user?.uid===key.split(':')[0]&&S.admin===(key.endsWith(':admin'))){questionListCache=snap;questionListCacheAt=Date.now();questionListCacheKey=key}return snap}finally{if(questionListPending===task){questionListPending=null;questionListPendingKey=''}}}
async function apagarPergunta(b){
  if(!confirm('Apagar esta pergunta e todas as respostas?'))return;
  try{const id=b.dataset.id,rs=await F.getDocs(F.collection(db,'perguntas',id,'respostas'));
    await Promise.all(rs.docs.map(r=>F.deleteDoc(r.ref)));await F.deleteDoc(F.doc(db,'perguntas',id));questionListCache=null;questionListCacheKey='';questionAnswerCache.delete(questionCacheKey(id));toast('Pergunta apagada.');qa(true)}
  catch(err){console.error(err);toast('Não foi possível apagar.')}
}

/* perguntas: 1 por hora (conferido pelas regras); respostas sem limite */
async function qa(force=false){
  const el=$('#qa');if(!S.user){el.innerHTML='<p>Conectando…</p>';return}
  const s=await loadQuestionList(force),questionDocs=S.admin?s.docs:[...s.docs].sort((a,b)=>(b.data().t?.toMillis?.()||0)-(a.data().t?.toMillis?.()||0));
  el.innerHTML=`<div class="question-layout">
    <section class="question-compose-card"><span class="question-kicker">Espaço da comunidade</span><h3>Tem uma dúvida?</h3><p class="question-intro">${S.admin?'Você pode ver e responder todas as perguntas.':'Suas perguntas ficam visíveis para você e para os administradores.'}</p>
      ${S.user.anon?`<input class="control question-name" id="qnome" maxlength="40" placeholder="Seu nome (opcional)" value="${esc(S.nome||'')}">`:''}
      <form class="question-form" id="ask"><textarea class="control" maxlength="1500" required placeholder="Escreva sua pergunta..."></textarea><button class="primary-button">Publicar pergunta</button><p class="question-help">Você pode enviar uma pergunta por hora.</p></form>
    </section>
    <section class="question-list"><div class="question-list-head"><div><span class="question-kicker">${S.admin?'Moderação':'Seu histórico'}</span><h3>${S.admin?'Todas as perguntas':'Suas perguntas'}</h3><p class="question-intro">Pesquise pelo assunto, personagem ou autor.</p></div><span class="question-count" id="questionCount">${s.size}</span></div>
      <label class="question-search"><span aria-hidden="true">⌕</span><input class="control" id="questionSearch" type="search" placeholder="Buscar perguntas..." autocomplete="off"></label>
      <p class="question-no-results" id="questionNoResults" hidden>Nenhuma pergunta encontrada. Tente outro termo.</p>
      <div class="question-rows" id="questionRows">${questionDocs.map(d=>{const data=d.data(),search=norm(`${data.nome||''} ${data.texto||''}`);return `<article class="question-row" data-search="${esc(search)}"><div class="question-author"><span class="question-avatar" aria-hidden="true">${esc((data.nome||'A').slice(0,1).toUpperCase())}</span><h4>${esc(data.nome)}${data.adm?' <span class="question-admin">admin</span>':''}</h4></div><p class="question-text">${esc(data.texto)}</p><div class="question-actions"><button type="button" data-q="${d.id}" aria-expanded="false" aria-controls="thread-${d.id}">Ver respostas${S.admin?' e responder':''}</button>${S.admin?`<button type="button" class="question-delete" data-act="del" data-id="${d.id}">Apagar</button>`:''}</div><div class="thread-content" id="thread-${d.id}"></div></article>`}).join('')}</div>
    </section>
  </div>`;
  if($('#qnome'))$('#qnome').oninput=e=>S.nome=e.target.value;
  $('#questionSearch').oninput=e=>{const q=norm(e.target.value.trim());let visible=0;el.querySelectorAll('.question-row').forEach(row=>{const match=!q||row.dataset.search.includes(q);row.hidden=!match;if(match)visible++});$('#questionNoResults').hidden=visible>0;$('#questionCount').textContent=q?`${visible}/${s.size}`:String(s.size)};
  const msg=texto=>({texto,adm:S.admin,nome:S.user.anon?(S.nome?.trim()||'Anônimo'):S.user.nome,uid:S.user.uid,t:F.serverTimestamp()});
  $('#ask').onsubmit=async e=>{e.preventDefault();const w=F.writeBatch(db);w.set(F.doc(F.collection(db,'perguntas')),msg(e.target[0].value.trim()));w.set(F.doc(db,'limites',S.user.uid),{t:F.serverTimestamp()});
    try{await w.commit();questionListCache=null;await qa(true)}catch{toast('Você já perguntou na última hora.')}};
  el.querySelectorAll('[data-q]').forEach(b=>{
    async function open(force=false){
    const box=b.closest('.question-row').querySelector('.thread-content');
    if(!force&&box.dataset.loaded==='true'){box.replaceChildren();box.dataset.loaded='false';b.textContent=`Ver respostas${S.admin?' e responder':''}`;b.setAttribute('aria-expanded','false');return}
    const col=F.collection(db,'perguntas',b.dataset.q,'respostas'),cacheKey=questionCacheKey(b.dataset.q);b.disabled=true;
    try{let answers=questionAnswerCache.get(cacheKey);if(force||!answers||Date.now()-answers.at>=QA_ANSWER_TTL){const r=await F.getDocs(F.query(col,F.orderBy('t')));answers={at:Date.now(),items:r.docs.map(d=>d.data())};questionAnswerCache.set(cacheKey,answers)}
      box.innerHTML=answers.items.map(d=>`<div class="thread-entry"><b>${esc(d.nome)}${d.adm?' · admin':''}</b>: ${esc(d.texto)}</div>`).join('')+(S.admin?'<form><input class="control" required maxlength="1500" placeholder="Escreva uma resposta"><button type="submit" class="soft-button">Responder</button></form>':'');
      box.dataset.loaded='true';b.textContent='⌃ Ocultar respostas';b.setAttribute('aria-expanded','true');
      const replyForm=box.querySelector('form');if(replyForm)replyForm.onsubmit=async e=>{e.preventDefault();const input=e.target.querySelector('input');if(!input.value.trim())return;const submit=e.target.querySelector('button');submit.disabled=true;try{await F.addDoc(col,msg(input.value.trim()));await open(true)}catch(err){console.error(err);submit.disabled=false;toast('Não foi possível enviar a resposta.')}}
    }catch(err){console.error(err);toast('Não foi possível carregar as respostas.')}finally{b.disabled=false}
    }
    b.onclick=()=>open();
  });
}

/* ===== edição de textos e informações pelo admin (salvo no Firestore, em meta/textos e meta/boxes) ===== */
document.head.append(Object.assign(document.createElement('style'),{textContent:
`.blocos:not(:empty){margin-bottom:18px}.bloco{margin:0 0 12px;padding:18px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface)}
.bloco h3{margin:0 0 4px;font-size:17px}.bloco p{margin:6px 0 0;color:var(--ink);font-size:14px;line-height:1.65;white-space:pre-wrap}
.bloco-tools{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.bloco-tools .soft-button{width:auto;margin:0;padding:6px 10px;font-size:12px}`}));
const saveTxt=o=>F.setDoc(F.doc(db,'meta','textos'),o,{merge:true});
const statics=()=>[...document.querySelectorAll('.page')].flatMap(p=>[...p.querySelectorAll('.page-heading h2,.page-heading p,.empty-state h3,.empty-state p,#boxDetail > h3')].map((el,i)=>({el,key:`${p.id}_${el.tagName.toLowerCase()}${i}`})));
function drawTexts(){
  const ed=S.admin&&S.edit;
  document.querySelectorAll('nav .tab[data-page]:not(#accountTab)').forEach(t=>{if(t.dataset.def==null)t.dataset.def=t.textContent;t.textContent=S.txt['tab_'+t.dataset.page]||t.dataset.def});
  const ft=document.querySelector('footer');
  if(ft){const tn=[...ft.childNodes].find(n=>n.nodeType==3);
    if(tn){if(ft.dataset.def==null)ft.dataset.def=tn.textContent.trim();tn.textContent=(S.txt.rodape??ft.dataset.def)+' '}
    const a=ft.querySelector('a');
    if(a){if(a.dataset.def==null){a.dataset.def=a.textContent;a.dataset.url=a.getAttribute('href')}
      const lt=S.txt.rodape_link??a.dataset.def,u=S.txt.rodape_url??a.dataset.url;
      a.textContent=lt;a.href=/^https?:\/\//i.test(u)?u:a.dataset.url;a.hidden=!lt||!u}
    ft.querySelector('.foot-pen')?.remove();
    if(ed)ft.insertAdjacentHTML('beforeend',` <button class="soft-button foot-pen" data-act="rodapeedit" ${PEN}>✏️</button>`)}
  let tb=$('#tabsEdit');if(!tb){tb=document.createElement('button');tb.id='tabsEdit';tb.className='subtab';tb.dataset.act='tabsedit';tb.textContent='✏️ Editar nomes das abas';tb.style.cssText='margin:10px 0 0';document.querySelector('nav').after(tb)}
  tb.style.display=ed?'':'none';
  statics().forEach(({el,key})=>{
    if(el.dataset.def==null)el.dataset.def=el.textContent;
    el.dataset.key=key;
    const v=S.txt[key]??el.dataset.def;
    el.hidden=!v&&!ed;
    el.innerHTML=esc(v||(ed?'(texto vazio)':''))+(ed?' <button class="soft-button" data-act="txtedit" title="Editar texto" style="width:auto;margin:0 0 0 8px;padding:2px 8px;font-size:12px;vertical-align:middle">✏️</button>':'');
  });
}
function drawBlocks(){
  const ed=S.admin&&S.edit;
  document.querySelectorAll('.page').forEach(p=>{
    let c=p.querySelector(':scope > .blocos');
    if(!c){c=document.createElement('div');c.className='blocos';const h=p.querySelector(':scope > .page-heading');h?h.after(c):p.prepend(c)}
    const L=S.txt[p.id+'_blocos']||[], at=i=>`data-page="${p.id}" data-i="${i}"`;
    c.innerHTML=L.map((b,i)=>{const color=/^#[\da-f]{6}$/i.test(b.c||'')?b.c:'',style=[color?`color:${color}`:'',b.bold?'font-weight:700':'',b.italic?'font-style:italic':''].filter(Boolean).join(';');return `<article class="bloco">${b.t?`<h3${style?` style="${style}"`:''}>${esc(b.t)}</h3>`:''}<p${style?` style="${style}"`:''}>${esc(b.p)}</p>${ed?`<div class="bloco-tools"><button class="soft-button" data-act="blocoedit" ${at(i)}>✏️ Editar</button><button class="soft-button" data-act="blocomove" data-d="-1" ${at(i)}>↑</button><button class="soft-button" data-act="blocomove" data-d="1" ${at(i)}>↓</button><button class="soft-button danger" data-act="blocodel" ${at(i)}>🗑 Apagar</button></div>`:''}</article>`}).join('')
      +(ed?`<button class="subtab" data-act="blocoadd" data-page="${p.id}">➕ Adicionar texto</button>`:'');
  });
}
const GUIDE_DEFAULT={title:'Identifique sinais de falsificação',description:'Um guia visual para avaliar cartas, pacotes e boxes.',bannerColor:'#f4e7f2',textColor:'#26364a',columns:2};
const GUIDE_TYPES={titulo:'Título',texto:'Texto',imagem:'Imagem',link:'Link'};
const safeHex=x=>/^#[\da-f]{6}$/i.test(String(x||''))?String(x):'';
function guideRgb(value){
 const hex=safeHex(value);if(hex)return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const m=String(value||'').match(/rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)/i);return m?[Number(m[1]),Number(m[2]),Number(m[3])]:null;
}
function guideMix(color,themeColor,weight=.24){
 const a=guideRgb(color),b=guideRgb(themeColor);if(!a||!b)return color;
 return '#'+a.map((x,i)=>Math.round(x*weight+b[i]*(1-weight)).toString(16).padStart(2,'0')).join('');
}
function guideReadableColor(color,background){
 const fg=guideRgb(color),bg=guideRgb(background);if(!fg||!bg)return '';
 const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
 const [a,b]=[lum(fg),lum(bg)].sort((x,y)=>y-x);return (a+.05)/(b+.05)>=4.5?color:'';
}
function guideThemeColor(name){return getComputedStyle(document.documentElement).getPropertyValue(name).trim()}
function sanitizeGuideHTML(raw='',contrastBackground=''){
 const doc=new DOMParser().parseFromString(String(raw),'text/html');
 const sizes={1:10,2:12,3:14,4:16,5:20,6:26,7:32};
 const walk=n=>{
  if(n.nodeType===Node.TEXT_NODE)return esc(n.nodeValue||'');
  if(n.nodeType!==Node.ELEMENT_NODE)return '';
  const t=n.tagName.toLowerCase(),inside=[...n.childNodes].map(walk).join('');
  if(t==='br')return '<br>';
  if(['b','strong','i','em','u','s','strike','del','ul','ol','li','blockquote'].includes(t))return '<'+t+'>'+inside+'</'+t+'>';
  if(t==='p'||t==='div'||/^h[1-6]$/.test(t)){const tag=t==='div'?'p':t,align=['left','center','right','justify'].includes(n.style.textAlign)?n.style.textAlign:'';return '<'+tag+(align?' style="text-align:'+align+'"':'')+'>'+inside+'</'+tag+'>';}
  if(t==='span'||t==='font'){
   const color=safeHex(t==='font'?n.getAttribute('color'):n.style.color);
   const readableColor=contrastBackground?guideReadableColor(color,contrastBackground):color;
   const size=t==='font'?sizes[Number(n.getAttribute('size'))]:Math.max(10,Math.min(36,parseInt(n.style.fontSize,10)||0));
   const style=[readableColor?'color:'+readableColor:'',size?'font-size:'+size+'px':''].filter(Boolean).join(';');
   return style?'<span style="'+style+'">'+inside+'</span>':inside;
  }
  return inside;
 };
 return [...doc.body.childNodes].map(walk).join('').slice(0,12000);
}
function guideMarkup(html,plain='',contrastBackground=''){return sanitizeGuideHTML(html||esc(plain||''),contrastBackground)}
function validGuideLink(value){try{const u=new URL(String(value||''));return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}}
function drawGuide(){
 const el=$('#guideContent');if(!el)return;
 if(!el.dataset.bound){el.dataset.bound='1';el.addEventListener('click',guideClick)}
 const ed=S.admin&&S.edit,cfg=Object.assign({},GUIDE_DEFAULT,S.txt.autenticidade_config||{}),L=Array.isArray(S.txt.autenticidade_editor_blocks)?S.txt.autenticidade_editor_blocks:[];
 cfg.columns=Math.max(1,Math.min(4,Number(cfg.columns)||2));cfg.bannerColor=safeHex(cfg.bannerColor)||GUIDE_DEFAULT.bannerColor;cfg.textColor=safeHex(cfg.textColor)||GUIDE_DEFAULT.textColor;
 const toolbar=ed?'<div class="guide-admin-bar"><button class="soft-button" data-guide="settings">⚙️ Capa e layout</button><button class="primary-button" data-guide="add">➕ Adicionar bloco</button></div>':'';
 const bannerBg=guideMix(cfg.bannerColor,guideThemeColor('--accent-soft'),.24),bannerText=guideReadableColor(cfg.textColor,bannerBg)||'var(--ink)';
 const hero='<header class="guide-hero" style="background-color:'+bannerBg+';color:'+bannerText+'"><h2>'+esc(cfg.title||GUIDE_DEFAULT.title)+'</h2><p>'+esc(cfg.description||'')+'</p></header>';
 const blocks=L.map((b,i)=>{
  const span=Math.max(1,Math.min(cfg.columns,Number(b.span)||1)),blockBg=guideMix(safeHex(b.backgroundColor)||guideThemeColor('--surface'),guideThemeColor('--surface'),.24),blockText=guideReadableColor(safeHex(b.textColor),blockBg)||'var(--ink)',styles='color:'+blockText+';background-color:'+blockBg+';grid-column:span '+span;
  const title=b.title?'<h3>'+esc(b.title)+'</h3>':'',body=guideMarkup(b.html,b.body||'',blockBg);let inside='';
  if(b.type==='imagem')inside='<img data-guide-image="'+esc(b.imageKey||'')+'" alt="'+esc(b.alt||b.title||'Imagem do guia')+'" loading="lazy"><p class="guide-caption">'+esc(b.caption||'')+'</p>';
  else if(b.type==='link'){const url=validGuideLink(b.url);inside=title+'<div class="guide-rich-text">'+body+'</div>'+(url?'<a class="guide-link-button" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(b.label||'Abrir link')+'</a>':'')}
  else if(b.type==='titulo')inside='<h3>'+esc(b.title||'Título')+'</h3>'+(b.html?'<div>'+body+'</div>':(b.body?'<p>'+esc(b.body)+'</p>':''));
  else inside=title+'<div class="guide-rich-text">'+body+'</div>';
  const tools=ed?'<div class="guide-block-tools"><button class="soft-button" data-guide="edit" data-i="'+i+'">Editar</button><button class="soft-button" data-guide="move" data-i="'+i+'" data-d="-1" aria-label="Mover para cima">↑</button><button class="soft-button" data-guide="move" data-i="'+i+'" data-d="1" aria-label="Mover para baixo">↓</button><button class="soft-button danger" data-guide="delete" data-i="'+i+'">Apagar</button></div>':'';
  return '<article class="guide-block" style="'+styles+'">'+inside+tools+'</article>';
 }).join('');
 el.innerHTML=toolbar+hero+(blocks?'<div class="guide-grid" style="--guide-columns:'+cfg.columns+'">'+blocks+'</div>':'<div class="guide-empty">'+(ed?'Adicione blocos para montar o tutorial.':'O tutorial está sendo preparado.')+'</div>');
 if(el.closest('.page')?.classList.contains('active'))el.querySelectorAll('[data-guide-image]').forEach(async img=>{const key=img.dataset.guideImage;if(!key)return;try{const ck='guide:'+key;if(S.cache[ck]){img.src=S.cache[ck];return}const snap=await F.getDoc(F.doc(db,'imagens',key)),src=snap.data()?.img;if(src){S.cache[ck]=src;img.src=src}}catch(err){console.warn('Imagem do guia indisponível.',err)}});
}
document.documentElement.addEventListener('lixie:themechange',drawGuide);
async function editGuideSettings(){
 if(!S.admin||!db)return;const c=Object.assign({},GUIDE_DEFAULT,S.txt.autenticidade_config||{}),d=document.createElement('dialog');d.className='guide-edit-dialog';
 d.innerHTML='<form method="dialog" class="account-card"><h3>Capa e layout do guia</h3><label>Título<input class="control" id="gTitle" maxlength="100" value="'+esc(c.title)+'"></label><label>Descrição<textarea class="control" id="gDesc" maxlength="400" rows="3">'+esc(c.description)+'</textarea></label><div class="guide-settings-colors"><label>Cor do banner<input id="gBanner" type="color" value="'+(safeHex(c.bannerColor)||GUIDE_DEFAULT.bannerColor)+'"></label><label>Cor do texto<input id="gText" type="color" value="'+(safeHex(c.textColor)||GUIDE_DEFAULT.textColor)+'"></label><label>Colunas<select id="gCols" class="control">'+[1,2,3,4].map(n=>'<option value="'+n+'"'+(Number(c.columns)===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label></div><p class="muted">Em telas pequenas, a página se ajusta para uma coluna.</p><p><button class="primary-button" type="button" data-save>Salvar</button> <button class="soft-button" type="button" data-cancel>Cancelar</button></p></form>';
 document.body.append(d);d.querySelector('[data-cancel]').onclick=()=>d.close();d.querySelector('[data-save]').onclick=async()=>{const value={title:$('#gTitle').value.trim(),description:$('#gDesc').value.trim(),bannerColor:$('#gBanner').value,textColor:$('#gText').value,columns:Number($('#gCols').value)};try{await saveTxt({autenticidade_config:value});S.txt.autenticidade_config=value;cacheText();d.close();drawGuide();toast('Capa e layout salvos.')}catch(err){console.error(err);toast('Não foi possível salvar o layout.')}};d.onclose=()=>d.remove();d.showModal();
}
async function saveGuideImage(file){
 if(!file)return '';
 const src=await createImageBitmap(file),scale=Math.min(1,1400/Math.max(src.width,src.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(src.width*scale));canvas.height=Math.max(1,Math.round(src.height*scale));canvas.getContext('2d').drawImage(src,0,0,canvas.width,canvas.height);
 let data='',quality=.86;do{data=canvas.toDataURL('image/jpeg',quality);quality-=.1}while(data.length>720000&&quality>=.46);
 if(data.length>720000)throw Error('A imagem ficou grande demais. Escolha uma imagem menor.');
 const key='guide_'+F.doc(F.collection(db,'imagens')).id;await F.setDoc(F.doc(db,'imagens',key),{img:data});S.cache['guide:'+key]=data;return key;
}
function openGuideBlockEditor(block={},index=-1){
 if(!S.admin||!db)return;const d=document.createElement('dialog');d.className='guide-edit-dialog';
 const selected=block.type||'texto',options=Object.entries(GUIDE_TYPES).map(([k,v])=>'<option value="'+k+'"'+(selected===k?' selected':'')+'>'+v+'</option>').join('');
 const sizes=[['1','10 px'],['2','12 px'],['3','14 px'],['4','16 px'],['5','20 px'],['6','26 px'],['7','32 px']];
 d.innerHTML='<form method="dialog" class="account-card"><h3>'+(index<0?'Adicionar bloco':'Editar bloco')+'</h3><label>Tipo<select id="gType" class="control">'+options+'</select></label><label>Título<input id="gBlockTitle" class="control" maxlength="120" value="'+esc(block.title||'')+'"></label><div class="guide-rich-field"><span class="guide-rich-field-label">Texto</span><div class="guide-rich-toolbar"><button type="button" data-cmd="bold" title="Negrito" aria-label="Negrito"><b>N</b></button><button type="button" data-cmd="italic" title="Itálico" aria-label="Itálico"><i>I</i></button><button type="button" data-cmd="underline" title="Sublinhado" aria-label="Sublinhado"><u>S</u></button><button type="button" data-cmd="strikeThrough" title="Tachado" aria-label="Tachado"><s>T</s></button><button type="button" data-cmd="insertUnorderedList" title="Lista com marcadores">• Lista</button><button type="button" data-cmd="insertOrderedList" title="Lista numerada">1. Lista</button><button type="button" data-cmd="justifyLeft" title="Alinhar à esquerda">⇤</button><button type="button" data-cmd="justifyCenter" title="Centralizar">↔</button><button type="button" data-cmd="justifyRight" title="Alinhar à direita">⇥</button><button type="button" data-cmd="removeFormat" title="Limpar formatação">Limpar</button><label>Cor<input id="gInlineColor" type="color" value="#26364a"></label><label>Tamanho<select id="gFontSize">'+sizes.map(x=>'<option value="'+x[0]+'"'+(x[0]==='3'?' selected':'')+'>'+x[1]+'</option>').join('')+'</select></label></div><div id="gHTML" class="guide-rich-editor" contenteditable="true" tabindex="0" role="textbox" aria-label="Texto do bloco" aria-multiline="true" data-placeholder="Clique ou toque aqui para escrever...">'+guideMarkup(block.html,block.body||'')+'</div></div><label>Link<input id="gURL" class="control" type="url" maxlength="500" value="'+esc(block.url||'')+'" placeholder="https://..."></label><label>Texto do botão<input id="gLabel" class="control" maxlength="60" value="'+esc(block.label||'Abrir link')+'"></label><label>Imagem<input id="gImage" class="control" type="file" accept="image/*"><small class="muted">'+(block.imageKey?'Já há uma imagem salva; escolha outra para substituí-la.':'')+'</small></label><label>Descrição da imagem<input id="gAlt" class="control" maxlength="180" value="'+esc(block.alt||'')+'"></label><label>Legenda da imagem<input id="gCaption" class="control" maxlength="180" value="'+esc(block.caption||'')+'"></label><div class="guide-settings-colors"><label>Cor do bloco<input id="gBlockColor" type="color" value="'+(safeHex(block.textColor)||'#26364a')+'"></label><label>Fundo<input id="gBlockBG" type="color" value="'+(safeHex(block.backgroundColor)||'#ffffff')+'"></label><label>Colunas ocupadas<select id="gSpan" class="control">'+[1,2,3,4].map(n=>'<option value="'+n+'"'+(Number(block.span||1)===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label></div><p class="muted">Selecione uma palavra ou frase e aplique estilo, alinhamento, cor ou tamanho. As cores são ajustadas ao tema atual para manter a leitura.</p><p><button class="primary-button" type="button" data-save>Salvar bloco</button> <button class="soft-button" type="button" data-cancel>Cancelar</button></p></form>';
 document.body.append(d);const editor=d.querySelector('#gHTML');let savedRange=null;
 const rememberSelection=()=>{const sel=getSelection();if(sel&&sel.rangeCount&&editor.contains(sel.anchorNode)&&editor.contains(sel.focusNode))savedRange=sel.getRangeAt(0).cloneRange()};
 const restoreSelection=()=>{editor.focus({preventScroll:true});if(savedRange){const sel=getSelection();try{sel.removeAllRanges();sel.addRange(savedRange)}catch{savedRange=null}}};
 const syncToolbarState=()=>d.querySelectorAll('[data-cmd]').forEach(btn=>{const active=btn.dataset.cmd!=='removeFormat'&&document.queryCommandState(btn.dataset.cmd);btn.classList.toggle('active',active);if(btn.dataset.cmd!=='removeFormat')btn.setAttribute('aria-pressed',String(active))});
 const onSelectionChange=()=>{const sel=getSelection();if(sel&&sel.anchorNode&&editor.contains(sel.anchorNode)){rememberSelection();syncToolbarState()}};
 editor.addEventListener('click',()=>editor.focus({preventScroll:true}));editor.addEventListener('mouseup',syncToolbarState);editor.addEventListener('keyup',syncToolbarState);editor.addEventListener('input',syncToolbarState);editor.addEventListener('focus',syncToolbarState);document.addEventListener('selectionchange',onSelectionChange);
 d.querySelectorAll('[data-cmd]').forEach(btn=>{if(btn.dataset.cmd!=='removeFormat')btn.setAttribute('aria-pressed','false');btn.addEventListener('pointerdown',e=>{rememberSelection();if(e.pointerType!=='')e.preventDefault()});btn.addEventListener('click',()=>{rememberSelection();restoreSelection();document.execCommand(btn.dataset.cmd,false,null);rememberSelection();syncToolbarState()})});
 const colorInput=d.querySelector('#gInlineColor');colorInput.addEventListener('pointerdown',rememberSelection);colorInput.oninput=e=>{restoreSelection();document.execCommand('foreColor',false,e.target.value);rememberSelection();syncToolbarState()};
 const sizeSelect=d.querySelector('#gFontSize');sizeSelect.addEventListener('pointerdown',rememberSelection);sizeSelect.onchange=e=>{restoreSelection();document.execCommand('fontSize',false,e.target.value);rememberSelection();syncToolbarState()};
 d.querySelector('[data-cancel]').onclick=()=>d.close();
 d.querySelector('[data-save]').onclick=async()=>{const type=$('#gType').value,title=$('#gBlockTitle').value.trim(),html=sanitizeGuideHTML(editor.innerHTML),url=$('#gURL').value.trim(),file=$('#gImage').files[0];if(type==='link'&&!validGuideLink(url))return toast('O link precisa começar com http:// ou https://');if(type==='imagem'&&!file&&!block.imageKey)return toast('Escolha uma imagem para este bloco.');if(!title&&!html&&type!=='imagem'&&type!=='link')return toast('Adicione um título ou texto ao bloco.');
  const btn=d.querySelector('[data-save]');btn.disabled=true;
  try{let imageKey=block.imageKey||'';if(file)imageKey=await saveGuideImage(file);const next={type,title,html,url,label:$('#gLabel').value.trim(),alt:$('#gAlt').value.trim(),caption:$('#gCaption').value.trim(),textColor:$('#gBlockColor').value,backgroundColor:$('#gBlockBG').value,span:Number($('#gSpan').value)};if(imageKey)next.imageKey=imageKey;const L=[...(S.txt.autenticidade_editor_blocks||[])];if(index<0)L.push(next);else L[index]=next;await saveTxt({autenticidade_editor_blocks:L});S.txt.autenticidade_editor_blocks=L;cacheText();if(file&&block.imageKey&&block.imageKey!==imageKey)await F.deleteDoc(F.doc(db,'imagens',block.imageKey));d.close();drawGuide();toast('Bloco salvo.')}catch(err){console.error(err);btn.disabled=false;toast(err.message||'Não foi possível salvar o bloco.')}};
 d.onclose=()=>{document.removeEventListener('selectionchange',onSelectionChange);d.remove()};d.showModal();
}
async function guideClick(e){
 const b=e.target.closest('[data-guide]');if(!b||!S.admin||!S.edit)return;const action=b.dataset.guide,L=[...(S.txt.autenticidade_editor_blocks||[])],i=Number(b.dataset.i);
 if(action==='settings')return editGuideSettings();if(action==='add')return openGuideBlockEditor({},-1);if(action==='edit')return openGuideBlockEditor(L[i],i);
 if(action==='move'){const j=i+Number(b.dataset.d);if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]]}
 if(action==='delete'){const old=L[i];if(!old||!confirm('Apagar este bloco?'))return;L.splice(i,1);try{await saveTxt({autenticidade_editor_blocks:L});S.txt.autenticidade_editor_blocks=L;if(old.imageKey){delete S.cache['guide:'+old.imageKey];await F.deleteDoc(F.doc(db,'imagens',old.imageKey))}cacheText();drawGuide();toast('Bloco apagado.')}catch(err){console.error(err);toast('Não foi possível apagar o bloco.')}return}
 try{await saveTxt({autenticidade_editor_blocks:L});S.txt.autenticidade_editor_blocks=L;cacheText();drawGuide()}catch(err){console.error(err);toast('Não foi possível reorganizar os blocos.')}
}
function refreshAdmin(){
  const edit=$('#adminEdit');edit.hidden=!S.admin;edit.textContent=S.edit?'✓ Pronto':'✏️ Editar';edit.setAttribute('aria-pressed',String(S.edit));
  updateWelcome();drawTexts();drawBlocks();drawGuide();const b=S.f.boxcards.box;if(b&&!$('#boxDetail').hidden)boxInfo(b);
}
function setEdit(on){S.edit=on;redraw();drawBoxes();refreshAdmin()}
function textFormatMarkup(prefix='td',format={}){
  const color=/^#[\da-f]{6}$/i.test(format.color||'')?format.color:'#20384b';
  return `<div class="txt-format-options"><label class="txt-color-option"><span>Cor do texto</span><input id="${prefix}Color" type="color" value="${color}"></label><label><input id="${prefix}ThemeColor" type="checkbox" ${/^#[\da-f]{6}$/i.test(format.color||'')?'':'checked'}> Usar cor do tema</label><label><input id="${prefix}Bold" type="checkbox" ${format.bold?'checked':''}> <b>Negrito</b></label><label><input id="${prefix}Italic" type="checkbox" ${format.italic?'checked':''}> <i>Itálico</i></label><label><input id="${prefix}Underline" type="checkbox" ${format.underline?'checked':''}> <u>Sublinhado</u></label></div>`;
}
function bindTextFormat(prefix='td'){
  const theme=$(`#${prefix}ThemeColor`),color=$(`#${prefix}Color`);if(theme&&color){color.disabled=theme.checked;theme.onchange=()=>color.disabled=theme.checked}
}
function readTextFormat(prefix='td'){
  const theme=$(`#${prefix}ThemeColor`),color=$(`#${prefix}Color`);
  return {color:theme?.checked?'':color?.value||'',bold:!!$(`#${prefix}Bold`)?.checked,italic:!!$(`#${prefix}Italic`)?.checked,underline:!!$(`#${prefix}Underline`)?.checked};
}
function textFormatData(format){
  const data={},color=/^#[\da-f]{6}$/i.test(format?.color||'')?format.color:'';
  if(color)data.color=color;if(format?.bold)data.bold=true;if(format?.italic)data.italic=true;if(format?.underline)data.underline=true;
  return Object.keys(data).length?data:undefined;
}
function textFormatStyle(format={}){
  const color=/^#[\da-f]{6}$/i.test(format.color||'')?format.color:'';
  return [color?`color:${color}`:'',format.bold?'font-weight:700':'',format.italic?'font-style:italic':'',format.underline?'text-decoration:underline':''].filter(Boolean).join(';');
}
function textDlg({head,title,body,showTitle,formatText,extra,hint,color,bold,italic,underline}){return new Promise(res=>{
  let d=$('#txtDlg');if(!d){d=document.createElement('dialog');d.id='txtDlg';document.body.append(d)}
  d.innerHTML=`<div class="account-card" style="width:min(520px,90vw)"><h3>${esc(head)}</h3>${showTitle?`<input class="control" id="tdT" maxlength="120" placeholder="Título (opcional)" value="${esc(title||'')}" style="margin-bottom:8px">`:''}
    <textarea class="control" id="tdB" rows="7" placeholder="Texto" style="height:auto;padding:10px">${esc(body||'')}</textarea>${formatText?'<p class="muted">Formatação das observações</p>':''}${showTitle||formatText?textFormatMarkup('td',{color,bold,italic,underline}):''}${hint?`<p class="muted">${esc(hint)}</p>`:''}
    <p style="margin-top:12px"><button class="primary-button" id="tdOk">Salvar</button> ${extra?`<button class="soft-button danger" id="tdX" style="width:auto">${esc(extra)}</button> `:''}<button class="soft-button" id="tdNo" style="width:auto">Cancelar</button></p></div>`;
  let done=false;const fin=v=>{if(done)return;done=true;d.close();res(v)};
  if(showTitle||formatText)bindTextFormat('td');
  $('#tdOk').onclick=()=>fin({title:$('#tdT')?.value.trim()||'',body:$('#tdB').value.trim(),...((showTitle||formatText)?readTextFormat('td'):{})});
  if(extra)$('#tdX').onclick=()=>fin({extra:1});
  $('#tdNo').onclick=()=>fin(null);d.oncancel=()=>fin(null);d.showModal();
})}
async function textAct(b,act){
  if(!S.admin||!db)return;
  try{
    if(act=='txtedit'){
      const el=b.closest('[data-key]'),key=el.dataset.key,cur=S.txt[key]??el.dataset.def;
      const r=await textDlg({head:'Editar texto',body:cur,extra:'Restaurar padrão',hint:'Deixe vazio para apagar o texto.'});if(!r)return;
      if(r.extra){await saveTxt({[key]:F.deleteField()});delete S.txt[key]}else{await saveTxt({[key]:r.body});S.txt[key]=r.body}cacheText();
      return drawTexts();
    }
    const page=b.dataset.page,i=+b.dataset.i,L=[...(S.txt[page+'_blocos']||[])];
    if(act=='blocoadd'){const r=await textDlg({head:'Novo texto',showTitle:true});if(!r||!(r.title||r.body))return;L.push({t:r.title,p:r.body,c:r.color,bold:r.bold,italic:r.italic,underline:r.underline})}
    else if(act=='blocoedit'){const x=L[i],r=await textDlg({head:'Editar texto',showTitle:true,title:x.t,body:x.p,color:x.c,bold:x.bold,italic:x.italic,underline:x.underline,extra:'Apagar'});if(!r)return;if(r.extra)L.splice(i,1);else L[i]={t:r.title,p:r.body,c:r.color,bold:r.bold,italic:r.italic,underline:r.underline}}
    else if(act=='blocodel'){if(!confirm('Apagar este texto?'))return;L.splice(i,1)}
    else if(act=='blocomove'){const j=i+ +b.dataset.d;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]]}
    await saveTxt({[page+'_blocos']:L});S.txt[page+'_blocos']=L;cacheText();drawBlocks();
  }catch(err){console.error(err);toast('Não foi possível salvar.')}
}
const numOrText=x=>{x=x.trim();if(!x)return;const n=Number(x.replace(',','.'));return Number.isFinite(n)?n:x};
function applyDates(){boxes.forEach(b=>meta[b].date=S.boxes[boxKey(b)]?.data??dateOrig[b]);all.forEach(c=>c.d=Math.min(...c.boxes.map(x=>dateKey(meta[x].date))))}
function fieldsDlg(head,fields,hint='Deixe vazio para voltar ao padrão.'){return new Promise(res=>{
  let d=$('#fldDlg');if(!d){d=document.createElement('dialog');d.id='fldDlg';d.style.cssText='max-height:92vh;overflow:auto;border:0;padding:0;background:none';document.body.append(d)}
  d.innerHTML=`<div class="account-card" style="width:min(460px,92vw)"><h3>${esc(head)}</h3>${fields.map((f,i)=>`<p class="muted">${esc(f.label)}</p><input class="control" data-i="${i}" value="${esc(f.cur)}" placeholder="${esc(f.def)}">`).join('')}<p class="muted">${esc(hint)}</p><p><button class="primary-button" id="fdOk">Salvar</button> <button class="soft-button" id="fdNo" style="width:auto">Cancelar</button></p></div>`;
  let done=false;const fin=v=>{if(done)return;done=true;d.close();res(v)};
  $('#fdOk').onclick=()=>fin(fields.map((f,i)=>d.querySelector(`[data-i="${i}"]`).value.trim()));
  $('#fdNo').onclick=()=>fin(null);d.oncancel=()=>fin(null);d.showModal();
})}
async function editWelcome(){
  if(!S.admin||!db)return;
  const fields=[
    {key:'hero_kicker',label:'Chamada pequena',def:WELCOME_DEFAULTS.hero_kicker},
    {key:'hero_title',label:'Título',def:WELCOME_DEFAULTS.hero_title},
    {key:'hero_desc',label:'Descrição',def:WELCOME_DEFAULTS.hero_desc},
    {key:'hero_alt',label:'Descrição da imagem (acessibilidade)',def:WELCOME_DEFAULTS.hero_alt}
  ];
  const values=await fieldsDlg('Editar banner',fields.map(f=>({label:f.label,cur:S.txt[f.key]??f.def,def:f.def})), 'O texto padrão restaura esse campo. Para a imagem, use o botão “Trocar imagem”.');
  if(!values)return;
  const update={};fields.forEach((f,i)=>update[f.key]=values[i]===f.def?F.deleteField():values[i]);
  try{await saveTxt(update);fields.forEach((f,i)=>values[i]===f.def?delete S.txt[f.key]:S.txt[f.key]=values[i]);cacheText();updateWelcome();toast('Banner atualizado.')}
  catch(err){console.error(err);toast('Não foi possível salvar o banner.')}
}
async function saveWelcomeImage(file){
  if(!file||!S.admin||!db)return;
  try{
    const source=await createImageBitmap(file),scale=Math.min(1,700/Math.max(source.width,source.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));
    canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
    const image=canvas.toDataURL('image/png');if(image.length>900000)return toast('Essa imagem é grande demais. Escolha um PNG menor.');
    await saveTxt({hero_image:image});S.txt.hero_image=image;cacheText();updateWelcome();toast('Imagem do banner atualizada.');
  }catch(err){console.error(err);toast('Não foi possível salvar essa imagem.')}
}
async function resetWelcomeImage(){
  if(!S.admin||!db)return;
  try{await saveTxt({hero_image:F.deleteField()});delete S.txt.hero_image;cacheText();updateWelcome();toast('Imagem original restaurada.')}
  catch(err){console.error(err);toast('Não foi possível restaurar a imagem.')}
}
async function setWelcomeVisibility(visible){
  if(!S.admin||!db)return;
  const toggle=$('#welcomeVisibility');
  try{await saveTxt({hero_visible:visible});S.txt.hero_visible=visible;cacheText();updateWelcome();toast(visible?'Banner visível para visitantes.':'Banner oculto para visitantes.')}
  catch(err){console.error(err);toggle.checked=!visible;toast('Não foi possível alterar a visibilidade.')}
}
async function saveFields(prefix,fields,vals){
  const o={},loc=[];
  fields.forEach((f,i)=>{const k=prefix+f.key,raw=vals[i];
    if(raw===''||raw==f.def){o[k]=F.deleteField();loc.push([k])}else{const v=raw=='-'?'':raw;o[k]=v;loc.push([k,v])}});
  await saveTxt(o);loc.forEach(([k,v])=>v===undefined?delete S.txt[k]:S.txt[k]=v);cacheText();
}
async function patchBox(b,fn){
  const k=boxKey(b),I=boxInfoData(b),val={...I,pull:{...(I.pull||{})}};
  fn(val);if(!Object.keys(val.pull).length)delete val.pull;
  for(const x of Object.keys(val))if(val[x]===undefined||val[x]==='')delete val[x];
  await saveBox(k,val);S.boxes[k]=val;applyDates();drawBoxes();boxInfo(b);
}
async function boxAct(btn,act){
  const b=btn.dataset.box||S.f.boxcards.box;if(!S.admin||!db||!b)return;
  const I=boxInfoData(b);
  try{
    if(act=='boxtoggle'){const hidden=!I.hidden;await patchBox(b,o=>{o.hidden=hidden});redraw();toast(hidden?'Box escondida.':'Box exibida.');return}
    if(act=='boxname'){const t=prompt('Nome da box — deixe vazio para voltar ao original',boxDisplayName(b));if(t===null)return;const name=t.trim();await patchBox(b,o=>{o.nome=name&&name!==b?name:undefined});toast('Nome da box atualizado.');return}
    if(act=='boxfield'){const f=btn.dataset.f,t=prompt(f=='pacotes'?'Pacotes por box':'Cartas por pacote',I[f]??'');if(t===null)return;const v=numOrText(t);await patchBox(b,o=>{o[f]=v})}
    else if(act=='boxnota'){const r=await textDlg({head:'Observações da box',body:I.nota||'',formatText:true,...(I.notaStyle||{}),hint:'Deixe vazio para apagar o texto.'});if(!r)return;await patchBox(b,o=>{o.nota=r.body;o.notaStyle=textFormatData(r)})}
    else if(act=='boxdate'){const t=prompt('Data da box (ex.: April 2026, 2026, April 12, 2024)',meta[b].date);if(t===null)return;const x=t.trim();await patchBox(b,o=>{o.data=x&&x!=dateOrig[b]?x:undefined});redraw()}
    else if(act=='pullmode'){return editPullMode(b)}
    else if(act=='pullset'){const r=btn.dataset.r,t=prompt(`Pull rate de ${r} (ex.: 1:4.5 ou 3 por pacote). Vazio remove.`,I.pull?.[r]??'');if(t===null)return;const x=t.trim();await patchBox(b,o=>{if(x){o.pull[r]=x;o.pullHidden=(o.pullHidden||[]).filter(y=>y!==r)}else o.pull[r]=null})}
    else if(act=='pulldel'){const r=btn.dataset.r;if(!confirm(`Remover o pull rate de ${r}?`))return;await patchBox(b,o=>{o.pull[r]=null})}
    else if(act=='pulladd'){const r=(prompt('Raridade (ex.: SSR)')||'').trim().replace(/\s+/g,'');if(!r)return;const t=prompt(`Pull rate de ${r} (ex.: 1:4.5 ou 3 por pacote)`,I.pull?.[r]??'');if(t===null||!t.trim())return;await patchBox(b,o=>{o.pull[r]=t.trim();o.pullHidden=(o.pullHidden||[]).filter(x=>x!==r)})}
    else if(['pullsetadd','pullsetedit','pullsetdel'].includes(act)){
      const sets=Array.isArray(I.pullSets)?I.pullSets.map(x=>({...x})):[],i=Number(btn.dataset.i);
      if(act==='pullsetdel'){if(!Number.isInteger(i)||!sets[i])return;if(!confirm('Remover esta composição de pacote?'))return;sets.splice(i,1)}
      else {
        const old=act==='pullsetedit'?sets[i]:null;if(act==='pullsetedit'&&!old)return;
        const ratio=prompt('Proporção de pacotes (ex.: 13/18)',old?`${old.pacotes}/${old.total}`:'');if(ratio===null)return;
        const m=/^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(ratio);if(!m)return toast('Informe a proporção no formato pacotes/total, por exemplo 13/18.');
        const pacotes=Number(m[1]),total=Number(m[2]);if(!Number.isInteger(pacotes)||!Number.isInteger(total)||pacotes<1||total<1||pacotes>total)return toast('A proporção precisa ter pacotes entre 1 e o total.');
        const composicao=(prompt('Composição dos pacotes (ex.: 2R + 1SR + 1HR + 1SSR/UR/ZR)',old?.composicao||'')||'').trim();if(!composicao)return;
        if(composicao.length>240)return toast('A composição pode ter no máximo 240 caracteres.');
        const row={pacotes,total,composicao};if(old)sets[i]=row;else sets.push(row);
      }
      if(sets.length&&new Set(sets.map(x=>x.total)).size>1)return toast('Use o mesmo total de pacotes em todas as linhas da composição.');
      if(sets.length&&sets.reduce((n,x)=>n+x.pacotes,0)>sets[0].total)return toast('A soma das proporções não pode passar o total de pacotes.');
      await patchBox(b,o=>{if(sets.length)o.pullSets=sets;else delete o.pullSets});
    }
    else if(act=='lblboxes'){const F2=Object.entries(LBL).map(([key,def])=>({key,def,label:def,cur:S.txt['lbl_'+key]??def})),v=await fieldsDlg('Rótulos da aba Boxes',F2);if(!v)return;await saveFields('lbl_',F2,v);boxInfo(b)}
  }catch(err){console.error(err);toast('Não foi possível salvar.')}
}
async function editPullMode(b){
 if(!S.admin||!S.edit||!db||!b)return;
 const k=boxKey(b),I=boxInfoData(b),mode=I.pullMode||(I.pullSets?.length?'divisao':'raridade'),d=document.createElement('dialog');
 d.style.cssText='max-height:92vh;overflow:auto;border:0;padding:0;background:none';
 d.innerHTML=`<div class="account-card" style="width:min(420px,92vw)"><h3>Exibição do pull rate</h3><p class="muted">Escolha quais tabelas aparecem na página desta box.</p><label>Estilo<select class="control" id="pullModeChoice"><option value="raridade"${mode==='raridade'?' selected':''}>Por raridade</option><option value="divisao"${mode==='divisao'?' selected':''}>Por pacote</option><option value="ambos"${mode==='ambos'?' selected':''}>Ambas as tabelas</option></select></label><p><button class="primary-button" type="button" data-save>Salvar estilo</button> <button class="soft-button" type="button" data-cancel>Cancelar</button></p></div>`;
 document.body.append(d);d.querySelector('[data-cancel]').onclick=()=>d.close();d.querySelector('[data-save]').onclick=async()=>{const next=d.querySelector('#pullModeChoice').value;if(!['raridade','divisao','ambos'].includes(next))return;const save=d.querySelector('[data-save]');save.disabled=true;try{await patchBox(b,o=>{o.pullMode=next});d.close();toast('Exibição do pull rate atualizada.')}catch(err){console.error(err);save.disabled=false;toast('Não foi possível alterar a exibição do pull rate.')}};d.onclose=()=>d.remove();d.showModal();
}
async function miscAct(btn,act){
  if(!S.admin||!db)return;
  try{
    if(act=='grupoedit'){const g=btn.dataset.g,key='grupo_'+slug(g),def=GRUPOS[g]||g,t=prompt('Nome do grupo — vazio volta ao padrão',S.txt[key]??def);if(t===null)return;const x=t.trim();
      if(!x||x==def){await saveTxt({[key]:F.deleteField()});delete S.txt[key]}else{await saveTxt({[key]:x});S.txt[key]=x}cacheText();drawBoxes()}
    else if(act=='rodapeedit'){const ft=document.querySelector('footer'),ln=ft.querySelector('a');
      const F2=[{key:'rodape',def:ft.dataset.def,label:'Texto do rodapé'},{key:'rodape_link',def:ln?.dataset.def||'',label:'Nome do link'},{key:'rodape_url',def:ln?.dataset.url||'',label:'Endereço do link (https://…)'}]
        .map(f=>({...f,cur:S.txt[f.key]??f.def})),v=await fieldsDlg('Rodapé',F2,'Vazio = padrão. Digite - para apagar o item.');if(!v)return;
      if(v[2]&&v[2]!='-'&&!/^https?:\/\//i.test(v[2]))return toast('O endereço precisa começar com http:// ou https://');
      await saveFields('',F2,v);drawTexts()}
    else if(act=='tabsedit'){const F2=[...document.querySelectorAll('nav .tab[data-page]:not(#accountTab)')].map(t=>({key:t.dataset.page,def:t.dataset.def,label:t.dataset.def,cur:S.txt['tab_'+t.dataset.page]??t.dataset.def})),v=await fieldsDlg('Nomes das abas',F2);if(!v)return;await saveFields('tab_',F2,v);drawTexts()}
  }catch(err){console.error(err);toast('Não foi possível salvar.')}
}
async function saveBox(k,val){
  const ref=F.doc(db,'meta','boxes');
  try{await F.updateDoc(ref,{[k]:val})}catch(e){if(e.code=='not-found')await F.setDoc(ref,{[k]:val});else throw e}
}
async function editBox(b){
  if(!S.admin||!db||!b)return;
  const k=boxKey(b),has=!!S.boxes[k],I=boxInfoData(b),pull=I.pull||{};
  const rs=Object.keys(pull).sort((x,y)=>rarRank(x,b)-rarRank(y,b)||x.localeCompare(y));
  let d=$('#boxDlg');if(!d){d=document.createElement('dialog');d.id='boxDlg';d.style.cssText='max-height:92vh;overflow:auto;border:0;padding:0;background:none';document.body.append(d)}
  const ta=(id,rows,v)=>`<textarea class="control" id="${id}" rows="${rows}" style="height:auto;padding:10px">${esc(v)}</textarea>`;
  d.innerHTML=`<div class="account-card" style="width:min(520px,92vw)"><h3>${esc(boxDisplayName(b))}</h3>
    <p class="muted">Nome da box</p><input class="control" id="beNome" value="${esc(I.nome||b)}">
    <p class="muted">Data da box</p><input class="control" id="beDate" value="${esc(meta[b].date)}">
    <p class="muted">Pacotes por box</p><input class="control" id="bePac" value="${esc(I.pacotes??'')}">
    <p class="muted">Cartas por pacote</p><input class="control" id="beCar" value="${esc(I.cartas??'')}">
    <p class="muted">Tipo de pull rate exibido na página da box</p><select class="control" id="bePullMode"><option value="raridade"${(I.pullMode||(I.pullSets?.length?'divisao':'raridade'))==='raridade'?' selected':''}>Por raridade</option><option value="divisao"${(I.pullMode||(I.pullSets?.length?'divisao':'raridade'))==='divisao'?' selected':''}>Por pacote</option><option value="ambos"${I.pullMode==='ambos'?' selected':''}>Ambas as tabelas</option></select>
    <p class="muted">Pull rate por raridade — uma raridade por linha. Ex.: <b>SSR: 1:2.25</b> ou <b>R: 3 por pacote</b></p>${ta('bePull',7,rs.map(r=>`${r}: ${pull[r]}`).join('\n'))}
    <p class="muted">Composição dos pacotes — uma configuração por linha, no formato <b>pacotes/total | composição</b>. Ex.: <b>13/18 | 2R + 1SR + 1HR + 1SSR/UR/ZR</b></p>${ta('bePullSets',4,(I.pullSets||[]).map(x=>`${x.pacotes}/${x.total} | ${x.composicao}`).join('\n'))}
    <p class="muted">Observações</p>${ta('beNota',4,I.nota||'')}<p class="muted">Formatação das observações</p>${textFormatMarkup('beNota',I.notaStyle||{})}
    <p style="margin-top:12px"><button class="primary-button" id="beOk">Salvar</button> ${has?'<button class="soft-button" id="beReset" style="width:auto">Restaurar padrão</button> ':''}<button class="soft-button" id="beNo" style="width:auto">Cancelar</button></p></div>`;
  $('#beNo').onclick=()=>d.close();
  bindTextFormat('beNota');
  if(has)$('#beReset').onclick=async()=>{
    if(!confirm('Voltar às informações originais desta box?'))return;
    try{await F.updateDoc(F.doc(db,'meta','boxes'),{[k]:F.deleteField()});delete S.boxes[k];applyDates();drawBoxes();redraw();d.close();boxInfo(b);toast('Restaurado.')}
    catch(err){console.error(err);toast('Não foi possível restaurar.')}};
  $('#beOk').onclick=async()=>{
    const num=x=>{x=x.trim();if(!x)return;const n=Number(x.replace(',','.'));return Number.isFinite(n)?n:x};
    const val={},name=$('#beNome').value.trim(),pc=num($('#bePac').value),cc=num($('#beCar').value),nt=$('#beNota').value.trim(),pl={},bad=[],sets=[],badSets=[],mode=$('#bePullMode').value;
    if(!['raridade','divisao','ambos'].includes(mode))return toast('Escolha um tipo de pull rate válido.');
    val.pullMode=mode;
    if(name&&name!==b)val.nome=name;
    const noteStyle=textFormatData(readTextFormat('beNota'));if(noteStyle)val.notaStyle=noteStyle;
    {const dt=$('#beDate').value.trim();if(dt&&dt!=dateOrig[b])val.data=dt}
    if(pc!==undefined)val.pacotes=pc;if(cc!==undefined)val.cartas=cc;
    for(const l of $('#bePull').value.split('\n')){if(!l.trim())continue;
      const m=/^\s*([^:=\s]+)\s*[:=]?\s*(.+?)\s*$/.exec(l);m?pl[m[1]]=m[2]:bad.push(l)}
    if(bad.length)return toast(`Linha inválida no pull rate: ${bad[0].slice(0,30)}`);
    val.pullHidden=Object.keys((window.BOX_INFO||{})[b]?.pull||{}).filter(r=>!Object.hasOwn(pl,r));if(!val.pullHidden.length)delete val.pullHidden;
    for(const l of $('#bePullSets').value.split('\n')){if(!l.trim())continue;const m=/^\s*(\d+)\s*\/\s*(\d+)\s*\|\s*(.+?)\s*$/.exec(l);if(!m){badSets.push(l);continue}const pacotes=Number(m[1]),total=Number(m[2]),composicao=m[3].trim();if(!Number.isInteger(pacotes)||!Number.isInteger(total)||total<1||pacotes<1||pacotes>total||composicao.length>240){badSets.push(l);continue}sets.push({pacotes,total,composicao})}
    if(badSets.length)return toast(`Linha inválida na composição dos pacotes: ${badSets[0].slice(0,36)}`);
    if(sets.length&&new Set(sets.map(x=>x.total)).size>1)return toast('Use o mesmo total de pacotes em todas as linhas da composição.');
    if(sets.length&&sets.reduce((n,x)=>n+x.pacotes,0)>sets[0].total)return toast('A soma das proporções não pode passar o total de pacotes.');
    if(Object.keys(pl).length)val.pull=pl;if(nt)val.nota=nt;
    if(sets.length)val.pullSets=sets;else if(I.pullSets?.length)val.pullSets=[];
    $('#beOk').disabled=true;
    try{await saveBox(k,val);S.boxes[k]=val;applyDates();drawBoxes();redraw();d.close();boxInfo(b);toast('Box atualizada.')}
    catch(err){console.error(err);$('#beOk').disabled=false;toast('Não foi possível salvar.')}
  };
  d.showModal();
}

function showPage(p,scroll=true){
  if((p==='divisoes'||p==='loja')&&!hasMarketAccess()){p='conta';toast(S.user&&!S.user.anon?'Esta página não está disponível para esta conta.':'Entre ou crie uma conta para continuar.')}
  const page=document.getElementById(p);if(!page)return;
  const searchActive=Boolean(S.f.boxsearch&&(S.f.boxsearch.q.trim()||S.f.boxsearch.r));
  S.f.boxcards.box='';$('#boxDetail').hidden=true;$('#boxList').hidden=searchActive;$('#boxes').classList.remove('box-detail-open');$('#boxes').classList.toggle('box-search-active',searchActive);
  document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x===page));
  document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.page==p));
  if(p=='boxes'){if(searchActive)draw('boxsearch');if(scroll)scrollTo(0,0)}if(p=='perguntas'&&db)qa();if(p=='checklist'&&db)draw('checklist');if(p=='desejos')draw('desejos');if(p==='loja')drawStore();if(p==='divisoes')drawDivisions();if(p==='autenticidade')drawGuide();if(p==='conta'&&S.admin)users();
}
function go(p){
  const active=document.querySelector('.page.active')?.id;
  const inBoxDetail=active==='boxes'&&!$('#boxDetail').hidden;
  if(active===p&&!inBoxDetail)return;
  showPage(p);history.pushState({lixie:true,page:p},'',`#${encodeURIComponent(p)}`);
}
window.addEventListener('popstate',e=>{
  if(!e.state?.lixie){restoreRoute();return}
  if(e.state.box){history.replaceState({lixie:true,page:'boxes'},'','#boxes');showPage('boxes');return}
  if(e.state.divisionId){sharedDivisionId=e.state.divisionId;showPage(S.user&&!S.user.anon?'divisoes':'conta');return}
  showPage(e.state.page||'boxes');
});
function routeFromHash(){
  let route='';try{route=decodeURIComponent(location.hash.slice(1))}catch{}
  if(route.startsWith('box/'))return {page:'boxes',box:route.slice(4)};
  if(route.startsWith('division/'))return {page:'divisoes',divisionId:route.slice(9)};
  return {page:document.getElementById(route)?route:'boxes'};
}
function restoreRoute(){
  const route=routeFromHash();
  if(route.box&&boxes.includes(route.box)){showPage('boxes',false);openBox(route.box,false);return route}
  if(route.divisionId){sharedDivisionId=route.divisionId;route.page=S.user&&!S.user.anon?'divisoes':'conta'}
  showPage(route.page,false);return route;
}
/* divisões de box: reserva confirmada, vagas atômicas e acompanhamento */
const DIV_STAGE_LABELS={aguardando:'Aguardando envio',china:'Em transporte na China',brasil:'Em transporte no Brasil',organizador:'Chegou à casa do organizador',compradores:'Enviado aos compradores'};
let divisionRows=[],divisionCacheAt=0,divisionCacheUid='',divisionCacheAdmin=false;
let divisionExpiryTimer;
let sharedDivisionId='';
function divisionImage(key){return S.cache[key]||`img/${key}.png`}
async function drawDivisions(force=false){
 const el=$('#divisionsContent');if(!el)return;
 if(!S.user||S.user.anon){el.innerHTML='<div class="empty-state"><div class="empty-inner"><h3>Acesse sua conta</h3><p>As divisões estão disponíveis apenas para pessoas com conta.</p><button class="primary-button" data-page="conta">Entrar ou criar conta</button></div></div>';return}
 if(!hasMarketAccess()){el.innerHTML='<div class="empty-state"><div class="empty-inner"><h3>Conteúdo indisponível</h3><p>Esta página não está disponível para esta conta.</p></div></div>';return}
 if(!db){el.innerHTML='<p class="muted">Divisões temporariamente indisponíveis.</p>';return}
 if(!force&&divisionCacheAt&&divisionCacheUid===S.user.uid&&divisionCacheAdmin===S.admin&&Date.now()-divisionCacheAt<30_000){renderDivisions();return}
 let adminForm=S.admin?`<form class="division-create account-card" id="divisionCreate"><h3>Criar divisão de box</h3><label>Box<select class="control" name="box" required><option value="">Selecione</option>${boxes.map(b=>`<option value="${esc(b)}">${esc(boxDisplayName(b))}</option>`).join('')}</select></label><div class="division-form-grid"><label>Preço por pacote (R$)<input class="control" name="preco" type="number" min="0.01" step="0.01" required></label><label>Pacotes para dividir<input class="control" name="total" type="number" min="1" max="999" step="1" required></label></div><div class="division-form-grid"><label>Nome do organizador<input class="control" name="organizador" maxlength="40" required></label><label>WhatsApp com DDI<input class="control" name="telefone" type="tel" placeholder="5511999999999" required></label></div><label>Prazo para pagamento<input class="control" name="prazo" type="datetime-local" required></label><button class="primary-button">Publicar divisão</button></form>`:'';
 if(S.admin)adminForm=adminForm.replace('</div><label>Prazo para pagamento','</div><div class="division-form-grid"><label>Cidade do organizador<input class="control" name="cidade" maxlength="60" required></label><label>Estado (UF)<input class="control" name="estado" maxlength="2" pattern="[A-Za-z]{2}" placeholder="SP" required></label></div><label>Prazo para pagamento');
 el.innerHTML=adminForm+'<div id="divisionList"><p class="muted">Carregando divisões…</p></div>';
 const form=$('#divisionCreate');if(form)form.onsubmit=createDivision;
 try{
   const snap=await F.getDocs(F.query(F.collection(db,'divisoes'),F.orderBy('criado','desc')));
   divisionRows=await Promise.all(snap.docs.map(async d=>{const data=d.data(),ref=F.collection(db,'divisoes',d.id,'reservas');if(S.admin){const r=await F.getDocs(ref);return {id:d.id,...data,reservas:r.docs.map(x=>({id:x.id,...x.data()}))}}const mine=await F.getDoc(F.doc(db,'divisoes',d.id,'reservas',S.user.uid));return {id:d.id,...data,reservas:mine.exists()?[{id:mine.id,...mine.data()}]:[]}}));
   for(const d of divisionRows){const mine=d.reservas.find(r=>r.id===S.user.uid&&r.status==='aguardando_pagamento'&&r.prazo?.toDate()<=new Date());if(!mine)continue;try{await F.runTransaction(db,async tx=>{const p=F.doc(db,'divisoes',d.id),r=F.doc(db,'divisoes',d.id,'reservas',S.user.uid),[ps,rs]=await Promise.all([tx.get(p),tx.get(r)]);if(!ps.exists()||!rs.exists()||rs.data().status!=='aguardando_pagamento'||rs.data().prazo.toDate()>new Date())return;tx.update(p,{reservados:Math.max(0,(ps.data().reservados||0)-rs.data().qtd)});tx.update(r,{status:'expirada'})});d.reservados=Math.max(0,(d.reservados||0)-mine.qtd);mine.status='expirada'}catch(err){console.warn('Não foi possível encerrar a reserva vencida.',err)}}
   divisionCacheAt=Date.now();divisionCacheUid=S.user.uid;divisionCacheAdmin=S.admin;
   clearTimeout(divisionExpiryTimer);const ownDeadlines=divisionRows.flatMap(d=>d.reservas.filter(r=>r.id===S.user.uid&&r.status==='aguardando_pagamento'&&r.prazo?.toDate()>new Date()).map(r=>r.prazo.toDate().getTime()));if(ownDeadlines.length)divisionExpiryTimer=setTimeout(()=>drawDivisions(true),Math.min(2147480000,Math.max(1000,Math.min(...ownDeadlines)-Date.now()+1000)));
   renderDivisions();
 }catch(err){console.error(err);$('#divisionList').innerHTML='<p class="muted">Não foi possível carregar as divisões.</p>'}
}
function renderDivisions(){const out=$('#divisionList');if(!out)return;
 out.innerHTML=divisionRows.length?divisionRows.map(d=>{const key=boxKey(d.box),reserved=d.reservados||0,open=Math.max(0,d.total-reserved),image=divisionImage(key),mine=d.reservas.find(r=>r.id===S.user.uid),status=mine?.status;
   const list=S.admin?d.reservas.filter(r=>['aguardando_pagamento','pago'].includes(r.status)):[];
   return `<article class="division-card" id="division-${esc(d.id)}"><div class="division-box-image"><img src="${esc(image)}" alt="Box ${esc(boxDisplayName(d.box))}" onerror="this.hidden=true"></div><div class="division-main"><div class="division-title"><div><h3>${esc(boxDisplayName(d.box))}</h3><p>Organização de <b>${esc(d.organizador)}</b></p></div>${S.admin?`<button class="soft-button" data-div="share" data-id="${esc(d.id)}">Compartilhar link</button><button class="soft-button danger" data-div="delete" data-id="${esc(d.id)}">Excluir</button>`:''}</div><div class="division-facts"><span><b>${open}</b> pacotes disponíveis</span><span><b>${money(d.preco/100)}</b> / pacote</span><span>Pagamento até <b>${esc(formatDivisionDate(d.prazo))}</b></span></div><p class="division-stage"><b>Situação da box:</b> ${esc(DIV_STAGE_LABELS[d.etapa]||DIV_STAGE_LABELS.aguardando)}</p>${mine?`<p class="division-note">Sua reserva: <b>${mine.qtd} pacote(s)</b> · ${status==='pago'?'Pagamento confirmado pelo organizador':status==='aguardando_pagamento'?'Aguardando pagamento':status==='expirada'?'Reserva expirada':'Reserva cancelada'}</p>`:''}<div class="division-buy">${open&&(!status||['expirada','cancelada'].includes(status))?`<label>Quantidade<select class="control" data-div-qty="${esc(d.id)}">${Array.from({length:Math.min(open,99)},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label><button class="primary-button" data-div="reserve" data-id="${esc(d.id)}">Quero reservar</button>`:''}<a class="soft-button" href="${shopContactUrl(d.telefone,`Olá, ${d.organizador}! Tenho uma dúvida sobre a divisão de ${boxDisplayName(d.box)}.`)}" target="_blank" rel="noopener">Falar no WhatsApp</a></div><details class="division-roster"><summary>Participantes (${list.length})</summary>${list.length?`<ul>${list.map(r=>`<li>${esc(r.nome)} — ${r.qtd} pacote(s) ${r.status==='aguardando_pagamento'?'(aguardando pagamento)':'(pago)'}</li>`).join('')}</ul>`:'<p class="muted">Ainda sem participantes.</p>'}</details>${S.admin?`<div class="division-admin-controls"><label>Situação<select class="control" data-div-stage="${esc(d.id)}">${Object.entries(DIV_STAGE_LABELS).map(([k,v])=>`<option value="${k}"${(d.etapa||'aguardando')===k?' selected':''}>${v}</option>`).join('')}</select></label>${d.reservas.map(r=>`<div class="division-admin-row"><span>${esc(r.nome)} · ${r.qtd} pacote(s) · ${r.status}</span><div>${r.status==='aguardando_pagamento'?`<button class="soft-button" data-div="paid" data-id="${esc(d.id)}" data-uid="${esc(r.id)}">Marcar pago</button>`:''}<button class="soft-button danger" data-div="release" data-id="${esc(d.id)}" data-uid="${esc(r.id)}">Liberar vaga</button></div></div>`).join('')}</div>`:''}</div></article>`}).join(''):'<div class="empty-state"><div class="empty-inner"><h3>Nenhuma divisão aberta</h3><p>Quando houver uma divisão, ela aparecerá aqui.</p></div></div>';
 if(sharedDivisionId){const target=document.getElementById(`division-${sharedDivisionId}`);if(target)requestAnimationFrame(()=>target.scrollIntoView({behavior:'smooth',block:'center'}))}
 out.querySelectorAll('[data-div-stage]').forEach(s=>s.onchange=()=>updateDivisionStage(s.dataset.divStage,s.value));
 if(!S.admin)out.querySelectorAll('.division-roster').forEach(roster=>roster.remove());
 out.querySelectorAll('.division-title').forEach((title,i)=>{const d=divisionRows[i],local=document.createElement('p');local.className='division-location';local.textContent=d.cidade&&d.estado?`${d.cidade}, ${d.estado}`:'Local não informado';title.querySelector('div').append(local)});
 out.querySelectorAll('.division-stage').forEach(stage=>{const freight=document.createElement('p');freight.className='division-freight';freight.textContent='Atenção: o frete não está incluído no preço dos pacotes e será cobrado à parte.';stage.after(freight)});
}
async function shareDivisionLink(id){
 const d=divisionRows.find(x=>x.id===id);if(!d)return;
 const url=new URL(location.href);url.hash=`division/${encodeURIComponent(id)}`;
 const available=Math.max(0,d.total-(d.reservados||0)),locationText=d.cidade&&d.estado?`${d.cidade}, ${d.estado}`:'Local não informado';
 const title=`Divisão de ${boxDisplayName(d.box)} — Lixie`;
 const text=`Divisão de ${boxDisplayName(d.box)} organizada por ${d.organizador}. Local: ${locationText}. ${available} pacote(s) disponível(is), ${money(d.preco/100)} por pacote. Prazo para pagamento: ${formatDivisionDate(d.prazo)}.`;
 if(navigator.share){try{await navigator.share({title,text,url:url.href});return}catch(err){if(err?.name==='AbortError')return}}
 const message=`${text}\n\nAcesse a divisão: ${url.href}`;
 try{await navigator.clipboard.writeText(message);toast('Informações e link da divisão copiados.')}
 catch{prompt('Copie as informações e o link da divisão:',message)}
}
function formatDivisionDate(t){if(!t?.toDate)return 'não definido';return t.toDate().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}
async function createDivision(e){e.preventDefault();if(!S.admin)return;const f=e.currentTarget,d=Object.fromEntries(new FormData(f));const deadline=new Date(d.prazo),price=Math.round(Number(d.preco)*100),total=Number(d.total);
 const cidade=String(d.cidade||'').trim(),estado=String(d.estado||'').trim().toUpperCase();
 if(!d.box||!d.organizador.trim()||!validShopContact(d.telefone)||!cidade||!/^[A-Z]{2}$/.test(estado)||!Number.isFinite(price)||price<1||!Number.isInteger(total)||total<1||!Number.isFinite(deadline.getTime())||deadline<=new Date())return toast('Informe cidade e UF e confira os demais dados e o prazo.');
 try{const value={box:d.box,preco:price,total,reservados:0,organizador:d.organizador.trim(),telefone:d.telefone.replace(/\D/g,''),cidade,estado,prazo:F.Timestamp.fromDate(deadline),etapa:'aguardando',criado:F.serverTimestamp(),criadoPor:S.user.uid},ref=await F.addDoc(F.collection(db,'divisoes'),value);divisionRows.unshift({id:ref.id,...value,criado:F.Timestamp.now(),reservas:[]});f.reset();toast('Divisão publicada.');renderDivisions()}catch(err){console.error(err);toast('Não foi possível publicar a divisão. Confira as regras do Firestore.')}
}
async function reserveDivision(id){const d=divisionRows.find(x=>x.id===id),qty=Number(document.querySelector(`[data-div-qty="${CSS.escape(id)}"]`)?.value||1);if(!d||!S.user||qty<1)return;
 if(d.prazo?.toDate()<=new Date())return toast('O prazo desta divisão já terminou.');
 if(!confirm(`Confirmo que vou pagar ${money(d.preco*qty/100)} por ${qty} pacote(s) de ${boxDisplayName(d.box)}. Sei que o frete será cobrado à parte. Ao confirmar, meu nome aparecerá na lista e combinarei pagamento e frete pelo WhatsApp.`))return;
 try{const ref=F.doc(db,'divisoes',id),rr=F.doc(db,'divisoes',id,'reservas',S.user.uid);await F.runTransaction(db,async tx=>{const parent=await tx.get(ref),old=await tx.get(rr);if(!parent.exists())throw Error('indisponível');const v=parent.data();if(v.prazo.toDate()<=new Date())throw Error('prazo');const prev=old.exists()?old.data():null;if(prev&&['aguardando_pagamento','pago'].includes(prev.status))throw Error('já reservado');if((v.reservados||0)+qty>v.total)throw Error('vagas');tx.update(ref,{reservados:(v.reservados||0)+qty});tx.set(rr,{uid:S.user.uid,nome:S.user.nome,qtd:qty,status:'aguardando_pagamento',criado:F.serverTimestamp(),prazo:v.prazo})});
   d.reservados=(d.reservados||0)+qty;const mine={id:S.user.uid,uid:S.user.uid,nome:S.user.nome,qtd:qty,status:'aguardando_pagamento',criado:F.Timestamp.now(),prazo:d.prazo},oldIndex=d.reservas.findIndex(r=>r.id===S.user.uid);if(oldIndex<0)d.reservas.push(mine);else d.reservas[oldIndex]=mine;
   const url=shopContactUrl(d.telefone,`Olá, ${d.organizador}! Confirmei ${qty} pacote(s) de ${boxDisplayName(d.box)} na divisão Lixie. Valor: ${money(d.preco*qty/100)}. Meu usuário: ${S.user.nome}.`);if(url)location.href=url;toast('Reserva confirmada; fale com o organizador para combinar o pagamento.');renderDivisions();
 }catch(err){console.error(err);toast(err.message==='vagas'?'As vagas acabaram. Atualize a lista.':err.message==='já reservado'?'Você já tem uma reserva ativa nesta divisão.':'Não foi possível reservar; atualize a lista e tente novamente.')}
}
async function updateDivisionStage(id,etapa){if(!S.admin||!DIV_STAGE_LABELS[etapa])return;try{await F.updateDoc(F.doc(db,'divisoes',id),{etapa});const d=divisionRows.find(x=>x.id===id);if(d)d.etapa=etapa;toast('Situação atualizada.');renderDivisions()}catch(err){console.error(err);toast('Não foi possível atualizar a situação.')}}
async function divisionAction(e){if(e.target.closest('[data-page="conta"]'))return go('conta');const b=e.target.closest('[data-div]');if(!b)return;const id=b.dataset.id,d=divisionRows.find(x=>x.id===id);if(!d)return;
  if(b.dataset.div==='share'&&S.admin){void shareDivisionLink(id);return}
  if(b.dataset.div==='reserve')return reserveDivision(id);
 if(b.dataset.div==='delete'&&S.admin&&confirm('Excluir esta divisão e a lista de participantes?'))try{const rs=await F.getDocs(F.collection(db,'divisoes',id,'reservas'));for(let i=0;i<rs.docs.length;i+=450){const batch=F.writeBatch(db);rs.docs.slice(i,i+450).forEach(r=>batch.delete(r.ref));await batch.commit()}await F.deleteDoc(F.doc(db,'divisoes',id));divisionRows=divisionRows.filter(x=>x.id!==id);toast('Divisão excluída.');renderDivisions()}catch(err){console.error(err);toast('Não foi possível excluir.')}
 if(b.dataset.div==='paid'&&S.admin){const reservation=d.reservas.find(r=>r.id===b.dataset.uid);if(reservation?.prazo?.toDate()<=new Date())return toast('O prazo venceu. Libere a vaga para aceitar outra reserva.');try{await F.updateDoc(F.doc(db,'divisoes',id,'reservas',b.dataset.uid),{status:'pago'});if(reservation)reservation.status='pago';toast('Pagamento marcado como recebido.');renderDivisions()}catch(err){console.error(err);toast('Não foi possível atualizar a reserva.')}}
 if(b.dataset.div==='release'&&S.admin){const rr=F.doc(db,'divisoes',id,'reservas',b.dataset.uid),reservation=d.reservas.find(r=>r.id===b.dataset.uid);try{let released=false;await F.runTransaction(db,async tx=>{const p=await tx.get(F.doc(db,'divisoes',id)),r=await tx.get(rr);if(!p.exists()||!r.exists())return;const v=p.data(),x=r.data();if(['aguardando_pagamento','pago'].includes(x.status))tx.update(F.doc(db,'divisoes',id),{reservados:Math.max(0,(v.reservados||0)-x.qtd)});tx.update(rr,{status:'cancelada'});released=true});if(released&&reservation){if(['aguardando_pagamento','pago'].includes(reservation.status))d.reservados=Math.max(0,(d.reservados||0)-reservation.qtd);reservation.status='cancelada'}toast('Vaga liberada.');renderDivisions()}catch(err){console.error(err);toast('Não foi possível liberar a vaga.')}}
}
$('#divisionsContent').addEventListener('click',divisionAction);
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>go(t.dataset.page));
const communityToggle=$('#communityToggle'),communityMenu=$('#communityMenu');
const closeCommunity=()=>{communityMenu.hidden=true;communityToggle.setAttribute('aria-expanded','false')};
communityToggle.onclick=()=>{communityMenu.hidden=!communityMenu.hidden;communityToggle.setAttribute('aria-expanded',String(!communityMenu.hidden))};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.community'))closeCommunity()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCommunity()});
await loadPublishedPriceFile();await loadPublishedContentFiles();await loadPublishedShopFile();views.forEach(setup);redraw();drawBoxes();account();updateWelcome();drawTexts();drawBlocks();drawGuide();
const initialRoute=restoreRoute();
history.replaceState({lixie:true,page:initialRoute.page,...(initialRoute.box?{box:initialRoute.box}:{}),...(initialRoute.divisionId?{divisionId:initialRoute.divisionId}:{})},'',location.href);

if(FIREBASE.apiKey){
  const outage=()=>window.dispatchEvent(new Event('lixie:outage'));
  const recovered=()=>window.dispatchEvent(new Event('lixie:recovered'));
  try{
  const u='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  const [app,f,a]=await Promise.all(['app','firestore','auth'].map(n=>import(u+n+'.js')));
  F=f;A=a;const firebaseApp=app.initializeApp(FIREBASE);db=F.getFirestore(firebaseApp);auth=A.getAuth(firebaseApp);
  const col=(n,fn)=>F.onSnapshot(F.collection(db,n),s=>{if(!s.metadata.fromCache)recovered();s.docs.forEach(d=>fn(d.id,d.data()));redraw()},outage);
  S.fotos=(await F.getDoc(F.doc(db,'meta','fotos'))).data()||{};redraw();drawBoxes();
  if(!staticContentMode()){
  F.onSnapshot(F.doc(db,'meta','nomes'),s=>{if(!s.metadata.fromCache)recovered();S.names=Object.fromEntries(Object.entries(s.data()||{}).map(([k,v])=>[fx(k),v]));all.forEach(c=>{const saved=S.names[nk(c.code)]??c.o,fix=CARD_CHARACTER_NAMES[c.code];c.n=fix&&(/Peaks of Peril, S\.08, Ep\.23/i.test(saved)||/travel-map scene card 01/i.test(saved))?fix:saved});redraw()},outage);
  F.onSnapshot(F.doc(db,'meta','textos'),s=>{if(!s.metadata.fromCache)recovered();if(s.metadata.fromCache&&window.__LIXIE_TEXT_CACHE__)return;S.txt=s.data()||{};cacheText();updateWelcome();drawTexts();drawBlocks();drawGuide()},outage);
  F.onSnapshot(F.doc(db,'meta','boxes'),s=>{if(!s.metadata.fromCache)recovered();S.boxes=s.data()||{};applyDates();drawBoxes();redraw();const b=S.f.boxcards.box;if(b&&!$('#boxDetail').hidden)boxInfo(b)},outage);
 
  } A.onAuthStateChanged(auth,async x=>{
    divisionCacheAt=0;divisionCacheUid='';divisionCacheAdmin=false;clearTimeout(divisionExpiryTimer);
    S.user=null;S.birthDate='';S.birthDateChanges=0;S.admin=S.edit=false;S.priceDrafts={};priceDraftUid='';priceDraftPromise=null;S.heartCountsVisible=false;S.own={};S.wish=new Set();S.wishKnown=new Set();S.wishLoaded=false;S.wishLoadPromise=null;wishCacheAt.clear();wishPending.clear();S.hearts={};S.heartCountsLoaded=new Set();heartCacheAt.clear();heartPending.clear();
    if(S.f.boxcards?.by==='hearts')S.f.boxcards.by='rar';
    if(S.f.boxsearch?.by==='hearts')S.f.boxsearch.by='rar';
    if(!x){account();redraw();refreshAdmin();A.signInAnonymously(auth).catch(()=>toast('Ative o login Anônimo no Firebase.'));return}
    {const anon=x.isAnonymous,nome=anon?'':x.email.split('@')[0],ref=F.doc(db,'usuarios',x.uid);
      if(!anon&&(await F.getDoc(F.doc(db,'banidos',x.uid))).exists()){toast('Esta conta está bloqueada.');return A.signOut(auth)}
      S.user={uid:x.uid,nome,anon};
      if(!anon){const profile=await F.getDoc(ref);if(!profile.exists()){if(!validNick(nome)){toast('Este nome de usuário não pode ser usado.');return A.signOut(auth)}await F.setDoc(ref,{nome,loja:false})}
        S.admin=(await F.getDoc(F.doc(db,'admins',x.uid))).exists();if(S.admin&&staticContentMode()){const [n,t,b]=await Promise.all(['nomes','textos','boxes'].map(k=>F.getDoc(F.doc(db,'meta',k))));S.names=Object.fromEntries(Object.entries(n.data()||{}).map(([k,v])=>[fx(k),v]));S.txt=t.data()||{};S.boxes=b.data()||{};all.forEach(c=>c.n=S.names[nk(c.code)]??c.o)}}
      const collectionData=(await F.getDoc(F.doc(db,'colecoes',x.uid))).data()||{};S.birthDate=collectionData.nascimento||'';S.birthDateChanges=Math.max(0,Number(collectionData.nascimentoAlteracoes)||0);S.own=Object.fromEntries(Object.entries(collectionData.q||{}).map(([c,n])=>[fx(c),n]));
    }
    if(sharedDivisionId&&!S.user.anon){history.replaceState({lixie:true,page:'divisoes',divisionId:sharedDivisionId},'',`#division/${encodeURIComponent(sharedDivisionId)}`);showPage('divisoes',false)}
    account();redraw();drawBoxes();refreshAdmin();
    if(document.querySelector('#perguntas.active'))qa();
    if(document.querySelector('#loja.active'))drawStore();
  },outage);
  }catch(err){console.error(err);outage()}
}
const outagePage=$('#outagePage');let backendOutage=false,outageRetry;
const showOutage=()=>{if(outagePage)outagePage.hidden=false};
const hideOutage=()=>{if(outagePage)outagePage.hidden=true};
window.addEventListener('offline',()=>{clearTimeout(outageRetry);showOutage()});
window.addEventListener('online',()=>{if(backendOutage)location.reload();else hideOutage()});
window.addEventListener('lixie:outage',()=>{backendOutage=true;showOutage();if(navigator.onLine){clearTimeout(outageRetry);outageRetry=setTimeout(()=>location.reload(),45000)}});
window.addEventListener('lixie:recovered',()=>{backendOutage=false;clearTimeout(outageRetry);if(navigator.onLine)hideOutage()});
if(window.__LIXIE_BACKEND_DOWN__){backendOutage=true;showOutage();if(navigator.onLine)outageRetry=setTimeout(()=>location.reload(),45000)}
if(!navigator.onLine)showOutage();