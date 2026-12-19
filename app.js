'use strict';
const R=globalThis.TASTE_RECORDS;
const endpoint=globalThis.TASTE_CONFIG.endpoint;
const onlineReady=location.protocol==='https:' && /^https:\/\//.test(endpoint);
const $=id=>document.getElementById(id);
const el=(tag,value,cls)=>{const n=document.createElement(tag); if(value)n.textContent=value;if(cls)n.className=cls;return n;};
const link=(title,url)=>{const a=el('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
const btn=(label,fn)=>{const b=el('button',label);b.type='button';b.addEventListener('click',fn);return b;};
function route(){
 const key=location.hash.slice(1),name=Object.hasOwn(backgrounds,key)?key:'assistant';
 document.querySelectorAll('.view').forEach(n=>n.hidden=n.id!==name);
 document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+name?'page':'false'));
 document.body.dataset.view=name;
 landscape(name,"high").then(img=>{if(img && currentView()===name && $("scene").firstChild!==img)$("scene").replaceChildren(img)});
 window.scrollTo(0,0);
}
window.onhashchange=route;route();
for(let i=0;i<(innerWidth<760?6:10);i++){
 const leaf=el('i');leaf.style.cssText='left:'+Math.random()*98+'%;animation-duration:'+(9+Math.random()*11)+'s;animation-delay:-'+Math.random()*20+'s';$('leaves').append(leaf);
}
function settings(){
 const root=document.documentElement;
 root.style.setProperty('--paper','rgba(255,252,243,'+document.getElementById('opacity').value/100+')');document.getElementById('percent').value=document.getElementById('opacity').value+'%';
 root.style.fontSize=$('size').value=$('scale').value+'px';
 root.style.fontFamily=['"Songti SC",SimSun,"Noto Serif CJK SC",serif','KaiTi,STKaiti,"Kaiti SC",cursive','"PingFang SC","Microsoft YaHei",sans-serif'][$('font').selectedIndex];
 root.classList.toggle('still',$('still').checked);
}
for(const id of ['font','scale','opacity','still']){
 const n=$(id),prop=id==='still'?'checked':'value';
 try{const v=localStorage['taste-'+id];if(v)n[prop]=JSON.parse(v)}catch{}
 n.oninput=()=>{settings();try{localStorage['taste-'+id]=JSON.stringify(n[prop])}catch{}};
}
settings();
document.onclick=e=>{if(!e.target.closest('details'))document.querySelector('details').open=false};
function prepare(r){
 location.hash='assistant';route();$('question').value=r.question;$('question').focus();
}
function cards(q=''){
 const list=$('cards');list.replaceChildren();
 R.filter(r=>[r.title,r.author,r.lines,r.food,r.poem,r.theme,r.science,...r.tags].join(' ').includes(q.trim())).forEach(r=>{
 const c=el('article');c.append(el('small',r.food+'　／　'+r.theme),el('h2',r.title),el('blockquote',r.lines),el('p',r.author+' '+r.poem),btn('读古今食事 →',()=>{read(r);location.hash='culture'}));list.append(c);
 });
 if(!list.childElementCount)list.append('没有找到，试试“苏轼”或“褐变”。');
}
function read(r){
 const c=el('article'),cols=el('div',null,'cols');
 for(const [name,body] of [['诗里的滋味',r.culture],[r.theme,r.science]]){
 const d=el('div');d.append(el('h2',name),el('p',body));cols.append(d)}
 c.append(el('blockquote',r.lines),el('small',r.author+' '+r.poem),cols,el('p',r.limit,'note'),btn('问助手　'+r.question,()=>prepare(r)));
 $('culture-list').replaceChildren(c);
 Array.from($('choices').children).forEach(b=>b.setAttribute('aria-pressed',b.textContent===r.food));
}
for(const r of R){
 $('choices').append(btn(r.food,()=>read(r)));
 const c=el('article');c.append(el('h2',r.food+' · '+r.theme),el('small','诗文'+(r.tags.length===1?'检索':'原文')),link(r.poem+' ↗',r.poetry_url),el('small','科学资料'),link(r.science_name+' ↗',r.science_url));$('sources-list').append(c);
}
cards();read(R[0]);$('search').oninput=e=>cards(e.target.value);
let index=0,historyList=[],controller;
$('face').onclick=()=>face(faces[++index%faces.length]);
function bubble(value,cls){
 const n=el('div',value,cls);$('messages').append(n);n.scrollIntoView({block:'nearest'});return n;
}
$('reset').onclick=()=>{
 controller?.abort();controller=null;historyList=[];$('messages').replaceChildren();$('assistant').classList.remove('active');$('send').disabled=false;$('question').value='';face('assistant');
};
$('question').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(min-width:761px)').matches){e.preventDefault();$('chat').requestSubmit()}};
$('chat').onsubmit=async e=>{
 e.preventDefault();const question=$('question').value.trim();if(!question||controller)return;
 $('assistant').classList.add('active');
 if(!onlineReady){$('messages').replaceChildren();bubble('请在已发布的 HTTPS 网站上使用自由问答。','reply');return}
 const job=controller=new AbortController(),timer=setTimeout(()=>job.abort(),45000);
 $('send').disabled=true;$('question').value='';face('thinking');bubble(question,'you');const answer=bubble('正在思考…','reply');
 try{
 const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,topic:'',history:historyList,mode:'free'}),signal:job.signal});
 const data=await res.json().catch(()=>({}));if(controller!==job)return;
 const errors={site_limit_minute:'请稍等一分钟再问。',site_limit_day:'今日额度已用完。',public_paused:'公开问答已暂停。',not_configured:'在线服务尚未配置。'};
 if(!res.ok)throw Error(errors[data.error]||'在线请求失败（HTTP '+res.status+'）。');
 if(typeof data.answer!=='string'||!data.answer.trim()||(data.mode&&data.mode!=='free'))throw Error('接口未返回自由问答内容。');
 answer.textContent=data.answer;historyList=[...historyList,{role:'user',content:question},{role:'assistant',content:data.answer}].slice(-4);face('smile');
 }catch(err){
 if(controller!==job)return;
 face('sad');answer.textContent=job.signal.aborted?'回答超时。':err.message.endsWith('。')?err.message:'无法连接在线服务，请检查网络或接口设置。';
 answer.append(btn('重新编辑',()=>{$('question').value=question;$('question').focus()}));
 }finally{clearTimeout(timer);if(controller===job){controller=null;$('send').disabled=false;$('messages').scrollTop=answer.offsetTop-$('messages').offsetTop}}
};

