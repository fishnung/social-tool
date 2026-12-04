import { strategies, lines, prompts } from './strategies.js';
import { api, encode, decode, download, csv, uid } from './transport.js?v=2';

const main = document.querySelector('#main');
const nav = document.querySelector('#nav');
const notice = document.querySelector('#notice');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read = key => { try { return JSON.parse(localStorage.getItem('social-tool:' + key)) ?? []; } catch { return []; } };
const save = (key, value) => localStorage.setItem('social-tool:' + key, JSON.stringify(value));
const upsert = (key, item) => save(key, [item, ...read(key).filter(old => old.id !== item.id)]);
const badge = type => { const s = strategies[type]; return '<span class="strategy-badge '+s.color+'"><span aria-hidden="true">'+s.icon+'</span> '+s.title+'</span>'; };
const fields = (name, label, value = '', options = {}) => '<label class="field"><span>'+esc(label)+'</span>'+(options.area ? '<textarea' : '<input')+' name="'+name+'" placeholder="'+esc(options.placeholder ?? '')+'" maxlength="'+(options.area ? 2500 : 140)+'" '+(options.required ? 'required ' : '')+(options.area ? 'rows="'+(options.rows ?? 4)+'">'+esc(value)+'</textarea>' : 'value="'+esc(value)+'">')+'</label>';
const heading = (title, desc, right = '') => '<div class="section-head"><div><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>'+right+'</div>';
const href = (...parts) => '#'+parts.map(encodeURIComponent).join('/');
const url = hash => location.href.split('#')[0]+hash;
const byId = (key,id) => read(key).find(item=>item.id===id);
let routeVersion = 0;
let timer;

function toast(message) {
  notice.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => { notice.textContent = ''; }, 3800);
}

function links(active, student) {
  nav.innerHTML = student ? '<span class="mode-label">學生作答</span>' :
    [['library','策略庫'],['activities','我的活動'],['history','課堂紀錄']].map(([key,label])=>'<a href="#'+key+'" '+(key===active?'aria-current="page"':'')+'>'+label+'</a>').join('');
}

function library() {
  const groups = ['全部','觀點與立場','分類與辨析','歸納與推論'];
  main.innerHTML = '<section class="hero"><div class="hero-content"><p class="hero-kicker">社會科探究教學</p><h1>從一個好問題，<br>開始探究。</h1><p>選擇策略、放入課堂題目，帶學生一起觀察、比較與推論。</p><a class="button primary" href="#activities">前往我的活動</a></div><div class="hero-graphic" aria-hidden="true"><div class="card-shape shape-one"><span>原因</span></div><div class="card-shape shape-two"><span>事件</span></div><div class="card-shape shape-three"><span>影響</span></div><div class="card-shape shape-four"><span>影響</span></div><i class="graphic-line line-one"></i><i class="graphic-line line-two"></i><i class="graphic-line line-three"></i><b class="hero-star">✳</b></div></section>'
    +'<section class="library"><div class="section-head"><div><h2>策略庫</h2><p>依照這堂課想練習的思考能力，選一個策略開始。</p></div></div><div class="tabs" aria-label="篩選策略">'+groups.map((group,i)=>'<button class="tab" data-group="'+group+'" aria-pressed="'+(!i)+'">'+group+'</button>').join('')+'</div><div class="strategy-grid"></div></section>';
  const grid = main.querySelector('.strategy-grid');
  function render(group) {
    grid.innerHTML = Object.entries(strategies).filter(([,s])=>group==='全部'||s.purpose===group).map(([key,s])=>'<article class="strategy-card"><div class="tile '+s.color+'" aria-hidden="true">'+s.icon+'</div><span class="purpose">'+s.purpose+'</span><h3>'+s.title+'</h3><p>'+s.summary+'</p><a class="button secondary" href="'+href('edit',key)+'" aria-label="套用'+s.title+'">套用策略</a></article>').join('');
  }
  main.querySelector('.tabs').addEventListener('click', event=>{
    const button = event.target.closest('[data-group]');
    if(!button) return;
    main.querySelectorAll('[data-group]').forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
    render(button.dataset.group);
  });
  render('全部');
}

