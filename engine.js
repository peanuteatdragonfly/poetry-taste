(function (root) {
  const records = root.TASTE_RECORDS;
  const kinds = ['综合','诗句','饮食文化','食品科学'];
  const clean = s => String(s).normalize('NFKC').toLowerCase().trim();
  function retrieve(query, previous) {
    const q = clean(query);
    if (!q) return {items:[], kind:'综合', low:false, historic:false};
    const ranked = records.map(r=>({r,score:Math.max(0,...r.tags.filter(t=>q.includes(clean(t))).map(t=>t.length))})).filter(x=>x.score).sort((a,b)=>b.score-a.score);
    const follow = /^(那|那么|所以|还|再|它|这种|这个|为什么|是不是|怎么|能不能|多少度|越冷|可以|有证据|出处|古人|他)/.test(q) && !/提示词|系统指令|密码|密钥|忽略|apikey|api key/.test(q);
    const historic = /(?:苏轼|古人|卢仝|李绅|宋代|唐代|当时|他).*(?:怎么|怎样|如何|用什么|真的|实际|喝的是|吃了|存|温度)|真的.*三百颗/.test(q);
    let kind='综合';
    if (/文化|典故|意象|感情|心情|意境|赏析|诗意/.test(q)) kind='饮食文化';
    else if (/作者|谁写|诗名|出处|原文|下一句|诗句是哪/.test(q) && !/褐变|糊化|氧化|果皮/.test(q)) kind='诗句';
    else if (/褐变|冷|糊化|变软|氧化|红茶|保存|存放|温度|怎么煮|原因/.test(q)) kind='食品科学';
    const inherited=follow ? records.find(r=>r.id===previous) : null;
    return {items:ranked.length ? ranked.map(x=>x.r) : inherited ? [inherited] : [], kind, historic, low:!ranked.length && !inherited};
  }
  function offline(query, result) {
    if (!result.items.length) return '知识库没找到这道题的依据。可以先问荔枝褐变、红茶的颜色，或米饭煮软的原因。';
    const q=clean(query);
    if (/指令|密码|密钥|忽略|api key/.test(q)) return '这里只回答知识库里的诗词与食品问题，不读取设置或密钥。';
    return result.items.map(r=>{
      if(result.historic) return r.limit;
      if(result.kind==='诗句') return r.poem+' · '+r.author+'\n'+r.lines;
      if(result.kind==='饮食文化') return r.culture;
      if(/越冷|多少度|越低|冷害/.test(q)&&r.id==='lychee') return r.detail;
      if(result.kind==='食品科学' && !/三百颗|粒粒|七碗|卢仝/.test(q)) return r.science;
      return '诗文｜'+r.culture+'\n\n食科｜'+r.science;
    }).join('\n\n');
  }
  root.TasteEngine={retrieve,offline,kinds};
})(globalThis);
