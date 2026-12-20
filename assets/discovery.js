const viewKey='isfit-preview.views.v1', queryKey='isfit-preview.queries.v1', foldedKey='isfit-preview.folded';
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·_\-–—]/g,'');
const escape=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const similar=[
 ['깔창','인솔'],['아치서포트','아치'],['아치지지','아치'],['통기성','통기'],['냄새제거','탈취'],
 ['장시간서서일하는사람','서서일'],['장시간서서일할때','서서일'],['서서일하는','서서일'],
 ['사이즈조정','사이즈조절'],['런닝','러닝'],['달리기','러닝'],['충격을흡수','충격흡수']
];
// Search translations are aliases only. Display names always come from the catalog.
const translations={
 '슈퍼':'super','공기순환':'airflow','장화용':'boots','물결':'wave','부드러운':'soft','컵형':'cup',
 '이중':'double','발바닥':'foot','돌기':'massage','스테인리스':'stainless','다층':'multilayer','원단':'fabric','보강':'reinforced',
 '도톰한':'thick','입체':'3d','통풍구':'vent','발가락분리형':'splittoe','작업화':'workshoes','항균':'antibacterial',
 '뒤꿈치':'heel','쓸림방지':'grip','패드':'pad','앞꿈치':'forefoot','발등안쪽':'instep','사이즈조절':'sizeadjustment',
 '지지':'support','펌프스':'pumps','고정':'fix','밴드':'band','통기성':'breathable','사란':'saran','섬유':'fiber',
 '피에샹테':'piedchante','플러스':'plus','탈취':'deodorizing','타월소재':'towel','물세척가능한':'washable',
 '실버':'silver','더블':'double','숯':'charcoal','규조토':'diatomite','프리미엄':'premium','고흡수':'absorbent',
 '워킹':'walking','젤':'gel','아치':'arch','트리니티':'trinity','쿠션':'cushion','인솔':'insole','스포츠':'sports',
 '슬림플렉스':'slimflex','충격흡수':'shockabsorption','서서일할때쓰는':'standing','많이걸을때쓰는':'walking',
 '엄지발가락':'bigtoe','볼':'ball','지압':'acupressure','바이오가드':'bioguard','박테록':'bacterock',
 '소프트':'soft','스텝':'step','프로밸런스':'probalance','애슬라이트':'athlelite','경량':'lightweight',
 '하이플라이':'highfly','바운드':'bound','애슬레틱스':'athletics','어린이용':'kids','엔조이':'enjoy',
 '풋':'foot','서포트':'support','에어':'air','메시':'mesh','발열':'heat','얇은':'thin','울':'wool','보온':'thermal',
 '서모':'thermo','털안감':'fur','플리스':'fleece','펠트':'felt','홋카이도':'hokkaido','양면':'reversible',
 '양모혼방':'woolblend','아이스':'ice','스파이크':'spike','미끄럼방지':'antislip','나사':'screw'
};
const evidenceTerms={
 'activity:running':'러닝 running','activity:walking':'걷기 워킹 walking','shoe:boots':'장화 boots',
 'shoe:work':'작업화 work shoes','shoe:dress':'구두 dress shoes','shoe:pumps':'펌프스 pumps',
 'purpose:sport':'스포츠 운동 sports','purpose:daily':'일상 daily','purpose:work':'작업용 working',
 'purpose:cold':'방한 winter','concern:odor':'냄새 방취 odor','concern:arch':'아치 arch',
 'concern:moisture':'습기 moisture','concern:heel':'뒤꿈치 heel','cushion:soft':'부드러운 soft'
};
// Original Japanese descriptions explicitly mention sneakers (スニーカー) or fatigue (疲れ/疲労).
const extraTerms={'138':'운동화 sneakers','134':'발 피로','144':'발 피로','1140':'발 피로','1061':'probalance athlelite'};
function expand(text){
 let s=normalize(text);
 for(const [from,to] of similar)s=s.replaceAll(from,to);
 return s;
}
export function searchIndex(products){
 const rows=products.map(p=>{
  const name=normalize(p.name);
  let english=name;
  for(const [ko,en] of Object.entries(translations))english=english.replaceAll(ko,en);
  const info=[p.summary,...p.features,...p.functions,...p.usage].join(' ');
  const fields=[p.model,'model'+p.model,p.category,p.categoryName,p.manufacturerName,english,
   'isfit'+english,extraTerms[p.model],...p.specs,...p.jan,info,
   ...Object.keys(p.recommendation.evidence).map(key=>evidenceTerms[key])].filter(Boolean).map(expand);
  return {p,name,fields};
 });
 return query=>{
  const key=expand(query);
  if(!key)return [];
  const words=query.trim().split(/\s+/).map(expand).filter(Boolean);
  const rank=({name,fields})=>name===key?4:name.startsWith(key)?3:name.includes(key)?2:
   fields.some(s=>s.includes(key))?1:words.length>1&&words.every(w=>name.includes(w)||fields.some(s=>s.includes(w)))?0:-1;
  return rows.map(row=>[rank(row),row.p]).filter(([score])=>score>=0).sort((a,b)=>b[0]-a[0]).map(([,p])=>p);
 };
}
function read(key){
 try{
  const list=JSON.parse(localStorage.getItem(key));
  return Array.isArray(list)?list.filter(v=>typeof v==='string'&&v.length<=100&&v.trim()):[];
 }catch{return [];}
}
function save(key,values){
 try{if(values.length)localStorage.setItem(key,JSON.stringify(values));else localStorage.removeItem(key);}catch{}
}
export function recent(list,item,limit=20){
 const set=new Set();
 return [item,...list].filter(v=>{
  if(!v||set.has(normalize(v)))return false;
  set.add(normalize(v));return true;
 }).slice(0,limit);
}
const pic=(p,index=0)=>`<img loading="${index<6?'eager':'lazy'}" src="${escape(p.image)}" width="320" height="320" alt="">`;
const closeButton='<button type="button" data-close aria-label="닫기">×</button>';
function make(tag,cls,html=''){
 const el=document.createElement(tag);el.className=cls;el.innerHTML=html;
 document.body.append(el);return el;
}
function modal(cls,title,html){
 const el=make('dialog','panel '+cls,html);
 el.setAttribute('aria-label',title);
 el.querySelector('[data-close]').onclick=()=>el.close();
 el.addEventListener('click',e=>{
  if(e.target!==el)return;
  const r=el.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();
 });
 return el;
}
function setupSearch(load){
 const open=document.querySelector('#open-search');
 const panel=modal('search-panel','상품 검색',`<div class="panel-top"><h2>상품 검색</h2>${closeButton}</div>
  <form role="search"><input type="search" aria-label="상품 검색어" maxlength="100" placeholder="어떤 인솔을 찾고 계신가요?" autocomplete="off" autofocus><button>검색</button></form>
  <div class="completions"></div><p class="match-count" role="status"></p><div class="matches"></div>`);
 const input=panel.querySelector('input'), results=panel.querySelector('.matches');
 const hints=panel.querySelector('.completions'), status=panel.querySelector('.match-count');
 let history=recent(read(queryKey),null,10),find;
 const chips=terms=>`<div class="terms">${terms.map(t=>`<button data-term="${escape(t)}">${escape(t)}</button>`).join('')}</div>`;
 const popular='<h3>추천 검색어</h3>'+chips(['아치','충격 흡수','워킹 젤','작업화','통기성','사이즈 조절']);
 const links='<div class="actions"><a class="text-link" href="/isfit-korea-preview/products/">전체 상품 보기</a><a class="button" href="/isfit-korea-preview/finder/">맞춤 인솔 추천받기 →</a></div>';
 function remember(){
  const q=input.value.trim();
  if(q){history=recent(history,q,10);save(queryKey,history);}
 }
 function render(){
  const q=input.value.trim();
  hints.replaceChildren();status.textContent='';panel.scrollTop=0;
  if(!q){
   results.innerHTML=popular+(history.length?`<div class="panel-top"><h3>최근 검색어</h3><button data-clear>전체 삭제</button></div>
    <div class="terms">${history.map((t,i)=>`<span><button data-term="${escape(t)}">${escape(t)}</button><button data-remove="${i}" aria-label="${escape(t)} 검색어 삭제">×</button></span>`).join('')}</div>`:'')+links;
   return;
  }
  if(!find){results.textContent='상품 정보를 불러오고 있습니다';return;}
  const matches=find(q);
  status.textContent=`“${q}” 검색 결과 · 총 ${matches.length}개의 상품을 찾았습니다.`;
  hints.innerHTML=chips(matches.slice(0,3).map(p=>p.name).filter(t=>t!==q));
  results.innerHTML=matches.length?`<div class="match-grid">${matches.map((p,i)=>`<a href="${escape(p.url)}">${pic(p,i)}
    <small>${escape(p.categoryName)}</small><strong>${escape(p.name)}</strong>
    <span>${escape(p.functions.slice(0,3).join(' · ')||p.summary)}</span><b>상세보기 ↗</b></a>`).join('')}</div>`+links:
    '<h3>검색하신 상품을 찾을 수 없습니다.</h3><p>다른 검색어를 입력하거나 맞춤 인솔 추천을 이용해 보세요.</p>'+popular+links;
 }
 async function start(){
  try{find=searchIndex(await load());render();}
  catch{status.textContent='상품을 불러올 수 없습니다';results.innerHTML='<button data-retry>다시 시도</button>';}
 }
 open.onclick=()=>{
  document.querySelector('#menu-toggle[aria-expanded="true"]')?.click();
  history=recent(read(queryKey),null,10);input.value='';render();panel.showModal();input.focus();
  if(!find)start();
 };
 input.oninput=render;
 input.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();panel.close();}};
 panel.querySelector('form').onsubmit=e=>{e.preventDefault();remember();render();input.blur();};
 panel.onclick=e=>{
  if(e.target.closest('.match-grid a'))remember();
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-retry'))return start();
  if(b.dataset.term){input.value=b.dataset.term;remember();render();}
  if(b.dataset.remove!==undefined||b.hasAttribute('data-clear')){
   history=history.filter((_,i)=>i!==Number(b.dataset.remove)&&!b.hasAttribute('data-clear'));
   save(queryKey,history);render();input.focus();
  }
 };
}
function setupViews(load){
 const current=document.querySelector('[data-product-id]')?.dataset.productId;
 document.body.classList.toggle('has-views',!!current||!!read(viewKey).length);
 const rail=make('aside','view-rail'), mobile=make('button','view-mobile',
  '<svg viewBox="0 0 24 24" width="23" height="23" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path fill="none" d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v6l4 2"/></svg>');
 mobile.setAttribute('aria-label','최근 본 상품');rail.setAttribute('aria-label','최근 본 상품');
 rail.hidden=mobile.hidden=true;
 const sheet=modal('view-sheet','최근 본 상품',`<div class="panel-top"><h2>최근 본 상품</h2>${closeButton}</div><div class="view-list"></div><button data-clear>전체 기록 삭제</button>`);
 let ids=[],byId,page=0,folded=read(foldedKey)[0]==='yes';
 function entry(id){
  const p=byId.get(id);
  return `<div class="view-item"><a href="${escape(p.url)}">${pic(p)}<span>${escape(p.name)}</span></a><button data-delete="${id}" aria-label="${escape(p.name)} 기록 삭제">×</button></div>`;
 }
 function show(){
  sheet.querySelector('.view-list').innerHTML=ids.map(entry).join('');
  if(!sheet.open)sheet.showModal();
 }
 function draw(){
  rail.hidden=mobile.hidden=!ids.length;
  document.body.classList.toggle('has-views',!!ids.length);
  rail.classList.toggle('folded',folded);
  if(!ids.length){sheet.close();rail.replaceChildren();return;}
  const pages=Math.ceil(ids.length/4);
  page=Math.min(page,pages-1);
  rail.innerHTML=folded?'<button data-fold aria-label="최근 본 상품 펼치기">최근 본 상품 ›</button>':
   `<button data-fold aria-label="최근 본 상품 접기">최근 본 상품 ‹</button>
   ${ids.slice(page*4,page*4+4).map(entry).join('')}
   <div class="view-nav"><button data-prev aria-label="이전 상품 목록" ${page?'':'disabled'}>‹</button>
   <span aria-live="polite">${page+1} / ${pages}</span><button data-next aria-label="다음 상품 목록" ${page+1<pages?'':'disabled'}>›</button></div>
   <button data-all>전체보기</button><button data-top>맨 위로 ↑</button>`;
  if(sheet.open)show();
 }
 function act(e){
  const button=e.target.closest('button');if(!button)return;
  const d=button.dataset;
  if('all' in d)return show();
  if('top' in d)return window.scrollTo(0,0);
  if('close' in d)return;
  if('fold' in d){folded=!folded;save(foldedKey,[folded?'yes':'no']);}
  if('prev' in d)page--;
  if('next' in d)page++;
  if('clear' in d||d.delete){
   ids=ids.filter(id=>!('clear' in d)&&id!==d.delete);save(viewKey,ids);
  }
  draw();
  if(sheet.open)sheet.querySelector('[data-close]').focus({preventScroll:true});
  else rail.querySelector('[data-'+Object.keys(d)[0]+']:not(:disabled)')?.focus({preventScroll:true});
 }
 rail.onclick=sheet.onclick=act;mobile.onclick=show;
 async function sync(visit){
  const stored=read(viewKey);
  if(!stored.length&&!visit){ids=[];draw();return;}
  try{
   byId=new Map((await load()).map(p=>[p.id,p]));
   ids=recent(read(viewKey).filter(id=>byId.has(id)),byId.has(visit)?visit:null);
   save(viewKey,ids);draw();
  }catch{if(!ids.length)document.body.classList.remove('has-views');}
 }
 sync(current);
 window.addEventListener('pageshow',e=>{if(e.persisted)sync(current);});
 window.addEventListener('storage',e=>{if(e.key===viewKey||!e.key)sync();});
}
export function initDiscovery(load){setupSearch(load);setupViews(load);}
