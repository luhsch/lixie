const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3000)};
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,'');
const money=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const id=c=>encodeURIComponent(c);

/* catálogo sem duplicadas: uma carta por código, com todas as boxes */
const cards=new Map(), boxes=[], meta={};let box;
for(const l of RAW.split('\n').map(x=>x.trim())){
  const p=l.split('|');
  const add=(r,code,n)=>{n=n.trim().replace(/^\$(\d+)$/,(m,i)=>PONY_TOKENS[i]||m);
    const k=cards.get(code)||{code,r,n,boxes:[]};if(!k.boxes.includes(box))k.boxes.push(box);cards.set(code,k)};
  if(p[0]=='@SET'){boxes.push(box=p[1]);meta[box]={date:p[2],group:p[3]}}
  else if(p[0]=='B')p.slice(6).join('|').split(';').forEach((n,i)=>add(p[1],p[2]+String((+p[3]||1)+i).padStart(+p[4]||0,'0')+(p[5]||''),n));
  else if(p[0]=='I')add(p[1],p[2],p.slice(3).join('|'));
}
const all=[...cards.values()];
/* ordem das raridades, da mais comum para a mais rara (edite à vontade; as variantes ◇ ficam logo depois da base) */
const RARITY_ORDER='N C U R FR ST BASE SR SF ER RR SSR SCR HR PTR MTR TR ZP L3 UR UGR USR TGR LSR YD L4 L4A L4B UR01 SPR SGR GR ZR CR XR AR OR BP SC SP DA L5 PR TPR K9PR K9 40TH TK PLD AP KS Ag Au DHK MT ZH CH'.split(' ');
const rarRank=r=>{const b=r.replace(/^[?◇]/,''),i=RARITY_ORDER.indexOf(b);return (i<0?1000:i)+(b!=r?.5:0)};
const rarsOf=box=>[...new Set(all.filter(c=>!box||c.boxes.includes(box)).map(c=>c.r))].sort((a,b)=>rarRank(a)-rarRank(b)||a.localeCompare(b));
const rarOpts=(list,cur)=>'<option value="">Raridades</option>'+list.map(r=>`<option value="${esc(r)}"${r==cur?' selected':''}>${esc(r)}</option>`).join('');
const S={user:null,admin:false,edit:false,wish:new Set(),own:{},hearts:{},prices:{},fotos:{},cache:{},f:{}};
let F,A,db,auth;

const price=c=>S.prices[id(c.code)]?.p??null; /* sem preço até o admin definir */
const rank=c=>{let best=999,pos=1e9;CHARACTER_PRIORITY_LIST.forEach((e,i)=>{const m=e.regex.exec(c.n);if(m&&m.index<pos){pos=m.index;best=i}});return best};

