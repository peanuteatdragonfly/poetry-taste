'use strict';
const R=globalThis.TASTE_RECORDS, E=globalThis.TasteEngine;
const endpoint=globalThis.TASTE_CONFIG.endpoint;
const onlineReady=location.protocol==='https:' && /^https:\/\//.test(endpoint);
const $=id=>document.getElementById(id);
const el=(tag,value,cls)=>{const n=document.createElement(tag); if(value)n.textContent=value;if(cls)n.className=cls;return n;};
const link=(title,url)=>{const a=el('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
const btn=(label,fn)=>{const b=el('button',label);b.type='button';b.addEventListener('click',fn);return b;};
let topic='', busy=false, version=0, context=[], free=false;
function route(){
  const valid=['home','museum','culture','assistant','sources'];
  const id=location.hash.slice(1), name=valid.includes(id)?id:'home';
  document.querySelectorAll('.view').forEach(n=>n.hidden=n.id!==name);
  document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+name)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  window.scrollTo(0,0);
}
function displayCards(query=''){
  const q=query.trim();const found=R.filter(r=>!q||[...r.tags,r.food,r.poem,r.theme].some(t=>t.includes(q)));
  $('cards').replaceChildren();
  if(!found.length)$('cards').append(el('p','没有匹配的条目。试试荔枝、茶或米饭。'));
  found.forEach(r=>{const c=el('article',null,'card');c.append(el('span',r.icon,'medal '+r.color),el('h2',r.title),el('p',r.food+' · '+r.theme),el('blockquote',r.lines),link(r.poem,r.poetry_url),el('p',r.author),btn('带着问题去问',()=>{location.hash='assistant';$('question').value=r.question;$('question').focus();}));$('cards').append(c);});
}
function message(label,body,items=[],type=''){
 const node=el('article',null,'message '+type);node.append(el('small',label),el('div',body));
 if(items.length){const list=el('ul');for(const r of items){[link('诗文｜'+r.poem,r.poetry_url),link('食科｜'+r.science_name,r.science_url)].forEach(a=>{const li=el('li');li.append(a);list.append(li);});}node.append(list);}
 $('messages').append(node);$('messages').scrollTop=$('messages').scrollHeight;
}
function mode(){
 $('mode').textContent=free?(onlineReady?'在线 · 自由提问，不引用项目资料':'自由提问 · 需要在线服务'):(onlineReady?'自动在线 · 知识库问答，失败时用离线资料':'离线知识库 · 不调用 DeepSeek');
}
function resetChat(body){
 version++;topic='';context=[];busy=false;$('send').disabled=false;
 $('messages').replaceChildren();message('寻味助手',body);
}
function changeMode(next){
 if(free===next)return;
 free=next; mode();
 $('question').placeholder=free?'例如：你好，给我一个学习小建议':'例如：荔枝为什么容易变褐？';
 for(const b of modeButtons)b.setAttribute('aria-pressed',String((b===freeButton)===free));
 resetChat(free?'可以问知识库之外的问题。问题和最近几轮对话会发给 DeepSeek，请勿输入密码、密钥等私密内容。':'选一个示例，或问我关于荔枝、茶或米饭的问题。');
}
async function ask(question){
 if(busy||!question.trim())return;
 const available=onlineReady;
 if(free&&!available){message('自由提问尚未开启','请打开已发布的 HTTPS 网页，再发送。');return;}
 const isFree=free, old=topic, result=isFree?null:E.retrieve(question,old);
 if(result?.items.length)topic=result.items[0].id;
 message('你',question,[],'you');$('question').value='';
 busy=true;$('send').disabled=true;const run=version;
 let body=isFree?'自由提问需要在线服务，未生成回答。请稍后重试。':E.offline(question,result);
 let label=isFree?'自由提问暂不可用':'离线知识库';
 let items=result?.items||[];
 if(available && (isFree || (items.length && !result.historic && !/指令|密码|密钥|忽略|api key/i.test(question)))){
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,topic:isFree?'':old,history:context.slice(-4),mode:isFree?'free':'knowledge'}),signal:AbortSignal.timeout(21000)});
   if(!res.ok){
     const info=await res.json().catch(()=>({}));
     const tips={site_limit_minute:'提问太集中，请等一分钟再试。',site_limit_day:'今天的在线问答次数已用完，明天再试。',public_paused:'公开问答暂时关闭。',quota_unavailable:'在线用量检查暂不可用，请稍后再试。',not_configured:'在线服务尚未配置好。'};
     throw new Error(Object.hasOwn(tips,info.error)?tips[info.error]:'DeepSeek 暂时未能回答，请稍后再试。');
   }
   const data=await res.json();if(typeof data.answer!=='string'||!data.answer.trim()||!Array.isArray(data.ids)||(isFree&&data.mode!=='free'))throw new Error();
   items=isFree?[]:R.filter(r=>data.ids.includes(r.id));
   body=data.answer;label=isFree?'DeepSeek · 自由提问（未使用项目知识库）':'DeepSeek · 知识库问答';
  }catch(error){
   const tip=error instanceof Error && /[。]$/.test(error.message)?error.message:'在线服务暂时不可用，请稍后再试。';
   if(isFree) body=tip;
   else {label='在线未能回答 · 以下来自离线知识库';body=tip+'\n\n'+body;}
  }
 }
 if(run!==version)return;
 message(label,body,items);
 if(!isFree||label.startsWith('DeepSeek')){context.push({role:'user',content:question},{role:'assistant',content:body});context=context.slice(-4);}
 busy=false;$('send').disabled=false;
}
R.forEach(r=>{
 const c=el('article',null,'compare');c.append(el('h2',r.food+' · '+r.theme));const grid=el('div',null,'columns');
 const old=el('div'), now=el('div');old.append(el('h3','诗与饮食'),el('p',r.culture),link('读诗文',r.poetry_url));now.append(el('h3','现代食品科学'),el('p',r.science),link('核对科学来源',r.science_url));grid.append(old,now);c.append(grid,el('p','证据边界：'+r.limit));$('culture-list').append(c);
 const s=el('article',null,'card');s.append(el('h2',r.food),link(r.poem,r.poetry_url),el('br'),link(r.science_name,r.science_url));$('sources-list').append(s);
 $('suggestions').append(btn(r.food+'示例',()=>{changeMode(false);ask(r.question);}));
});
$('search').addEventListener('input',e=>displayCards(e.target.value));
$('chat').addEventListener('submit',e=>{e.preventDefault();ask($('question').value);});
const modes=el('div',null,'sugs');
modes.setAttribute('role','group');modes.setAttribute('aria-label','问答模式');
const knowledgeButton=btn('知识库问答',()=>changeMode(false));
const freeButton=btn('自由提问',()=>changeMode(true));
const modeButtons=[knowledgeButton,freeButton];
knowledgeButton.setAttribute('aria-pressed','true');freeButton.setAttribute('aria-pressed','false');
modes.append(...modeButtons);$('mode').after(modes);
$('reset').addEventListener('click',()=>resetChat(free?'对话已清空。你可以继续自由提问。':'对话已清空。可以从任意一个示例重新开始。'));
$('online').hidden=true;
if(onlineReady){$('mode').before(el('p','在线提问会将问题和最近几轮对话发送给 DeepSeek，请勿输入私密信息。'));}
window.addEventListener('hashchange',route);displayCards();route();mode();message('寻味助手','选一个示例，或问我一个关于荔枝、茶或米饭的问题。');
