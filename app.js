'use strict';
const R=globalThis.TASTE_RECORDS, E=globalThis.TasteEngine;
const endpoint=globalThis.TASTE_CONFIG.endpoint;
const onlineReady=location.protocol==='https:' && /^https:\/\//.test(endpoint);
const $=id=>document.getElementById(id);
const el=(tag,value,cls)=>{const n=document.createElement(tag); if(value)n.textContent=value;if(cls)n.className=cls;return n;};
const link=(title,url)=>{const a=el('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
const btn=(label,fn)=>{const b=el('button',label);b.type='button';b.addEventListener('click',fn);return b;};
let topic='', pin='', busy=false, version=0, context=[];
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
function mode(){ $('mode').textContent=pin?'已启用在线尝试 · 失败时回到离线知识库':'离线知识库 · 不调用 DeepSeek'; }
async function ask(question){
 if(busy||!question.trim())return;
 const old=topic, result=E.retrieve(question,old); if(result.items.length)topic=result.items[0].id;
 message('你',question,[],'you');$('question').value='';
 const available=pin&&onlineReady;
 busy=true;$('send').disabled=true;const run=version;
 let body=E.offline(question,result), label='离线知识库';
 let items=result.items;
 if(available && result.items.length && !result.historic && !/指令|密码|密钥|忽略|api key/i.test(question)){
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Demo-Token':pin},body:JSON.stringify({question,topic:old,history:context.slice(-4)}),signal:AbortSignal.timeout(18000)});
   if(!res.ok)throw new Error();
   const data=await res.json();if(typeof data.answer!=='string'||!data.answer.trim()||!Array.isArray(data.ids))throw new Error();
   items=R.filter(r=>data.ids.includes(r.id));
   body=data.answer;label='DeepSeek · 知识库问答';
  }catch{label='在线未能回答 · 以下来自离线知识库';}
 }
 if(run!==version)return;
 message(label,body,items);context.push({role:'user',content:question},{role:'assistant',content:body});context=context.slice(-4);busy=false;$('send').disabled=false;
}
R.forEach(r=>{
 const c=el('article',null,'compare');c.append(el('h2',r.food+' · '+r.theme));const grid=el('div',null,'columns');
 const old=el('div'), now=el('div');old.append(el('h3','诗与饮食'),el('p',r.culture),link('读诗文',r.poetry_url));now.append(el('h3','现代食品科学'),el('p',r.science),link('核对科学来源',r.science_url));grid.append(old,now);c.append(grid,el('p','证据边界：'+r.limit));$('culture-list').append(c);
 const s=el('article',null,'card');s.append(el('h2',r.food),link(r.poem,r.poetry_url),el('br'),link(r.science_name,r.science_url));$('sources-list').append(s);
 $('suggestions').append(btn(r.food+'示例',()=>ask(r.question)));
});
$('search').addEventListener('input',e=>displayCards(e.target.value));
$('chat').addEventListener('submit',e=>{e.preventDefault();ask($('question').value);});
$('reset').addEventListener('click',()=>{version++;topic='';context=[];busy=false;$('send').disabled=false;$('messages').replaceChildren();message('寻味助手','对话已清空。可以从任意一个示例重新开始。');});
$('online').hidden=!onlineReady;
$('connect').addEventListener('click',()=>{pin=$('token').value.trim();$('token').value='';mode();});
window.addEventListener('hashchange',route);displayCards();route();mode();message('寻味助手','选一个示例，或问我一个关于荔枝、茶或米饭的问题。');