/* telas de cartas: Preços, Checklist e Lista de Desejos */
const views=['precos','checklist','desejos','boxcards'];
function setup(v){
  const f=S.f[v]={q:'',box:'',r:'',sort:'',st:'',n:60,by:'rar',dir:'asc'}, el=$(`[data-view=${v}]`);
  const sel=(k,first,list)=>`<select class="control" data-k="${k}"><option value="">${first}</option>${list.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join('')}</select>`;
  const sorts=[['char','Personagem'],...(v=='checklist'?[['qty','Quantidade']]:[['love','Mais corações']])];
  el.innerHTML=`<div class="toolbar"><input class="control" data-k="q" placeholder="Código ou personagem">${sel('box','Todas as boxes',boxes.map(b=>[b,b]))}<select class="control" data-k="r">${rarOpts(rarsOf(''),'')}</select>${sel('sort','Outras ordens',sorts)}${v=='checklist'?sel('st','Todas',[['miss','Faltam'],['has','Tenho'],['dup','Repetidas']]):''}</div>
  <div class="chips order"></div><div class="chips tools"></div><div class="results-bar"></div><div class="card-grid"></div><div class="pagination"><button>Carregar mais</button></div>`;
  el.oninput=e=>{const k=e.target.dataset.k;if(!k)return;f[k]=e.target.value;f.n=60;
    if(k=='box'){const rs=rarsOf(f.box);if(!rs.includes(f.r))f.r='';el.querySelector('[data-k=r]').innerHTML=rarOpts(rs,f.r)}
    draw(v)};
  el.querySelector('.pagination button').onclick=()=>{f.n+=60;draw(v)};
  el.querySelector('.order').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;
    if(b.dataset.t=='by')f.by=f.by=='rar'?'price':'rar';else f.dir=f.dir=='asc'?'desc':'asc';
    f.sort='';el.querySelector('[data-k=sort]').value='';f.n=60;draw(v)};
}
function draw(v){
  const f=S.f[v], el=$(`[data-view=${v}]`), grid=el.querySelector('.card-grid');
  el.querySelector('.tools').innerHTML=S.admin&&v!='desejos'?`<button class="subtab ${S.edit?'active':''}" data-act="edit">✏️ ${S.edit?'Pronto':'Editar'}</button><label class="subtab">📷 Várias imagens<input type="file" multiple accept="image/*" data-bulk hidden></label>${S.edit&&v!='checklist'?'<button class="subtab" data-act="bulkprice">💲 Preço por raridade</button>':''}`:'';
  if(v!='precos'&&v!='boxcards'&&!S.user){grid.innerHTML=`<p>${db?'Conectando…':'Configure o Firebase em config.js.'}</p>`;el.querySelector('.pagination').hidden=true;el.querySelector('.results-bar').textContent='';return}
  const terms=norm(f.q).split(' ').filter(Boolean);
  let L=all.filter(c=>{const q=S.own[c.code]||0, text=norm(c.code+' '+c.n+' '+c.r);
    return (v!='desejos'||S.wish.has(c.code))&&(!f.box||c.boxes.includes(f.box))&&(!f.r||c.r==f.r)&&terms.every(t=>text.includes(t))
    &&(!f.st||(f.st=='miss'?!q:f.st=='has'?q>0:q>1))});
  if(v=='checklist')f.by='rar';
  const dm=f.dir=='desc'?-1:1, ord=el.querySelector('.order');
  ord.innerHTML=`${v=='checklist'?'':`<button class="subtab ${f.sort?'':'active'}" data-t="by">Ordem: ${f.by=='price'?'Preço':'Raridade'}</button>`}<button class="subtab ${f.sort?'':'active'}" data-t="dir">${f.dir=='desc'?'↓ Decrescente':'↑ Crescente'}</button>`;
  const byPrice=(a,b)=>{const pa=price(a),pb=price(b);if(pa==null||pb==null)return pa==pb?rarRank(a.r)-rarRank(b.r):pa==null?1:-1;return (pa-pb)*dm||rarRank(a.r)-rarRank(b.r)};
  const by={char:(a,b)=>rank(a)-rank(b),qty:(a,b)=>(S.own[b.code]||0)-(S.own[a.code]||0),love:(a,b)=>(S.hearts[id(b.code)]||0)-(S.hearts[id(a.code)]||0)}[f.sort]||(f.by=='price'?byPrice:(a,b)=>(rarRank(a.r)-rarRank(b.r))*dm);
  L.sort(by);
  el.querySelector('.results-bar').textContent=`${L.length} cartas`+(v=='checklist'?` · você tem ${L.filter(c=>S.own[c.code]).length}`:'');
  grid.innerHTML=L.slice(0,f.n).map(c=>{const q=S.own[c.code]||0, code=esc(c.code), p=price(c);
    return `<article class="card-item" data-code="${code}"><div class="card-image" data-act="img">${code}</div><div class="card-body">
    <div class="card-top"><span class="card-rarity">${esc(c.r)}</span>${v!='checklist'?`<button class="heart ${S.wish.has(c.code)?'active':''}" data-act="heart" aria-label="Lista de desejos">${S.wish.has(c.code)?'♥':'♡'}</button>`:''}</div>
    <p class="card-name">${esc(c.n)}</p><p class="card-code">${code}</p>
    <div class="card-meta"><span class="meta-pill" title="${esc(c.boxes.join(', '))}">${c.boxes.length>1?`Em ${c.boxes.length} boxes`:esc(c.boxes[0])}</span></div>
    ${v=='checklist'?`<div class="quantity"><button data-act="minus">−</button><span>${q}</span><button data-act="plus">+</button></div>`
    :`<p class="card-price"><button data-act="price">${p==null?'Sem preço':money(p)}</button><br><small>♥ ${S.hearts[id(c.code)]||0}</small></p>`}</div></article>`}).join('');
  el.querySelector('.pagination').hidden=L.length<=f.n;
  grid.querySelectorAll('.card-item').forEach(a=>io.observe(a));
}
const redraw=()=>views.forEach(v=>{if(v!='boxcards'||S.f.boxcards.box)draw(v)});