function activities() {
  main.innerHTML = heading('我的活動','找回已儲存的題目，或用同一份活動替另一個班開課。','<a class="button primary" href="#library">新增活動</a>')+
    '<label class="field search"><span>搜尋活動</span><input type="search" placeholder="輸入活動名稱、單元或策略"></label><div class="stack" id="activity-list"></div>';
  function render(query='') {
    const items = read('activities').filter(a=>[a.title,a.unit,(strategies[a.strategy]?.title??'')].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
    main.querySelector('#activity-list').innerHTML = items.length ? items.map(a=>'<article class="list-card"><div>'+badge(a.strategy)+'<h2>'+esc(a.title)+'</h2><p>'+esc(a.unit || a.question)+'</p></div><div class="actions"><a class="button primary" href="'+href('launch',a.id)+'">開始上課</a><a class="button secondary" href="'+href('edit',a.strategy,a.id)+'">編輯</a><button class="button secondary" data-copy="'+a.id+'">複製活動</button></div></article>').join('') : '<div class="empty">'+(query?'找不到符合條件的活動。':'還沒有儲存活動。從策略庫選一個策略開始備課。')+'</div>';
  }
  main.querySelector('input').addEventListener('input',ev=>render(ev.target.value));
  main.querySelector('#activity-list').addEventListener('click',ev=>{
    const original=byId('activities',ev.target.dataset.copy);
    if(!original) return;
    upsert('activities',{...original,id:uid(),title:original.title+'（副本）'});
    render(main.querySelector('input').value);
    toast('已複製活動');
  });
  render();
}

function edit(type,id) {
  const s = Object.hasOwn(strategies,type) ? strategies[type] : null, old = byId('activities',id);
  if(!s || (id && !old)) return missing();
  main.innerHTML = '<a class="back" href="#'+(old?'activities':'library')+'">'+(old?'我的活動':'策略庫')+'</a>'+heading(old?'編輯活動':'新增活動',s.summary)+'<div class="editor"><form class="panel" id="editor">'+badge(type)+
    fields('title','活動名稱',old?.title,{required:true})+fields('unit','年級或單元',old?.unit,{placeholder:'例如：五年級・土地利用'})+
    fields('question','核心問題',old?.question,{area:true,required:true,rows:2})+fields('materials','補充資料或討論說明',old?.materials,{area:true,rows:2,placeholder:'可以貼上資料文字或連結'})+
    s.fields.map(([name,label,placeholder])=>fields(name,label,old?.fields[name],{required:true,placeholder,area:!['left','right','setA','setB'].includes(name),rows:3})).join('')+
    '<div class="actions wrap"><button type="submit" class="button primary">儲存活動</button><button type="button" id="preview" class="button secondary">更新預覽</button>'+(old?'':'<button type="button" id="sample" class="button subtle">帶入練習題</button>')+'</div><p class="error" role="alert"></p></form><section class="panel preview"><h2>學生畫面預覽</h2><div id="preview-content" class="empty">填入題目後可以更新預覽。</div></section></div>';
  const form = main.querySelector('#editor');
  function data() {
    const values = Object.fromEntries(Array.from(new FormData(form),([k,v])=>[k,v.trim()]));
    return {id:old?.id ?? uid(),strategy:type,title:values.title,unit:values.unit,question:values.question,materials:values.materials,fields:Object.fromEntries(s.fields.map(([name])=>[name,values[name]]))};
  }
  function validate(a) {
    const counts = {corners:[['options',4,4]],quadrant:[['cards',4,4]],perspectives:[['roles',2,5],['columns',2,4]],relations:[['words',4,16],['nodes',4,4]],venn:[['words',1,16]],evidence:[['statements',1,8]]};
    if(!a.title||!a.question) return '請填寫活動名稱與核心問題。';
    for(const [key,min,max] of counts[type] ?? []) {
      const size=lines(a.fields[key]).length;
      if(size<min||size>max) return '「'+s.fields.find(([name])=>name===key)[1]+'」需要 '+(min===max?min:min+'–'+max)+' 行。';
      if(key==='words' && new Set(lines(a.fields[key])).size!==size) return '請移除詞庫中重複的詞。';
    }
    if(Object.values(a.fields).some(v=>!v)) return '請填寫此策略所需的欄位。';
    return '';
  }
  function updatePreview() {
    const a = data(), error = validate(a);
    form.querySelector('.error').textContent = error;
    if(error) return;
    const draft = main.querySelector('#preview-content');
    draft.className = '';
    draft.innerHTML = '<h3>'+esc(a.title)+'</h3><p>'+esc(a.question)+'</p>'+interaction(a);
    bindInteraction(draft,a);
  }
  main.querySelector('#preview').onclick = updatePreview;
  const sample = main.querySelector('#sample');
  if(sample) sample.onclick = () => {
    for(const [key,value] of Object.entries(s.example)) if(!form.elements[key].value.trim()) form.elements[key].value=value;
    updatePreview();
  };
  form.onsubmit = ev => {
    ev.preventDefault();
    const a = data(), error = validate(a);
    form.querySelector('.error').textContent = error;
    if(error) return;
    upsert('activities',a);
    location.hash = '#activities';
    toast('已儲存活動');
  };
  if(old) updatePreview();
}

function interaction(a) {
  const f=a.fields;
  if(a.strategy==='corners'||a.strategy==='quadrant') {
    return '<fieldset class="choice-grid"><legend>'+(a.strategy==='corners'?'選擇立場':'選出性質不同的一項')+'</legend>'+lines(f.options??f.cards).map((value,i)=>'<label class="choice"><input type="radio" name="choice" value="'+esc(value)+'" required><span class="letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(value)+'</span></label>').join('')+'</fieldset>';
  }
  if(a.strategy==='spectrum') return '<div class="spectrum"><label for="spectrum">你的立場 <output>50</output></label><input id="spectrum" type="range" name="choice" min="0" max="100" value="50"><div class="endpoints"><span>'+esc(f.left)+'</span><span>'+esc(f.right)+'</span></div></div>';
  if(a.strategy==='perspectives') return '<div class="table-wrap"><table class="view-table"><caption>觀點圖表</caption><thead><tr><th scope="col">角色</th>'+lines(f.columns).map(column=>'<th scope="col">'+esc(column)+'</th>').join('')+'</tr></thead><tbody>'+lines(f.roles).map((role,i)=>'<tr><th scope="row">'+esc(role)+'</th>'+lines(f.columns).map((column,j)=>'<td><textarea name="cell'+i+'-'+j+'" aria-label="'+esc(role+'／'+column)+'" maxlength="500" rows="3" required></textarea></td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  if(a.strategy==='evidence') return '<div class="stack">'+lines(f.statements).map((label,i)=>'<fieldset class="evidence"><legend>'+esc(label)+'</legend><label class="field"><span>判斷</span><select name="category'+i+'" required><option value="">請選擇</option><option>可查證的敘述</option><option>觀點</option><option>資訊不足</option></select></label>'+fields('check'+i,'如何查證？','',{required:true})+'</fieldset>').join('')+'</div>';
  const bank = '<p class="interaction-help">拖曳詞卡到圖上，也可先點詞卡、再點空格。已放好的詞卡可以移回詞庫。</p><div class="word-bank" aria-label="概念詞庫"></div>';
  if(a.strategy==='relations') {
    return bank+'<div class="diagram-scroll"><div class="cause-map" aria-label="原因指向事件，事件再分別指向兩個影響"><span class="connector causal-1" aria-hidden="true">➜</span><span class="connector causal-2" aria-hidden="true">➜</span><span class="connector causal-3" aria-hidden="true">➜</span>'+lines(f.nodes).map((name,i)=>'<div class="cause-node node'+i+'"><span class="node-label">'+esc(name)+'</span><button type="button" class="drop-slot" data-node="'+i+'" aria-label="'+esc(name)+'">放入詞卡</button></div>').join('')+'</div></div><div class="slot-fields"></div>';
  }
  return bank+'<div class="diagram-scroll"><div class="venn-map" aria-label="文氏圖"><div class="venn-circle circle-a"></div><div class="venn-circle circle-b"></div><div class="venn-zone zone-a"><strong>只有 '+esc(f.setA)+'</strong><div class="drop-slot" data-zone="a"></div></div><div class="venn-zone zone-both"><strong>兩者共有</strong><div class="drop-slot" data-zone="both"></div></div><div class="venn-zone zone-b"><strong>只有 '+esc(f.setB)+'</strong><div class="drop-slot" data-zone="b"></div></div></div></div><div class="venn-none"><strong>兩者皆無</strong><div class="drop-slot" data-zone="none"></div></div><label class="field"><span>集合 A「'+esc(f.setA)+'」與集合 B「'+esc(f.setB)+'」的關係</span><select name="relation" required><option value="">請選擇</option><option>All｜A 的所有特徵都在 B</option><option>Some｜A 與 B 有共同特徵，也有 A 獨有的特徵</option><option>None｜A 與 B 沒有共同特徵</option></select></label><div class="slot-fields"></div>';
}

function bindInteraction(root,a) {
  const slider=root.querySelector('input[type="range"]');
  if(slider) slider.oninput=()=>root.querySelector('output').value=slider.value;
  if(!['relations','venn'].includes(a.strategy)) return;
  const words=lines(a.fields.words);
  const bank=root.querySelector('.word-bank');
  const nodes=[...root.querySelectorAll('[data-node]')], zones=[...root.querySelectorAll('[data-zone]')];
  const placements=new Map();
  const zoneNames={a:'只有 '+a.fields.setA,both:'兩者共有',b:'只有 '+a.fields.setB,none:'兩者皆無'};
  let selected=null;
  function chip(index) {
    return '<button type="button" class="chip" draggable="true" aria-pressed="'+(selected===index)+'" data-word="'+index+'">'+esc(words[index])+'</button>';
  }
  function render() {
    bank.innerHTML='<span class="bank-label">詞庫</span>'+words.map((_,i)=>placements.has(i)?'':chip(i)).join('')+'<button type="button" data-target="bank" class="return-word">移回詞庫</button>';
    nodes.forEach(node=>{
      const index=Number(node.dataset.node);
      const pair=[...placements].find(([,position])=>position===index);
      node.innerHTML=pair?esc(words[pair[0]]):'放入詞卡';
      node.dataset.target=String(index);
      if(pair) { node.draggable=true; node.dataset.word=String(pair[0]); }
      else { node.draggable=false; delete node.dataset.word; }
      node.setAttribute('aria-pressed',String(!!pair && selected===pair[0]));
    });
    zones.forEach(zone=>{
      const key=zone.dataset.zone;
      zone.dataset.target=key;
      zone.innerHTML=[...placements].filter(([,position])=>position===key).map(([i])=>chip(i)).join('')+'<button type="button" data-target="'+key+'" class="place-word">放在這裡</button>';
    });
    root.querySelector('.slot-fields').innerHTML=[...placements].map(([i,pos])=>a.strategy==='relations'?'<input type="hidden" name="node'+pos+'" value="'+esc(words[i])+'">':'<input type="hidden" name="word'+i+'" value="'+esc(zoneNames[pos])+'">').join('');
  }
  function put(word,target) {
    if(!Number.isInteger(word)||word<0||word>=words.length) return;
    if(target==='bank') placements.delete(word);
    else if(a.strategy==='relations') {
      for(const [i,position] of placements) if(position===Number(target)) placements.delete(i);
      placements.set(word,Number(target));
    } else placements.set(word,target);
    selected=null;
    render();
  }
  root.addEventListener('click',ev=>{
    const wordButton=ev.target.closest('[data-word]');
    const targetButton=ev.target.closest('button[data-target]');
    if(selected!==null&&targetButton&&Number(wordButton?.dataset.word)!==selected) {
      put(selected,targetButton.dataset.target);
      root.querySelector('[data-target="'+targetButton.dataset.target+'"]')?.focus();
    } else if(wordButton) {
      const word=Number(wordButton.dataset.word);
      selected=selected===word?null:word;
      render();
      root.querySelector('[data-word="'+word+'"]')?.focus();
    }
  });
  root.addEventListener('dragstart',ev=>{
    const word=ev.target.closest('[data-word]');
    if(word) ev.dataTransfer.setData('text/social-tool-word',word.dataset.word);
  });
  root.addEventListener('dragover',ev=>{
    if(ev.target.closest('[data-target],.word-bank')&&ev.dataTransfer.types.includes('text/social-tool-word')) ev.preventDefault();
  });
  root.addEventListener('drop',ev=>{
    const target=ev.target.closest('[data-target],.word-bank');
    const word=ev.dataTransfer.getData('text/social-tool-word');
    if(!target||word==='') return;
    ev.preventDefault();
    put(Number(word),target.dataset.target??'bank');
  });
  render();
}

function launch(id) {
  const a=byId('activities',id);
  if(!a) return missing();
  main.innerHTML='<a class="back" href="#activities">我的活動</a>'+heading('開始上課',a.title)+'<form class="panel narrow">'+fields('className','班級或場次名稱','',{required:true,placeholder:'例如：六年甲班'})+'<label class="field"><span>作答方式</span><select name="mode"><option value="group">小組</option><option value="individual">個人</option></select></label><button class="button primary">建立場次</button><p class="error" role="alert"></p></form>';
  main.querySelector('form').onsubmit=async ev=>{
    ev.preventDefault();
    const form=ev.currentTarget, submit=form.querySelector('button');
    submit.disabled=true;
    const values=new FormData(form);
    const className=values.get('className').trim();
    if(!className) { form.querySelector('.error').textContent='請輸入場次名稱。'; submit.disabled=false; return; }
    const base={id:uid(),teacherKey:uid()+uid(),activity:a,className,mode:values.get('mode'),created:new Date().toISOString()};
    try {
      const session=api.enabled ? await api.call('/sessions',{...base}) : {...base,online:false,open:true,round:1};
      upsert('sessions',session);
      location.hash=href('session',session.id);
    } catch(err) {
      form.querySelector('.error').textContent=err.message;
      submit.disabled=false;
    }
  };
}

function historyPage() {
  const items=read('sessions');
  main.innerHTML=heading('課堂紀錄','查看各班場次與已收集的討論結果。')+'<div class="stack">'+(items.length?items.map(s=>'<article class="list-card"><div>'+badge(s.activity.strategy)+'<h2>'+esc(s.activity.title)+'</h2><p>'+esc(s.className)+' · '+esc(new Date(s.created).toLocaleDateString('zh-TW'))+'</p></div><a class="button secondary" href="'+href('session',s.id)+'">查看場次</a></article>').join(''):'<div class="empty">還沒有課堂場次。</div>')+'</div>';
}

function responseRows(session,responses) {
  const labels=prompts(session.activity);
  return [['活動','核心問題','班級','回合','組別／座號',...labels.map(([,label])=>label),'討論理由','提交時間'],...responses.map(r=>[session.activity.title,session.activity.question,session.className,r.round,r.participant,...labels.map(([key])=>r.answers[key]??''),r.reason,new Date(r.created).toLocaleString('zh-TW')])];
}

function publicSession(s) {
  return {id:s.id,activity:s.activity,mode:s.mode,round:s.round,online:s.online,open:s.open};
}

async function sessionPage(id,version) {
  let s=byId('sessions',id);
  if(!s) return missing();
  let responses=[];
  const offlineResponses=()=>read('responses').filter(r=>r.session===id);
  function render() {
    const link=s.online?url(href('join',id)):url(href('join',encode(publicSession(s))));
    main.innerHTML='<a class="back" href="#history">課堂紀錄</a>'+heading(s.activity.title,s.className+'・第 '+s.round+' 輪')+
      '<section class="panel session-panel">'+badge(s.activity.strategy)+'<h2>學生連結</h2><p>'+esc(s.online?(s.open?'收件中':'已停止收件'):'檔案收件模式。學生送出後可下載回覆檔，由老師匯入。')+'</p><div class="share"><input aria-label="學生連結" readonly value="'+esc(link)+'"><button class="button primary" id="copy-link">複製學生連結</button><a class="button secondary" target="_blank" rel="noopener" href="'+esc(link)+'">開啟學生頁</a></div><div class="actions wrap">'+
      (s.online?'<button id="refresh" class="button secondary">更新回覆</button><button id="toggle" class="button secondary">'+(s.open?'停止收件':'重新開放')+'</button><button id="visibility" class="button secondary">'+(s.visible?'暫停公開同儕回覆':'公開同儕回覆')+'</button>':'<label class="button secondary" for="import">匯入回覆檔</label><input id="import" type="file" accept=".json,application/json" multiple hidden>')+
      '<button id="next" class="button secondary">開啟下一輪</button><button id="export" class="button secondary" '+(responses.length?'':'disabled')+'>下載 CSV</button></div><p class="error" role="alert"></p></section>'+
      '<section class="results"><h2>討論結果 <span>'+responses.length+' 筆</span></h2>'+(responses.length?'<div class="stack">'+responses.map(r=>'<article class="list-card result"><div><h3>'+esc(r.participant)+' <span>第 '+r.round+' 輪</span></h3><dl>'+prompts(s.activity).map(([key,label])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(r.answers[key]??'')+'</dd></div>').join('')+'</dl><p>'+esc(r.reason)+'</p></div></article>').join('')+'</div>':'<div class="empty">目前沒有回覆。</div>')+'</section>';
    main.querySelector('#copy-link').onclick=async()=>{
      try { await navigator.clipboard.writeText(link); toast('已複製學生連結'); }
      catch { main.querySelector('.share input').select(); toast('連結已選取，可手動複製。'); }
    };
    main.querySelector('#export').onclick=()=>download('探究討論-'+s.className+'.csv',csv(responseRows(s,responses)),'text/csv;charset=utf-8');
    main.querySelector('#next').onclick=()=>change({round:s.round+1,open:true,visible:false});
    if(s.online) {
      main.querySelector('#toggle').onclick=()=>change({open:!s.open});
      main.querySelector('#visibility').onclick=()=>change({visible:!s.visible});
      main.querySelector('#refresh').onclick=()=>refresh();
    } else {
      main.querySelector('#import').onchange=async ev=>{
        let count=0, rejected=0;
        for(const file of ev.target.files) {
          try {
            if(file.size>30000) throw Error();
            const r=JSON.parse(await file.text());
            if(!validResponse(r,s) || r.round>s.round) throw Error();
            const earlier=byId('responses',r.id);
            if(!earlier||Date.parse(r.created)>=Date.parse(earlier.created)) upsert('responses',r);
            count++;
          } catch { rejected++; }
        }
        refresh();
        toast('已讀取 '+count+' 份回覆'+(rejected?'，'+rejected+' 份格式或場次不符':''));
      };
    }
  }
  async function change(patch) {
    try {
      if(s.online) s=await api.call('/sessions/'+id,patch,s.teacherKey,'PATCH');
      else s={...s,...patch};
      upsert('sessions',s);
      await refresh();
    } catch(err) { main.querySelector('.error').textContent=err.message; }
  }
  async function refresh() {
    try {
      if(s.online) {
        const result=await api.call('/sessions/'+id,null,s.teacherKey);
        s=result.session;
        upsert('sessions',s);
        responses=result.responses;
      } else responses=offlineResponses();
      if(version===routeVersion) render();
    } catch(err) {
      if(version===routeVersion) {
        render();
        main.querySelector('.error').textContent=err.message;
      }
    }
  }
  await refresh();
}

function validResponse(r,s) {
  const keys=prompts(s.activity);
  return r?.session===s.id && typeof r.participant==='string' && r.participant.length<=30 &&
    typeof r.reason==='string' && r.reason.length<=2500 && r.reason.trim() && Number.isInteger(r.round) && r.round>0 &&
    r.id===s.id+':'+r.round+':'+r.participant && Number.isFinite(Date.parse(r.created)) &&
    keys.every(([key])=>typeof r.answers?.[key]==='string' && r.answers[key].length<=2500 && r.answers[key].trim());
}

async function join(token,version) {
  let s;
  try { s=token?.length===32 ? await api.call('/sessions/'+token) : decode(token); } catch { return missing('無法開啟場次。請向老師確認學生連結。'); }
  if(version!==routeVersion) return;
  if(!s?.activity||!Object.hasOwn(strategies,s.activity.strategy)) return missing('學生連結有誤。請向老師確認。');
  const a=s.activity, participant=s.mode==='individual'?'座號':'組別';
  main.innerHTML='<section class="student-intro">'+badge(a.strategy)+heading(a.title,'第 '+s.round+' 輪')+'<p class="prompt">'+esc(a.question)+'</p>'+(a.materials?'<details><summary>閱讀補充資料</summary><p class="materials">'+esc(a.materials)+'</p></details>':'')+'</section>'+
    (s.open?'<form class="student-form panel">'+fields('participant',participant,'',{required:true,placeholder:s.mode==='individual'?'例如：12':'例如：第一組'})+interaction(a)+fields('reason','討論理由','',{area:true,required:true,rows:3,placeholder:'說明你們怎麼判斷，並寫下理由或證據。'})+'<button class="button primary">送出回覆</button><p class="error" role="alert"></p><div class="submission" aria-live="polite"></div></form>':'<p class="empty">本輪已停止收件。</p>')+
    (s.responses?.length?'<section class="results"><h2>同學的討論理由</h2><div class="stack">'+s.responses.map(r=>'<article class="list-card"><div><h3>'+esc(r.participant)+'</h3><p>'+esc(r.reason)+'</p></div></article>').join('')+'</div></section>':'');
  const form=main.querySelector('form');
  if(!form) return;
  form.elements.participant.maxLength=30;
  bindInteraction(form,a);
  form.onsubmit=async ev=>{
    ev.preventDefault();
    const values=new FormData(form);
    const who=values.get('participant').trim(), reason=values.get('reason').trim();
    const answers=Object.fromEntries(prompts(a).map(([key])=>[key,String(values.get(key)??'').trim()]));
    const r={id:s.id+':'+s.round+':'+who,session:s.id,participant:who,round:s.round,answers,reason,created:new Date().toISOString()};
    const error=form.querySelector('.error'), output=form.querySelector('.submission'), submit=form.querySelector('button[type="submit"],button.primary');
    error.textContent=''; output.textContent='';
    if(!who||!validResponse(r,s)) { error.textContent='請完成所有空格和討論理由，再送出。'; return; }
    submit.disabled=true;
    try {
      if(s.online) {
        await api.call('/sessions/'+s.id+'/responses',r);
        output.textContent='已送出回覆。';
      } else {
        upsert('responses',r);
        output.innerHTML='<strong>回覆已完成</strong><p>下載回覆檔後，交給老師匯入。</p><button class="button secondary" type="button">下載回覆檔</button>';
        output.querySelector('button').onclick=()=>download('探究回覆-'+who+'.json',JSON.stringify(r),'application/json');
      }
    } catch(err) { error.textContent=err.message; }
    finally { submit.disabled=false; }
  };
}

function missing(message='找不到這份活動或場次。') {
  main.innerHTML='<div class="empty">'+esc(message)+' <a href="#library">回到策略庫</a></div>';
}

function route() {
  const version=++routeVersion;
  let parts;
  try { parts=location.hash.slice(1).split('/').map(decodeURIComponent); }
  catch { return missing(); }
  const [page,arg,id]=parts;
  links(page==='edit'||page==='launch'?'activities':page==='session'?'history':page||'library',page==='join');
  main.innerHTML='<p class="empty" role="status">載入中…</p>';
  if(page==='activities') activities();
  else if(page==='edit') edit(arg,id);
  else if(page==='launch') launch(arg);
  else if(page==='history') historyPage();
  else if(page==='session') sessionPage(arg,version);
  else if(page==='join') join(arg,version);
  else library();
  window.scrollTo({top:0});
}

window.addEventListener('hashchange',route);
route();