let selectedFace='assistant';
portrait('assistant','high',$('avatar'));
function face(name){
 selectedFace=name;
 portrait(name,'high').then(img=>{
  if(!img||selectedFace!==name||img===$('avatar'))return;
  img.alt='寻味助手';img.id='avatar';
  $('face').replaceChildren(img);
 });
}
for(const a of document.querySelectorAll('nav a')){
 const hint=()=>landscape(a.hash.slice(1),'high');
 a.addEventListener('pointerenter',hint);
 a.addEventListener('focus',hint);
 a.addEventListener('touchstart',hint,{passive:true});
}
window.addEventListener('load',async()=>{
 if(navigator.connection?.saveData)return;
 const idle=()=>new Promise(done=>window.requestIdleCallback?
  requestIdleCallback(()=>done(),{timeout:600}):setTimeout(done,65));
 const queue=[...Object.keys(backgrounds).map(key=>()=>landscape(key)),
  ...faces.slice(1).map(name=>()=>portrait(name))];
 for(const next of queue){await idle();await next()}
});

const opening=$('opening');
let endOpening;
function dismiss(){
 clearTimeout(endOpening);
 if(opening.open)opening.close();
}
function playIntro(){
 document.querySelector('details').open=false;
 if(!opening.showModal||opening.open)return;
 opening.showModal();
 endOpening=setTimeout(dismiss,5650);
}
$('skip').onclick=dismiss;
$('replay').onclick=playIntro;
opening.onclose=()=>clearTimeout(endOpening);
window.addEventListener('hashchange',dismiss);
if(currentView()==='assistant'&&!$('still').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches)playIntro();