/* imagens: mesmo esquema do site pessoal (reduz, salva no Firestore, carrega só na tela) */
const io=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;io.unobserve(e.target);
  const code=e.target.dataset.code, k=id(code);
  if(S.fotos[k]&&!S.cache[k])S.cache[k]=(await F.getDoc(F.doc(db,'imagens',k))).data()?.img;
  const im=new Image();im.onload=()=>{im.classList.toggle('land',im.width>im.height);e.target.querySelector('.card-image').append(im)};
  im.src=S.cache[k]||`img/${k}.png`}),{rootMargin:'400px'});
async function shrink(file){const im=await createImageBitmap(file),c=document.createElement('canvas');c.width=Math.min(420,im.width);c.height=Math.round(im.height*c.width/im.width);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}
async function upload(files,forced){
  const key=s=>s.toUpperCase().replace(/[^A-Z0-9◇?]/g,''), map=new Map([...all.map(c=>[key(c.code),c.code]),...boxes.map(b=>[key(boxKey(b)),boxKey(b)])]);let ok=0;const bad=[];
  for(const f of files){const code=forced||map.get(key(f.name.replace(/\.[^.]+$/,'')));
    try{if(!code)throw 0;const k=id(code),img=await shrink(f),t=Date.now(),b=F.writeBatch(db);
      b.set(F.doc(db,'imagens',k),{img});b.set(F.doc(db,'meta','fotos'),{[k]:t},{merge:true});await b.commit();S.cache[k]=img;S.fotos[k]=t;toast(`Enviando ${++ok}/${files.length}`)}
    catch(e){bad.push(f.name)}}
  redraw();drawBoxes();toast(`${ok} salvas`+(bad.length?` · falharam: ${bad.slice(0,3).join(', ')}`:''));
}
document.addEventListener('change',e=>{if(e.target.matches('[data-bulk]'))upload([...e.target.files]);
  if(e.target.matches('[data-import]')){const f=e.target.files[0];e.target.value='';importar(f)}});

