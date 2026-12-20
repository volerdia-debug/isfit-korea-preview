const emailPattern=/^[A-Za-z0-9_%+-]+(?:\.[A-Za-z0-9_%+-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
export function invalidField(data){
 if(!data.sender||data.sender.length>80||/[\x00-\x1f\x7f]/.test(data.sender))return ['sender','이름 또는 회사명을 입력해 주세요.'];
 if(data.email.length>254||!emailPattern.test(data.email))return ['email','답변받으실 이메일 주소를 정확히 입력해 주세요.'];
 if(data.phone&&(!/^\+?[\d() -]{7,24}$/.test(data.phone)||!/^\d{7,15}$/.test(data.phone.replace(/\D/g,''))))return ['phone','연락처를 확인해 주세요.'];
 if(data.message.length>2000)return ['message','문의 내용은 2,000자 이내로 작성해 주세요.'];
 if(data.consent!=='on')return ['consent','개인정보 수집 및 이용에 동의해 주세요.'];
}
export async function sendInquiry(endpoint,fields,request=fetch){
 const response=await request(endpoint,{method:'POST',body:new URLSearchParams(fields),
  credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw Error('transport');
 const result=await response.json();
 if(result.ok!==true||result.receipt!==fields.receipt)throw Error('unconfirmed');
}
export function initContact(load){
 const form=document.querySelector('#inquiry'), {endpoint,policy}=form.dataset;
 const live=!!(endpoint&&policy);
 const status=document.querySelector('#inquiry-status'),button=form.querySelector('button');
 const message=form.elements.message;
 const count=()=>document.querySelector('#length').textContent=message.value.length.toLocaleString('ko-KR')+' / 2,000';
 const id=new URLSearchParams(location.search).get('product');
 if(id)load().then(items=>{
  const p=items.find(p=>p.id===id);
  if(p&&!message.value&&!touched){message.value='문의 제품: '+p.name+'\n';count();}
 }).catch(()=>{});
 let started=Date.now(),receipt='',busy=false,touched=false;
 if(!live)button.textContent='입력 내용 확인하기 →';
 button.disabled=false;
 form.oninput=e=>{
  if(e.target===message)touched=true;
  count();receipt='';status.textContent='';e.target.removeAttribute('aria-invalid');e.target.removeAttribute('aria-describedby');
  if(e.target===message)message.setAttribute('aria-describedby','length');
 };
 form.onsubmit=async e=>{
  e.preventDefault();
  if(busy)return;
  const data=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
  const invalid=invalidField(data);
  if(invalid){
   const [key,text]=invalid,control=form.elements[key];
   status.textContent=text;control.setAttribute('aria-invalid','true');control.setAttribute('aria-describedby','inquiry-status');control.focus();return;
  }
  if(!live){status.textContent='입력 형식을 확인했습니다. 미리보기에서는 문의가 전송되지 않습니다.';return;}
  if(data.website||Date.now()-started<1800){status.textContent='입력 내용을 확인한 후 잠시 뒤 다시 시도해 주세요.';return;}
  busy=true;
  const controls=[...form.elements];
  controls.forEach(el=>el.disabled=true);
  status.textContent='문의 내용을 전송하고 있습니다.';
  try{
   receipt||=crypto.randomUUID();
   await sendInquiry(endpoint,{...data,receipt,policy,started});
   form.reset();count();receipt='';started=Date.now();
   status.textContent='문의가 정상적으로 접수되었습니다.\n담당자가 확인 후 입력하신 이메일로 답변드리겠습니다.';
  }catch{
   status.textContent='문의 접수 중 오류가 발생했습니다.\n잠시 후 다시 시도해 주세요.';
  }finally{
   controls.forEach(el=>el.disabled=false);busy=false;status.focus();
  }
 };
 if(location.hash==='#privacy')document.querySelector('#privacy').open=true;
}
