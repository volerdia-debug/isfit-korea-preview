import {initDiscovery} from './discovery.js';
import { recommendClosest } from './recommend.js';
import { finderSteps as steps, createFinderState, recommendationAnswers } from './finder.js';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
// A single timer prevents overlapping automatic/manual advances
const lightMotion=navigator.connection?.saveData || navigator.deviceMemory<=2 || navigator.hardwareConcurrency<=2;
const heroCarousel=$('.hero-carousel');
if(heroCarousel){
 const slides=[...heroCarousel.querySelectorAll('[data-hero-slide]')];
 const pages=heroCarousel.querySelector('.hero-pages');
 const scene=heroCarousel.closest('.hero');
 const reveal=index=>{
  scene.style.setProperty('--light',slides[index].dataset.sample);
  scene.style.setProperty('--position',index);
 };
 const controls=heroCarousel.querySelector('.hero-controls');
 const toggle=heroCarousel.querySelector('[data-hero-toggle]');
 const count=heroCarousel.querySelector('[data-hero-count]');
 const announcement=heroCarousel.querySelector('[data-hero-announcement]');
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 let index=0,timer,turn=null,paused=reducedMotion.matches||lightMotion,hovered=false,inView=!('IntersectionObserver' in window);
 const stop=()=>{clearTimeout(timer);timer=undefined;};
 function finishTurn(){
  if(!turn)return;
  const previous=turn;turn=null;
  previous.slide.hidden=true;previous.slide.inert=false;previous.slide.removeAttribute('aria-hidden');
  previous.slide.classList.remove('is-turning');previous.slide.style.removeProperty('transform-origin');
  previous.animation.cancel();previous.entrance.cancel();delete heroCarousel.dataset.turning;
 }
 function schedule(){stop();if(!paused&&!hovered&&inView&&!document.hidden)timer=setTimeout(()=>show(index+1),2000);}
 function show(next,manual=false){
  if(turn)return;
  const previous=index,direction=next<index?-1:1;
  index=(next+slides.length)%slides.length;
  reveal(index);
  slides.forEach((slide,i)=>slide.hidden=i!==index);
  if(previous!==index&&!lightMotion&&!reducedMotion.matches&&typeof slides[previous].animate==='function'){
   const outgoing=slides[previous];
   outgoing.hidden=false;outgoing.inert=true;outgoing.setAttribute('aria-hidden','true');
   outgoing.classList.add('is-turning');outgoing.style.transformOrigin=direction>0?'left center':'right center';
   heroCarousel.dataset.turning=direction>0?'next':'previous';
   const timing={duration:640,easing:'cubic-bezier(.23,.68,.24,1)',fill:'both'};
   const offset=direction*22;
   const animation=outgoing.animate([
    {transform:'none',opacity:1},
    {transform:`translate3d(${-offset}%,3%,-160px) rotateY(${-direction*12}deg)`,opacity:0}
   ],timing);
   const entrance=slides[index].animate([
    {transform:`translate3d(${offset}%,3%,-180px) rotateY(${direction*12}deg)`,opacity:0},
    {transform:'none',opacity:1}
   ],timing);
   const currentTurn={slide:outgoing,animation,entrance};turn=currentTurn;
   animation.finished.then(()=>{if(turn===currentTurn)finishTurn();},()=>{if(turn===currentTurn)finishTurn();});
  }
  heroCarousel.dataset.index=String(index);
  count.textContent=`${index+1} / ${slides.length}`;
  if(manual)announcement.textContent=`${index+1} / ${slides.length} · ${slides[index].querySelector('strong').textContent}`;
  schedule();
 }
 function updateToggle(){toggle.textContent=paused?'자동재생':'일시정지';toggle.setAttribute('aria-label',paused?'상품 자동재생 시작':'상품 자동재생 일시정지');schedule();}
 controls.dataset.ready='true';
 heroCarousel.querySelector('[data-hero-prev]').onclick=()=>{paused=true;updateToggle();show(index-1,true);};
 heroCarousel.querySelector('[data-hero-next]').onclick=()=>{paused=true;updateToggle();show(index+1,true);};
 // Entering the carousel by keyboard stops rotation until explicitly resumed
 heroCarousel.addEventListener('focusin',event=>{if(event.target!==toggle){paused=true;updateToggle();}});
 toggle.onclick=()=>{paused=!paused;updateToggle();};
 pages.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovered=true;stop();}});
 pages.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){hovered=false;schedule();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finishTurn();schedule();});
 window.addEventListener('pagehide',()=>{stop();finishTurn();});
 window.addEventListener('pageshow',schedule);
 reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)finishTurn();paused=reducedMotion.matches||lightMotion;updateToggle();});
 // Let readers see the product before it turns: partial/offscreen slides stay still.
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{inView=entries[0].intersectionRatio>=.75;if(!inView)finishTurn();schedule();},{threshold:[0,.75]}).observe(pages);
 show(0);updateToggle();
}
// Preserve WordPress product bookmarks while opening the relevant independent page
function followLegacyProductLink(){
 if(location.pathname !== '/isfit-korea-preview/products/')return;
 let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}
 if(!/^(catalog-|model-|sku-|walking$|gel$|washable$)/.test(id))return;
 const link=document.getElementById(id)?.querySelector('a[href]');
 if(link && link.origin === location.origin && link.pathname.startsWith('/isfit-korea-preview/products/'))location.replace(link.href);
}
window.addEventListener('hashchange',followLegacyProductLink);followLegacyProductLink();
const menu = $('#menu-toggle');
menu?.addEventListener('click', () => {const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); $('#main-nav').classList.toggle('open', open);});
document.addEventListener('keydown', e => {if(e.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true'){menu.click();menu.focus();}});
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
 const observer = new IntersectionObserver(entries => entries.forEach(e => {if(e.isIntersecting){e.target.classList.add('revealed');observer.unobserve(e.target);}}), {threshold:.06});
 $$('.reveal').forEach(e=>{e.classList.add('reveal-ready');observer.observe(e);});
}
const normalize = s => s.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,' ').trim();
const purpose = $('#purpose-filter');
function filterProducts(fromUrl=false){
 if(!purpose)return;
 if(fromUrl){const value=new URLSearchParams(location.search).get('purpose')||'';purpose.value=[...purpose.options].some(option=>option.value===value)?value:'';}
 let n=0;
 $$('.product-grid > .product-card').forEach(card=>{const visible=!purpose.value||card.dataset.purpose===purpose.value;card.hidden=!visible;if(visible)n++;});
 $('#result-count').textContent=`${n}개 상품`;$('#empty-products').hidden=n!==0;
 const u=new URL(location);u.searchParams.delete('q');purpose.value?u.searchParams.set('purpose',purpose.value):u.searchParams.delete('purpose');history.replaceState(null,'',u);
}
purpose?.addEventListener('change',()=>filterProducts());
$('#empty-reset')?.addEventListener('click',()=>{purpose.value='';filterProducts();purpose.focus();});
window.addEventListener('popstate',()=>filterProducts(true));filterProducts(true);
$('#article-search')?.addEventListener('input',e=>{let n=0;$$('.article-card').forEach(c=>{c.hidden=!normalize(c.textContent).includes(normalize(e.target.value));if(!c.hidden)n++;});$('#article-count').textContent=`${n}개 글`;});
const dialog=$('#image-dialog');
$$('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{const img=dialog.querySelector('img');img.src=b.dataset.zoom;img.alt=b.dataset.alt;dialog.showModal();}));
$('#close-image')?.addEventListener('click',()=>dialog.close());dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
let dataPromise;
const loadProducts=()=>dataPromise ||= fetch('/isfit-korea-preview/assets/products.json').then(r=>{if(!r.ok)throw Error('상품 정보를 불러올 수 없습니다');return r.json();}).catch(error=>{dataPromise=undefined;throw error;});
initDiscovery(loadProducts);
if($('#inquiry'))import('./contact.js').then(({initContact})=>initContact(loadProducts));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function resultCard(p,reasons=[]){return `<article class="product-card"><a class="product-image" href="${p.url}"><img src="${p.image}" alt="${escape(p.name)}" width="480" height="480" loading="lazy"></a><div class="card-body"><p class="eyebrow">${escape(p.categoryName)}</p><h3><a href="${p.url}">${escape(p.name)}</a></h3><p>${escape(p.summary)}</p>${reasons.length?`<ul class="reasons">${reasons.map(x=>`<li>${escape(x)}</li>`).join('')}</ul>`:''}<a class="button" href="${p.url}">상세보기 <span aria-hidden="true">↗</span></a><label class="compare-choice"><input type="checkbox" data-compare="${p.id}"> 비교에 담기</label></div></article>`;}
let selected=[];try{selected=JSON.parse(sessionStorage.getItem('isfit-preview-compare')||'[]').filter(x=>typeof x==='string').slice(0,3);}catch{}
function refreshCompare(){const link=$('#compare-link');if(link){link.hidden=selected.length===0;link.textContent=`선택한 제품 비교 ${selected.length}/3 →`;link.href='/isfit-korea-preview/compare/?ids='+selected.map(encodeURIComponent).join(',');}document.body.classList.toggle('has-comparison',selected.length>0);$$('[data-compare]').forEach(c=>c.checked=selected.includes(c.dataset.compare));}
document.addEventListener('change',e=>{if(!e.target.matches('[data-compare]'))return;const id=e.target.dataset.compare;if(e.target.checked){if(selected.length===3){e.target.checked=false;$('#compare-status').textContent='최대 3개까지 비교할 수 있습니다';return;}selected.push(id);}else selected=selected.filter(x=>x!==id);try{sessionStorage.setItem('isfit-preview-compare',JSON.stringify(selected));}catch{}refreshCompare();});refreshCompare();
const quiz=$('#quiz');
const finder=createFinderState(new URLSearchParams(location.search).get('purpose'));
let quizRenderVersion=0;
// Home is question 1 of the same flow, with no extra submit action
const finderStart=$('.finder-start');
if(finderStart){
 let leaving=false;
 finderStart.addEventListener('submit',event=>event.preventDefault());
 finderStart.querySelectorAll('input').forEach(input=>input.addEventListener('click',()=>{
  if(leaving)return;
  leaving=true;
  finderStart.querySelectorAll('input').forEach(other=>{other.checked=other===input;other.disabled=true;});
  setTimeout(()=>{location.href='/isfit-korea-preview/finder/?purpose='+encodeURIComponent(input.value);},200);
 }));
 window.addEventListener('pageshow',()=>{leaving=false;finderStart.querySelectorAll('input').forEach(input=>{input.disabled=false;input.checked=false;});});
}
const techTabs=$$('[data-tech]');
function selectTechnology(tab){
 techTabs.forEach(item=>{const active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;document.getElementById(item.getAttribute('aria-controls')).hidden=!active;});
}
techTabs.forEach((tab,index)=>{
 tab.addEventListener('click',()=>selectTechnology(tab));
 tab.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?techTabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+techTabs.length)%techTabs.length;
  selectTechnology(techTabs[next]);techTabs[next].focus();
 });
});
function answerSummary(){
 const rows=steps.map((s,index)=>{
  const answer=s.options.find(([value])=>value===finder.answers[s.key]);
  if(!answer)return '';
  return `<li><span><strong>${s.label}</strong> ${escape(answer[1])}</span><button type="button" data-edit="${index}" aria-label="${s.label} 수정">수정</button></li>`;
 }).join('');
 return `<section class="quiz-summary" aria-label="내가 선택한 조건"${rows?'':' hidden'}><h3>내가 선택한 조건</h3><ul>${rows}</ul></section>`;
}
function bindEdits(){quiz.querySelectorAll('[data-edit]').forEach(button=>button.onclick=()=>{if(finder.edit(Number(button.dataset.edit)))renderQuiz();});}
function focusQuiz(){quiz.querySelector('h2').focus({preventScroll:true});quiz.scrollIntoView({block:'start',behavior:'instant'});}
function renderQuiz(initial=false){
 quizRenderVersion++;
 const s=steps[finder.step];
 quiz.dataset.step=String(finder.step+1);
 quiz.innerHTML=`${answerSummary()}<div class="quiz-progress"><span>STEP ${String(finder.step+1).padStart(2,'0')}</span><span>${finder.step+1} / ${steps.length}</span></div><progress max="${steps.length}" value="${finder.step+1}" aria-label="추천 질문 진행률"></progress><h2 tabindex="-1">${s.title}</h2><p class="quiz-hint">선택하면 다음 단계로 자동 이동합니다</p><div class="quiz-options" role="group" aria-label="${s.title}">${s.options.map(([v,t])=>`<button type="button" class="quiz-option" data-value="${v}" aria-pressed="${finder.answers[s.key]===v}"><span>${t}</span><span class="quiz-check" aria-hidden="true">✓</span></button>`).join('')}</div>${finder.step>0?'<div class="quiz-actions"><button type="button" id="quiz-back">이전</button></div>':''}`;
 if(!initial)focusQuiz();
 bindEdits();
 quiz.querySelectorAll('[data-value]').forEach(button=>button.addEventListener('click',event=>{
  if(event.detail>1)return;
  finder.choose(button.dataset.value,()=>{
   quiz.querySelectorAll('[data-value]').forEach(option=>{option.setAttribute('aria-pressed',String(option===button));option.disabled=true;});
   quiz.querySelector('.quiz-summary').outerHTML=answerSummary();
   quiz.querySelectorAll('[data-edit],#quiz-back').forEach(control=>control.disabled=true);
  },()=>{if(finder.step===steps.length)showResults();else renderQuiz();});
 }));
 const back=$('#quiz-back');if(back)back.onclick=()=>{if(finder.back())renderQuiz();};
}
async function showResults(){
 const version=++quizRenderVersion;
 quiz.dataset.step='results';
 quiz.innerHTML=answerSummary()+'<p role="status">확인된 상품 정보와 조건을 비교하고 있습니다</p>';
 bindEdits();
 try{
  const products=await loadProducts(),results=recommendClosest(products,recommendationAnswers(finder.answers));
  if(version!==quizRenderVersion)return;
  const hasFallback=results.some(r=>!r.exact);
  quiz.innerHTML=`${answerSummary()}<p class="eyebrow">YOUR FIT</p><h2 tabindex="-1">${hasFallback?'선택한 조건과 가까운 제품':'선택한 조건으로 살펴볼 제품'}</h2><p>${hasFallback?'모든 조건이 일치하는 제품은 없어, 확인된 용도와 기능이 가장 가까운 제품을 골랐습니다 일치가 확인되지 않은 조건은 각 제품에 따로 표시했습니다':'제조사가 안내한 용도와 기능을 기준으로 골랐습니다'}</p><p class="fine">구매 전 제품 규격과 신발 안쪽 공간을 확인해 주세요 이 결과는 의료 진단이나 치료를 위한 안내가 아닙니다</p><div class="grid results">${results.map(r=>resultCard(r.product,r.reasons)).join('')}</div><div class="actions"><a class="button" href="/isfit-korea-preview/support/#purchase">제품 문의</a><a class="text-link" href="/isfit-korea-preview/compare/">선택 제품 비교 →</a></div>`;
  bindEdits();focusQuiz();refreshCompare();
 }catch{
  if(version!==quizRenderVersion)return;
  dataPromise=undefined;
  quiz.dataset.step='error';
  quiz.innerHTML=answerSummary()+'<h2 tabindex="-1">상품 정보를 불러오지 못했습니다</h2><p role="alert">선택한 답변은 유지됩니다 잠시 후 다시 불러와 주세요</p><div class="actions"><button type="button" id="quiz-retry">상품 정보 다시 불러오기</button><a class="button" href="/isfit-korea-preview/support/">고객 지원</a></div>';
  bindEdits();focusQuiz();$('#quiz-retry').onclick=showResults;
 }
}
if(quiz)renderQuiz(true);
const compare=$('#comparison');if(compare)loadProducts().then(products=>{const ids=(new URLSearchParams(location.search).get('ids')||selected.join(',')).split(',').slice(0,3);const ps=ids.map(id=>products.find(p=>p.id===id)).filter(Boolean);compare.innerHTML=ps.length?`<div class="table-scroll"><table><caption class="sr-only">선택한 제품의 기능과 규격 비교</caption><thead><tr><th scope="col">비교 항목</th>${ps.map(p=>`<th scope="col"><img src="${p.image}" alt="" width="180" height="180"><a href="${p.url}">${escape(p.name)}</a></th>`).join('')}</tr></thead><tbody>${[['주요 특징','summary'],['확인된 기능','functions'],['규격·옵션','specs']].map(([title,k])=>`<tr><th scope="row">${title}</th>${ps.map(p=>`<td>${escape(Array.isArray(p[k])?p[k].join(' · '):p[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p>제품 목록에서 최대 3개 상품을 비교에 담아 주세요</p><a class="button" href="/isfit-korea-preview/products/">상품 선택하기</a>';}).catch(()=>compare.textContent='비교 정보를 불러오지 못했습니다 새로고침해 주세요');
$$('[data-purchase]').forEach(a=>a.addEventListener('click',()=>{document.dispatchEvent(new CustomEvent('isfit:purchase-click',{detail:{productId:a.dataset.purchase,destination:a.href}}));}));

// Studio motion is driven by the native scroll position, including the mobile history scroller.
{
 const header=document.querySelector('.site-header');
 const hero=document.querySelector('.hero');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const precise=matchMedia('(hover:hover) and (pointer:fine)');
 const limited=lightMotion;
 const interior=document.body.classList.contains('inside');
 const dark=interior?[]:[...document.querySelectorAll('.hero,.finder-section,.technology-section,.brand-editorial,.site-footer,.page-intro')];
 const animated=[...document.querySelectorAll('.hero,.tech-visual,.brand-panorama,.editorial-category,.product-main-photo,.cover-art,.journal-hero')];
 const active=new Set();
 let pending=0;
 const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
 function frame(){
  pending=0;
  const y=Math.max(scrollY,document.body.scrollTop);
  const viewport=Math.min(innerHeight,document.body.clientHeight||innerHeight);
  const headY=header.getBoundingClientRect().bottom-8;
  const bounds=dark.map(el=>el.getBoundingClientRect());
  const at=pos=>interior||bounds.some(box=>box.top<pos&&box.bottom>pos);
  const boxes=[...active].map(el=>[el,el.getBoundingClientRect()]);
  header.classList.toggle('scrolled',y>8);
  header.classList.toggle('on-dark',at(headY));
  document.body.classList.toggle('rail-dark',at(viewport*.5));
  for(const [el,box] of boxes){
   const p=el===hero?clamp(-box.top/box.height):clamp((viewport-box.top)/(viewport+box.height));
   el.classList.toggle('in-scene',box.bottom>0&&box.top<viewport&&!document.hidden);
   el.style.setProperty('--s',limited||reduced.matches?'0':(p*p*(3-2*p)).toFixed(4));
  }
 }
 function requestFrame(){if(!pending)pending=requestAnimationFrame(frame);}
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>{
   for(const e of entries){
    if(e.isIntersecting)active.add(e.target);
    else{active.delete(e.target);e.target.classList.remove('in-scene');}
   }
   requestFrame();
  });
  animated.forEach(el=>io.observe(el));
 }else animated.forEach(el=>active.add(el));
 for(const el of [window,document.body])el.addEventListener('scroll',requestFrame,{passive:true});
 window.addEventListener('resize',requestFrame);
 window.addEventListener('pageshow',requestFrame);
 document.addEventListener('visibilitychange',requestFrame);
 reduced.addEventListener('change',requestFrame);
 if(hero){
  const position=(x,y)=>{
   hero.style.setProperty('--x',x.toFixed(3));
   hero.style.setProperty('--y',y.toFixed(3));
  };
  hero.addEventListener('pointermove',e=>{
   if(limited||reduced.matches||!precise.matches)return;
   const b=hero.getBoundingClientRect();
   position(2*(e.clientX-b.left)/b.width-1,2*(e.clientY-b.top)/b.height-1);
  },{passive:true});
  hero.addEventListener('pointerleave',()=>position(0,0));
  reduced.addEventListener('change',()=>position(0,0));
  if(limited)hero.classList.add('still');
  if(!reduced.matches&&!limited&&!location.hash){
   try{
    if(!sessionStorage.getItem('isfit-studio-intro')){
     sessionStorage.setItem('isfit-studio-intro','1');
     const intro=document.createElement('div');
     intro.className='studio-intro';intro.setAttribute('aria-hidden','true');
     intro.append(document.querySelector('.brand-link img').cloneNode());
     document.body.append(intro);
     intro.onanimationend=e=>{if(e.target===intro)intro.remove();};
     setTimeout(()=>intro.remove(),1000);
    }
   }catch{}
  }
 }
 frame();
}