/* preço de todas as cartas de uma raridade (modo edição, só admin) */
function bulkPrice(){
  if(!S.admin||!db)return;
  let d=$('#bulkPrice');if(!d){d=document.createElement('dialog');d.id='bulkPrice';document.body.append(d)}
  d.innerHTML=`<div class="account-card"><h3>Preço por raridade</h3><select class="control" id="bpR"><option value="">Escolha a raridade</option>${rarsOf('').map(r=>`<option value="${esc(r)}">${esc(r)} (${all.filter(c=>c.r==r).length})</option>`).join('')}</select>
    <input class="control" id="bpP" inputmode="decimal" placeholder="Preço em R$ (vazio remove o preço)" style="margin-top:8px">
    <p class="muted">Vale para todas as cartas dessa raridade, em todas as boxes.</p>
    <button class="primary-button" id="bpOk">Aplicar</button> <button class="soft-button" id="bpNo">Cancelar</button></div>`;
  $('#bpNo').onclick=()=>d.close();
  $('#bpOk').onclick=async()=>{
    const r=$('#bpR').value,x=$('#bpP').value.trim(),v=x?parseFloat(x.replace(',','.')):null;
    if(!r)return toast('Escolha a raridade');
    if(x&&!(v>=0))return toast('Preço inválido');
    const L=all.filter(c=>c.r==r);
    if(!confirm(`${v==null?'Remover o preço de':`Definir ${money(v)} para`} ${L.length} cartas ${r}?`))return;
    $('#bpOk').disabled=true;
    try{
      for(let i=0;i<L.length;i+=400){const w=F.writeBatch(db);
        L.slice(i,i+400).forEach(c=>{const ref=F.doc(db,'precos',id(c.code));v==null?w.delete(ref):w.set(ref,{p:v})});await w.commit()}
      L.forEach(c=>{const k=id(c.code);v==null?delete S.prices[k]:S.prices[k]={p:v}});
      d.close();redraw();toast(`${L.length} cartas ${r} atualizadas.`);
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
    const key=s=>String(s).toUpperCase().replace(/[^A-Z0-9◇?]/g,''),map=new Map(all.map(c=>[key(c.code),c.code])),q={};let skip=0;
    for(const[c,n]of Object.entries(d.owned)){const v=parseInt(n,10);if(!(v>0))continue;const code=map.get(key(c));code?q[code]=v:skip++}
    const n=Object.keys(q).length,cur=Object.keys(S.own).length;
    if(!n)return toast('Nenhuma carta reconhecida no arquivo.');
    if(!confirm(`Importar ${n} cartas${skip?` (${skip} não reconhecidas serão ignoradas)`:''}?\nIsso substitui a sua coleção atual (${cur} cartas).`))return;
    await F.setDoc(F.doc(db,'colecoes',S.user.uid),{q});
    S.own=q;draw('checklist');toast(`${n} cartas importadas.`);
  }catch(err){console.error(err);toast('Erro ao ler o arquivo JSON.')}
}

document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act;
  if(act=='edit'){S.edit=!S.edit;redraw();drawBoxes();return}
  if(act=='boxlogo'){if(!S.admin)return;const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>upload([i.files[0]],b.dataset.key);i.click();return}
  if(act=='del'){return apagarPergunta(b)}
  if(act=='bulkprice'){return bulkPrice()}
  if(act=='export'){return exportar()}
  const code=b.closest('.card-item').dataset.code, k=id(code);
  try{
    if(act=='img'){if(S.admin&&S.edit){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>upload([i.files[0]],code);i.click()}
      else{const im=b.querySelector('img');if(im){$('#zoom img').src=im.src;$('#zoom').showModal()}}return}
    if(act=='price'){if(!S.admin||!S.edit)return;const c=cards.get(code),cur=price(c),t=prompt('Preço (R$) — deixe vazio para remover o preço',cur==null?'':String(cur).replace('.',','));if(t===null)return;
      const x=t.trim();if(!x){delete S.prices[k];await F.deleteDoc(F.doc(db,'precos',k));redraw();return}
      const v=parseFloat(x.replace(',','.'));if(!(v>=0))return toast('Preço inválido');
      S.prices[k]={p:v};await F.setDoc(F.doc(db,'precos',k),S.prices[k]);redraw();return}
    if(!S.user)return toast('Ainda conectando…');
    if(act=='heart'){b.disabled=true;const on=!S.wish.has(code),w=F.writeBatch(db),ref=F.doc(db,'usuarios',S.user.uid,'desejos',k);
      on?w.set(ref,{code}):w.delete(ref);w.set(F.doc(db,'coracoes',k),{n:F.increment(on?1:-1)},{merge:true});await w.commit();
      on?S.wish.add(code):S.wish.delete(code);return redraw()}
    const q=Math.max(0,(S.own[code]||0)+(act=='plus'?1:-1));q?S.own[code]=q:delete S.own[code];draw('checklist');
    await F.setDoc(F.doc(db,'colecoes',S.user.uid),{q:S.own});
  }catch(err){console.error(err);b.disabled=false;toast('Não foi possível salvar.')}
});

/* aba Boxes: logo, pull rate, pacotes e cartas de cada box (dados em boxes.js) */
const slug=b=>b.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''), boxKey=b=>'box-'+slug(b);
const GRUPOS={'Main':'Brilliant-Bright Moon','Rainbow':'Rainbow','Fun Moments':'Fun Moments','Especial':'Especiais','Decks & Boxes':'Decks e Boxes','Promo':'Promos'};
const boxCount={};all.forEach(c=>c.boxes.forEach(b=>boxCount[b]=(boxCount[b]||0)+1));
const logoIO=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;logoIO.unobserve(e.target);
  const k=e.target.dataset.logo;
  try{if(S.fotos[k]&&!S.cache[k]&&db)S.cache[k]=(await F.getDoc(F.doc(db,'imagens',k))).data()?.img}catch{}
  const im=new Image();im.alt='';im.onload=()=>e.target.append(im);im.src=S.cache[k]||`img/${k}.png`}),{rootMargin:'300px'});
function drawBoxes(){
  const el=$('#boxList');if(!el)return;const edit=S.admin&&S.edit;
  const tools=S.admin?`<div class="chips tools"><button class="subtab ${S.edit?'active':''}" data-act="edit">✏️ ${S.edit?'Pronto':'Editar logos'}</button><label class="subtab">📷 Várias logos<input type="file" multiple accept="image/*" data-bulk hidden></label></div>`:'';
  el.innerHTML=tools+[...new Set(boxes.map(b=>meta[b].group))].map(g=>`<h3 class="box-group">${esc(GRUPOS[g]||g)}</h3><div class="box-grid">`
    +boxes.filter(b=>meta[b].group==g).map(b=>`<div class="box-tile" data-box="${esc(b)}"><div class="box-logo" data-logo="${esc(boxKey(b))}"><span>${esc(b)}</span></div><div class="box-name">${esc(b)}</div><div class="box-sub">${esc(meta[b].date)} · ${boxCount[b]||0} cartas</div>${edit?`<button class="soft-button" data-act="boxlogo" data-key="${esc(boxKey(b))}">📷 Trocar logo</button>`:''}</div>`).join('')+'</div>').join('');
  el.querySelectorAll('[data-logo]').forEach(x=>logoIO.observe(x));
}
function boxInfo(b){
  const I=(window.BOX_INFO||{})[b]||{}, M=meta[b], got=I.pull||{}, cnt={};
  all.forEach(c=>{if(c.boxes.includes(b))cnt[c.r]=(cnt[c.r]||0)+1});
  const rs=[...new Set([...Object.keys(cnt),...Object.keys(got)])].sort((x,y)=>rarRank(x)-rarRank(y)||x.localeCompare(y));
  const val=v=>v==null||v===''?'—':esc(v);
  $('#boxInfo').innerHTML=`<div class="box-head"><div class="box-logo big" data-logo="${esc(boxKey(b))}"><span>${esc(b)}</span></div><div><h3>${esc(b)}</h3><p class="muted">${esc(M.date)} · ${esc(GRUPOS[M.group]||M.group)}</p>
    <div class="box-stats"><div><b>${val(I.pacotes)}</b><span>pacotes por box</span></div><div><b>${val(I.cartas)}</b><span>cartas por pacote</span></div><div><b>${boxCount[b]||0}</b><span>cartas diferentes</span></div></div>${I.nota?`<p class="muted">${esc(I.nota)}</p>`:''}</div></div>
    <h3>Pull rate</h3>${Object.keys(got).length?'':'<p class="muted">Pull rate ainda não cadastrado para esta box.</p>'}
    <div class="table-wrap"><table class="pull-table"><thead><tr><th>Raridade</th><th>Pull rate</th><th>Cartas na box</th></tr></thead><tbody>${rs.map(r=>`<tr><td>${esc(r)}</td><td>${val(got[r])}</td><td>${cnt[r]||'—'}</td></tr>`).join('')}</tbody></table></div>`;
  $('#boxInfo').querySelectorAll('[data-logo]').forEach(x=>logoIO.observe(x));
}
function openBox(b){
  const f=S.f.boxcards,el=$('[data-view=boxcards]');f.box=b;f.r='';f.q='';f.sort='';f.by='rar';f.dir='asc';f.n=60;
  el.querySelector('[data-k=q]').value='';el.querySelector('[data-k=sort]').value='';
  el.querySelector('[data-k=r]').innerHTML=rarOpts(rarsOf(b),'');
  const bs=el.querySelector('[data-k=box]');bs.value=b;bs.hidden=true;
  $('#boxList').hidden=true;$('#boxDetail').hidden=false;boxInfo(b);draw('boxcards');scrollTo(0,0);
}
$('#boxList').onclick=e=>{if(e.target.closest('[data-act],[data-bulk],label'))return;const t=e.target.closest('[data-box]');if(t)openBox(t.dataset.box)};
$('#boxBack').onclick=()=>{S.f.boxcards.box='';$('#boxDetail').hidden=true;$('#boxList').hidden=false};

/* conta */
function account(first=false){
  const el=$('#account');const logged=S.user&&!S.user.anon;$('#accountTab').textContent=logged?S.user.nome:'Entrar';
  if(!db){el.innerHTML='<p>Configure o Firebase em config.js para ativar as contas.</p>';return}
  if(logged){el.innerHTML=`<div class="account-card"><h3>${esc(S.user.nome)}</h3><h4>Meu checklist</h4><div class="chips"><button class="soft-button" data-act="export">⬇️ Exportar checklist (.json)</button> <label class="soft-button">⬆️ Importar checklist<input type="file" accept=".json,application/json" data-import hidden></label></div><button class="soft-button" id="out">Sair</button><div id="users"></div></div>`;$('#out').onclick=()=>A.signOut(auth);if(S.admin)users();return}
  el.innerHTML=`<form class="account-card"><p>A conta é opcional.</p><input class="control" name="u" placeholder="Usuário" autocomplete="username" required><input class="control" name="p" type="password" placeholder="Senha (mín. 6)" minlength="6" required>${first?'<input class="control" name="p2" type="password" placeholder="Repita a senha" required>':''}
  <button class="primary-button">${first?'Criar conta':'Entrar'}</button> <button type="button" class="soft-button">${first?'Já tenho conta':'Primeiro acesso'}</button>${first?'':'<p><button type="button" class="community-link" id="forgot">Esqueceu a senha?</button></p><div id="forgotBox" hidden></div>'}</form>`;
  if(!first)$('#forgot').onclick=()=>{const b=$('#forgotBox'),L=window.DISCORD_ADMINS||[];b.hidden=!b.hidden;
    b.innerHTML='<p>Chame um admin no Discord e informe o seu usuário.</p>'+(L.map(x=>`<p>${x.id?`<a href="https://discord.com/users/${esc(x.id)}" target="_blank" rel="noopener">${esc(x.nome)}</a>`:esc(x.nome)}</p>`).join('')||'<p>Contato ainda não cadastrado.</p>')};
  el.querySelector('.soft-button').onclick=()=>account(!first);
  el.querySelector('form').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),u=d.u.trim().toLowerCase(),mail=u+'@lixie.local';
    if(!/^[a-z0-9_]{3,20}$/.test(u))return toast('Usuário: 3 a 20 letras, números ou _');
    if(first&&d.p!=d.p2)return toast('As senhas não são iguais');
    try{
      if(first&&auth.currentUser?.isAnonymous){await A.linkWithCredential(auth.currentUser,A.EmailAuthProvider.credential(mail,d.p));await auth.currentUser.getIdToken(true);location.reload()}
      else await(first?A.createUserWithEmailAndPassword:A.signInWithEmailAndPassword)(auth,mail,d.p)}
    catch(x){toast(x.code=='auth/email-already-in-use'?'Esse usuário já existe':'Usuário ou senha incorretos, ou sem conexão')}};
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
    const [s,b]=await Promise.all([F.getDocs(F.query(F.collection(db,'usuarios'),F.where('nome','>=',q),F.where('nome','<=',q+'\uf8ff'),F.limit(10))),F.getDocs(F.collection(db,'banidos'))]);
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
    if(act=='loja')await F.updateDoc(F.doc(db,'usuarios',uid),{loja:row.dataset.loja!='1'});
    else if(act=='ban'){
      if(row.dataset.ban=='1')await F.deleteDoc(F.doc(db,'banidos',uid));
      else{if(!confirm(`Banir ${nome}?`))return;await F.setDoc(F.doc(db,'banidos',uid),{nome,t:F.serverTimestamp()})}}
    else if(act=='del'){
      if(!confirm(`Excluir ${nome}? O perfil e a coleção dele são apagados e a conta fica bloqueada.`))return;
      const w=F.writeBatch(db);w.delete(F.doc(db,'usuarios',uid));w.delete(F.doc(db,'colecoes',uid));w.set(F.doc(db,'banidos',uid),{nome,excluido:true,t:F.serverTimestamp()});await w.commit()}
    toast('Pronto.');findUsers($('#usq').value);
  }catch(err){console.error(err);toast('Não foi possível concluir.')}
}
async function sellers(){const el=$('#sellers');if(!el)return;const s=await F.getDocs(F.query(F.collection(db,'usuarios'),F.where('loja','==',true)));
  el.innerHTML=s.docs.map(d=>`<div class="seller-card">${esc(d.data().nome)}</div>`).join('')}
async function apagarPergunta(b){
  if(!confirm('Apagar esta pergunta e todas as respostas?'))return;
  try{const id=b.dataset.id,rs=await F.getDocs(F.collection(db,'perguntas',id,'respostas'));
    await Promise.all(rs.docs.map(r=>F.deleteDoc(r.ref)));await F.deleteDoc(F.doc(db,'perguntas',id));toast('Pergunta apagada.');qa()}
  catch(err){console.error(err);toast('Não foi possível apagar.')}
}

/* perguntas: 1 por hora (conferido pelas regras); respostas sem limite */
async function qa(){
  const el=$('#qa');if(!S.user){el.innerHTML='<p>Conectando…</p>';return}
  const s=await F.getDocs(F.query(F.collection(db,'perguntas'),F.orderBy('t','desc'),F.limit(50)));
  el.innerHTML=(S.user.anon?`<input class="control" id="qnome" maxlength="40" placeholder="Seu nome (opcional)" value="${esc(S.nome||'')}">`:'')+`<form class="question-form" id="ask"><textarea class="control" maxlength="1500" required placeholder="Sua pergunta"></textarea><button class="primary-button">Perguntar</button></form>`
    +s.docs.map(d=>`<div class="question-row"><h4>${esc(d.data().nome)}${d.data().adm?' · admin':''}</h4><p>${esc(d.data().texto)}</p><button data-q="${d.id}">Ver respostas / responder</button>${S.admin?` <button class="danger" data-act="del" data-id="${d.id}">Apagar</button>`:''}<div></div></div>`).join('');
  if($('#qnome'))$('#qnome').oninput=e=>S.nome=e.target.value;
  const msg=texto=>({texto,adm:S.admin,nome:S.user.anon?(S.nome?.trim()||'Anônimo'):S.user.nome,uid:S.user.uid,t:F.serverTimestamp()});
  $('#ask').onsubmit=async e=>{e.preventDefault();const w=F.writeBatch(db);w.set(F.doc(F.collection(db,'perguntas')),msg(e.target[0].value.trim()));w.set(F.doc(db,'limites',S.user.uid),{t:F.serverTimestamp()});
    try{await w.commit();qa()}catch{toast('Você já perguntou na última hora.')}};
  el.querySelectorAll('[data-q]').forEach(b=>b.onclick=async function open(){const col=F.collection(db,'perguntas',b.dataset.q,'respostas'),r=await F.getDocs(F.query(col,F.orderBy('t')));
    const box=b.nextElementSibling;box.innerHTML=r.docs.map(d=>`<div class="thread-entry"><b>${esc(d.data().nome)}${d.data().adm?' · admin':''}</b>: ${esc(d.data().texto)}</div>`).join('')+'<form><input class="control" required maxlength="1500" placeholder="Responder"></form>';
    box.querySelector('form').onsubmit=async e=>{e.preventDefault();await F.addDoc(col,msg(e.target[0].value.trim()));open()}});
}

function go(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==p));document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.page==p));if(p=='perguntas'&&db)qa()}
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>go(t.dataset.page));
$('#communityToggle').onclick=()=>$('#communityMenu').hidden=!$('#communityMenu').hidden;
views.forEach(setup);redraw();drawBoxes();account();

if(FIREBASE.apiKey){
  const u='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  const [app,f,a]=await Promise.all(['app','firestore','auth'].map(n=>import(u+n+'.js')));
  F=f;A=a;const ap=app.initializeApp(FIREBASE);db=F.getFirestore(ap);auth=A.getAuth(ap);
  const col=(n,fn)=>F.onSnapshot(F.collection(db,n),s=>{s.docs.forEach(d=>fn(d.id,d.data()));redraw()});
  col('coracoes',(k,d)=>S.hearts[k]=d.n);F.onSnapshot(F.collection(db,'precos'),s=>{S.prices={};s.docs.forEach(d=>S.prices[d.id]=d.data());redraw()});
  S.fotos=(await F.getDoc(F.doc(db,'meta','fotos'))).data()||{};redraw();drawBoxes();sellers();
  A.onAuthStateChanged(auth,async x=>{
    S.user=null;S.admin=S.edit=false;S.own={};S.wish=new Set();
    if(!x){account();redraw();A.signInAnonymously(auth).catch(()=>toast('Ative o login Anônimo no Firebase.'));return}
    {const anon=x.isAnonymous,nome=anon?'':x.email.split('@')[0],ref=F.doc(db,'usuarios',x.uid);
      if(!anon&&(await F.getDoc(F.doc(db,'banidos',x.uid))).exists()){toast('Esta conta está bloqueada.');return A.signOut(auth)}
      S.user={uid:x.uid,nome,anon};
      if(!anon){if(!(await F.getDoc(ref)).exists())await F.setDoc(ref,{nome,loja:false});
        S.admin=(await F.getDoc(F.doc(db,'admins',x.uid))).exists()}
      S.own=(await F.getDoc(F.doc(db,'colecoes',x.uid))).data()?.q||{};
      (await F.getDocs(F.collection(ref,'desejos'))).forEach(d=>S.wish.add(d.data().code))}
    account();redraw();drawBoxes();qa();
  });
}
