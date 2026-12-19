import { strategies, lines, prompts, legacyEvidence, vennRegions, attainmentRegions, frayerFields, readGrouping, frayerScaffoldExample, isFrayerScaffold, validFrayerSorting, relationBranchLimit, relationWordLimit, relationCounts, relationNodes, validRelationFields, crosscheckLimits, crosscheckValidSize, crosscheckNeedsAnalysis, supportsGroupTable, materialImageLimits, validMaterialImages } from './strategies.js?v=15';
import { api, encode, decode, download, csv, uid } from './transport.js?v=5';
import { read, save, teacherSyncKey, connectTeacher, syncTeacher } from './teacher-sync.js?v=2';

const main = document.querySelector('#main');
const nav = document.querySelector('#nav');
const notice = document.querySelector('#notice');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const upsert = (key, item) => save(key, [item, ...read(key).filter(old => old.id !== item.id)]);
const badge = type => { const s = strategies[type] ?? legacyEvidence; return '<span class="strategy-badge '+s.color+'"><span aria-hidden="true">'+s.icon+'</span> '+s.title+'</span>'; };
const fields = (name, label, value = '', options = {}) => '<label class="field"><span>'+esc(label)+'</span>'+(options.area ? '<textarea' : '<input')+' name="'+name+'" placeholder="'+esc(options.placeholder ?? '')+'" maxlength="'+(options.area ? 2500 : 140)+'" '+(options.required ? 'required ' : '')+(options.area ? 'rows="'+(options.rows ?? 4)+'">'+esc(value)+'</textarea>' : 'value="'+esc(value)+'">')+'</label>';
const heading = (title, desc, right = '') => '<div class="section-head"><div><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>'+right+'</div>';
const href = (...parts) => '#'+parts.map(encodeURIComponent).join('/');
const url = hash => location.href.split('#')[0]+hash;
const byId = (key,id) => read(key).find(item=>item.id===id);
let routeVersion = 0;
let timer;
let peerTimer;

function toast(message) {
  notice.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => { notice.textContent = ''; }, 3800);
}

function links(active, student) {
  nav.innerHTML = student ? '<span class="mode-label">學生作答</span>' :
    [['library','策略庫'],['activities','我的活動'],['history','課堂紀錄'],...(api.enabled?[['sync','教師同步']]:[])].map(([key,label])=>'<a href="#'+key+'" '+(key===active?'aria-current="page"':'')+'>'+label+'</a>').join('');
}

function teacherSyncPage() {
  const key=teacherSyncKey();
  main.innerHTML=heading('教師同步','讓電腦和平板共用備課活動與線上課堂紀錄。')+
    '<section class="panel narrow">'+(key?
      '<h2>此裝置已連結</h2><p>在另一台裝置開啟「教師同步」，貼上相同的教師同步碼即可連結。同步碼可存取你的活動和線上課堂紀錄，請自行保管。</p>'+
      '<div class="actions wrap"><button class="button primary" id="copy-sync">複製教師同步碼</button><button class="button secondary" id="run-sync">立即同步</button></div>'+
      '<label class="field" id="sync-code-fallback" hidden><span>教師同步碼</span><input readonly></label>':
      '<h2>連結裝置</h2><p>第一次使用時，在有備課活動的電腦上開啟同步。平板使用同一組同步碼，就能接著開課。</p>'+
      '<button class="button primary" id="create-sync">開啟同步</button><form class="sync-connect">'+
      '<label class="field"><span>已有教師同步碼</span><input name="syncCode" type="password" autocomplete="off" spellcheck="false" autocapitalize="off" required></label>'+
      '<button class="button secondary">連結這台裝置</button></form>')+
    '<p role="status" class="sync-status"></p></section>';
  const status=main.querySelector('.sync-status');
  async function run(task,message) {
    const controls=[...main.querySelectorAll('button,input')];
    controls.forEach(control=>{control.disabled=true;});
    status.textContent='同步中…';
    try {
      await task();
      if(!status.isConnected) return;
      if(!key) teacherSyncPage();
      main.querySelector('.sync-status').textContent=message;
    } catch(error) {
      if(!status.isConnected) return;
      if(!key&&teacherSyncKey()) teacherSyncPage();
      main.querySelector('.sync-status').textContent=error.message;
    } finally { controls.forEach(control=>{control.disabled=false;}); }
  }
  if(key) {
    main.querySelector('#run-sync').onclick=()=>run(syncTeacher,'活動與線上課堂紀錄已同步。');
    main.querySelector('#copy-sync').onclick=async()=>{
      try { await navigator.clipboard.writeText(key); status.textContent='已複製教師同步碼。'; }
      catch {
        const fallback=main.querySelector('#sync-code-fallback');
        fallback.hidden=false;
        const input=fallback.querySelector('input');
        input.value=key;
        input.select();
        status.textContent='已選取同步碼，可以手動複製。';
      }
    };
  } else {
    main.querySelector('#create-sync').onclick=()=>run(()=>connectTeacher('',true),'已開啟同步。請複製同步碼連結平板。');
    main.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const code=String(new FormData(event.currentTarget).get('syncCode')??'');
      run(()=>connectTeacher(code,false),'已連結裝置。可從「我的活動」繼續備課或開課。');
    };
  }
}

function library() {
  const groups = ['全部','觀點與立場','分類與辨析','歸納與推論'];
  main.innerHTML='<section class="hero" aria-labelledby="site-title">'+
    '<h1 id="site-title" class="visually-hidden">社會課探究工具箱</h1>'+
    '<figure class="hero-visual"><img src="./exploration.webp?v=9" width="1400" height="788" fetchpriority="high" alt="插圖描繪一只裝著臺灣地圖、筆記和指南針的探究工具箱，四周是人與社會、文化、歷史、地理和環境的場景。"></figure>'+
    '<div class="hero-dock"><p>把課堂題目變成學生可以一起完成的探究任務。</p>'+
    '<div class="actions wrap hero-actions"><button class="button primary" id="browse-strategies">瀏覽策略</button>'+
    '<a class="button secondary" href="#activities">我的活動</a></div></div></section>'+
    '<section class="library" aria-labelledby="library-title"><div class="section-head"><div><h2 id="library-title" tabindex="-1">策略庫</h2>'+
    '<p>依這堂課要練習的思考能力篩選，或直接套用一個策略。</p></div></div><div class="tabs" aria-label="篩選策略">'+
    groups.map((group,i)=>'<button class="tab" data-group="'+group+'" aria-pressed="'+(!i)+'">'+group+'</button>').join('')+
    '</div><div class="strategy-grid"></div></section>';
  main.querySelector('#browse-strategies').onclick=()=>{
    main.querySelector('#library-title').focus({preventScroll:true});
    main.querySelector('.library').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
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
  const selected=new Set();
  let shown=[];
  let pending=[];
  main.innerHTML=heading('我的活動','找回已儲存的題目，或用同一份活動替另一個班開課。',
    '<div class="actions wrap"><button class="button secondary" id="restore-activities">匯入活動備份</button><a class="button primary" href="#library">新增活動</a></div>')+
    '<input id="activity-backup-file" type="file" accept=".json,application/json" hidden>'+
    '<label class="field search"><span>搜尋活動</span><input id="activity-search" type="search" placeholder="輸入活動名稱、單元或策略"></label>'+
    '<div class="actions wrap activity-tools" hidden><label><input type="checkbox" id="select-activities"> 全選目前清單</label>'+
    '<button class="button secondary" id="backup-activities">下載活動備份</button><button class="button danger" id="delete-activities">刪除所選活動</button></div>'+
    '<div class="stack" id="activity-list"></div>'+
    '<dialog class="panel activity-dialog" aria-labelledby="delete-title" aria-describedby="delete-description"><form method="dialog">'+
    '<h2 id="delete-title">刪除活動</h2><p id="delete-description"></p><ul id="delete-names"></ul>'+
    '<div class="actions wrap"><button class="button secondary" value="cancel" autofocus>取消</button>'+
    '<button class="button secondary" type="button" id="backup-before-delete">下載備份</button>'+
    '<button class="button danger-solid" value="delete">確認刪除</button></div></form></dialog>';
  const search=main.querySelector('#activity-search');
  const list=main.querySelector('#activity-list');
  const tools=main.querySelector('.activity-tools');
  const selectAll=main.querySelector('#select-activities');
  const backup=main.querySelector('#backup-activities');
  const deleteSelected=main.querySelector('#delete-activities');
  const dialog=main.querySelector('dialog');
  const file=main.querySelector('#activity-backup-file');

  function selectedItems() {
    return shown.filter(item=>selected.has(item.id));
  }

  function syncSelection() {
    const count=selectedItems().length;
    selectAll.checked=shown.length>0&&shown.length===count;
    selectAll.indeterminate=count>0&&count<shown.length;
    deleteSelected.disabled=backup.disabled=count===0;
    deleteSelected.textContent=count?'刪除所選活動（'+count+'）':'刪除所選活動';
  }

  function render() {
    const query=search.value.toLowerCase().trim();
    shown=read('activities').filter(a=>Object.hasOwn(strategies,a.strategy)&&
      [a.title,a.unit,strategies[a.strategy].title].join(' ').toLowerCase().includes(query));
    tools.hidden=!shown.length;
    list.innerHTML=shown.length?shown.map(a=>
      '<article class="list-card"><div><label class="activity-select"><input type="checkbox" data-select="'+esc(a.id)+'" aria-label="選取 '+esc(a.title)+'" '+(selected.has(a.id)?'checked':'')+'>'+badge(a.strategy)+'</label>'+
      '<h2>'+esc(a.title)+'</h2><p>'+esc(a.unit||a.question)+'</p></div><div class="actions activity-actions">'+
      '<a class="button primary" href="'+href('launch',a.id)+'">開始上課</a><a class="button secondary" href="'+href('edit',a.strategy,a.id)+'">編輯</a>'+
      '<button class="button secondary" data-copy="'+esc(a.id)+'">複製活動</button><button class="button danger" data-delete="'+esc(a.id)+'">刪除</button></div></article>'
    ).join(''):'<div class="empty">'+(query?'找不到符合條件的活動。':'還沒有儲存活動。從策略庫選一個策略開始備課。')+'</div>';
    syncSelection();
  }

  function downloadBackup(items) {
    const date=new Date().toISOString().slice(0,10);
    download('探究活動備份-'+date+'.json',JSON.stringify({version:1,activities:items},null,2),'application/json');
  }

  function confirmDelete(items) {
    if(!items.length) return;
    pending=items;
    dialog.returnValue='cancel';
    dialog.querySelector('#delete-description').textContent='將刪除 '+items.length+' 份活動'+(teacherSyncKey()?'，並同步至已連結的裝置':'')+'。已開過的場次與回覆仍可在「課堂紀錄」查看和下載。';
    dialog.querySelector('#delete-names').innerHTML=items.map(a=>'<li>'+esc(a.title)+'</li>').join('');
    dialog.showModal();
  }

  search.oninput=()=>{
    selected.clear();
    render();
  };
  selectAll.onchange=()=>{
    shown.forEach(item=>selectAll.checked?selected.add(item.id):selected.delete(item.id));
    render();
    selectAll.focus();
  };
  list.onchange=event=>{
    const box=event.target.closest('[data-select]');
    if(!box) return;
    if(box.checked) selected.add(box.dataset.select);
    else selected.delete(box.dataset.select);
    syncSelection();
  };
  list.onclick=event=>{
    const action=event.target.closest('[data-copy],[data-delete]');
    if(!action) return;
    const original=byId('activities',action.dataset.copy??action.dataset.delete);
    if(!original) return;
    if(action.dataset.delete) {
      confirmDelete([original]);
      return;
    }
    upsert('activities',{...original,id:uid(),title:original.title+'（副本）'});
    render();
    toast('已複製活動');
  };
  backup.onclick=()=>downloadBackup(selectedItems());
  deleteSelected.onclick=()=>confirmDelete(selectedItems());
  dialog.querySelector('#backup-before-delete').onclick=()=>downloadBackup(pending);
  dialog.onclose=()=>{
    if(dialog.returnValue==='delete') {
      const ids=new Set(pending.map(a=>a.id));
      try {
        const current=read('activities');
        const remaining=current.filter(a=>!ids.has(a.id));
        save('activities',remaining);
        for(const id of ids) selected.delete(id);
        render();
        search.focus();
        toast('已刪除 '+(current.length-remaining.length)+' 份活動');
      } catch {
        toast('無法刪除活動，請稍後再試。');
      }
    }
    pending=[];
  };
  main.querySelector('#restore-activities').onclick=()=>file.click();
  file.onchange=async()=>{
    const picked=file.files[0];
    file.value='';
    if(!picked) return;
    try {
      if(picked.size>10*1024*1024) throw Error();
      const data=JSON.parse(await picked.text());
      if(data?.version!==1||!Array.isArray(data.activities)||
        data.activities.some(a=>validateActivity(a)||typeof a.id!=='string'||!/^[a-f0-9]{32}$/.test(a.id))) throw Error();
      const current=read('activities');
      const seen=new Set(current.map(a=>a.id));
      const newItems=[];
      for(const activity of data.activities) {
        if(seen.has(activity.id)) continue;
        seen.add(activity.id);
        newItems.push(activity);
      }
      if(newItems.length) save('activities',[...newItems,...current]);
      if(!main.contains(file)) return;
      search.value='';
      selected.clear();
      render();
      const skipped=data.activities.length-newItems.length;
      toast('已匯入 '+newItems.length+' 份活動'+(skipped?'，略過 '+skipped+' 份重複活動。':'。'));
    } catch {
      toast('無法匯入。請確認檔案是此網站下載的活動備份，且瀏覽器有足夠的儲存空間。');
    }
  };
  render();
}

function validateActivity(a) {
  if(!a || !Object.hasOwn(strategies,a.strategy) || !a.fields) return '活動格式有誤。';
  const type=a.strategy, s=strategies[type];
  const counts = {corners:[['options',4,4]],quadrant:[['cards',4,4]],perspectives:[['roles',2,5],['columns',2,4]],venn:[['words',1,16]],attainment:[['words',4,16]],grouping:[['words',3,16]]};
  const textFields=[a.title,a.unit,a.question,a.materials,...s.fields.map(([name])=>a.fields[name])];
  if(!validMaterialImages(a.materialImages)) return '補充圖片格式有誤，請重新加入圖片。';
  if(textFields.some(value=>typeof value!=='string')) return '活動欄位格式有誤。';
  if(!a.title.trim()||!a.question.trim()) return s.statement?'請填寫活動名稱與核心陳述。':'請填寫活動名稱與核心問題。';
  for(const [key,min,max] of counts[type] ?? []) {
    const size=lines(a.fields[key]).length;
    if(size<min||size>max) return '「'+s.fields.find(([name])=>name===key)[1]+'」需要 '+(min===max?min:min+'–'+max)+' 行。';
    if(key==='words' && new Set(lines(a.fields[key])).size!==size) return '請移除詞庫中重複的詞。';
  }
  if(type==='relations'&&!validRelationFields(a.fields)) {
    const counts=relationCounts(a.fields);
    if(!counts) return '請確認原因與影響的空格數。';
    const total=counts.cause+counts.event+counts.effect;
    if(lines(a.fields.nodes).length!==total) return '請為每個空格填寫提示。';
    return '詞庫需要 '+total+'–'+relationWordLimit+' 張不重複的詞卡。';
  }
  if(type==='crosscheck'&&!crosscheckValidSize(a.fields)) {
    if(a.fields.rowsCount===1&&a.fields.columnsCount===1) return '比對表至少需要兩個作答格。';
    return '請依所選尺寸填寫列標題和欄標題，每行一個。';
  }
  if(type==='frayer') {
    if(a.fields.mode!==undefined&&!['classic','scaffold'].includes(a.fields.mode)) return '請選擇弗萊爾模型的作答模式。';
    if(isFrayerScaffold(a)) {
      const cards=lines(a.fields.words);
      if(typeof a.fields.words!=='string'||cards.length<4||cards.length>16) return '降階版需輸入 4–16 張分類詞卡。';
      if(new Set(cards).size!==cards.length) return '請移除重複的分類詞卡。';
    }
  }
  if(type==='venn'&&a.fields.setA===a.fields.setB) return '請為兩個集合填寫不同的名稱。';
  if(s.fields.some(([name])=>name!=='analysisPrompt'&&!a.fields[name].trim())) return '請填寫此策略所需的欄位。';
  return '';
}

const relationLabels={cause:'原因',event:'事件或變化',effect:'影響'};

function relationSettings(fields) {
  const counts=relationCounts(fields??{})??relationCounts({});
  const select=(role,label)=>'<label class="field"><span>'+label+'</span><select name="'+role+'Count">'+
    Array.from({length:relationBranchLimit},(_,i)=>'<option value="'+(i+1)+'" '+(counts[role]===i+1?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label>';
  return '<fieldset class="mode-options"><legend>因果圖空格設定</legend><div class="relation-counts">'+
    select('cause','原因空格數')+select('effect','影響空格數')+'</div>'+
    '<p class="relation-hint" aria-live="polite"></p><div class="relation-label-fields"></div></fieldset>';
}

function bindRelationSettings(form, previous) {
  const inputs=form.querySelector('.relation-label-fields');
  const hint=form.querySelector('.relation-hint');
  const labels=new Map();
  const counts=()=>({
    causeCount:Number(form.elements.causeCount.value),
    effectCount:Number(form.elements.effectCount.value)
  });
  const keyOf=(role,offset)=>role+'Label'+offset;
  const remember=fields=>relationNodes(fields).forEach(({role,offset,label})=>{
    if(label) labels.set(keyOf(role,offset),label);
  });
  if(previous) remember(previous);

  function render() {
    const fields=counts();
    const nodes=relationNodes(fields);
    const sizes=relationCounts(fields);
    hint.textContent='包含中間 1 個事件，共 '+nodes.length+' 個空格。詞庫至少需要 '+nodes.length+' 張不重複的詞卡。';
    inputs.innerHTML=nodes.map(({role,offset})=>{
      const label=relationLabels[role]+(sizes[role]>1?' '+(offset+1):'');
      const key=keyOf(role,offset);
      return '<label class="field"><span>'+label+'提示</span><input data-relation-label="'+key+
        '" maxlength="140" value="'+esc(labels.get(key)??label)+'" required></label>';
    }).join('');
  }
  inputs.oninput=event=>{
    if(event.target.dataset.relationLabel) labels.set(event.target.dataset.relationLabel,event.target.value);
  };
  form.elements.causeCount.onchange=render;
  form.elements.effectCount.onchange=render;
  render();
  return ()=>({...counts(),nodes:[...inputs.querySelectorAll('input')].map(input=>input.value.trim()).join('\n')});
}

function supplementalMaterials(activity) {
  const images=validMaterialImages(activity.materialImages)?activity.materialImages??[]:[];
  if(!activity.materials&&!images.length) return '';
  const figures=images.map(({src,alt},index)=>
    '<figure class="material-image"><img src="'+esc(src)+'" alt="'+esc(alt||'補充圖片 '+(index+1))+'" decoding="async" loading="lazy">'+
    (alt?'<figcaption>'+esc(alt)+'</figcaption>':'')+'</figure>').join('');
  return '<details '+(images.length?'open':'')+'><summary>閱讀補充資料</summary>'+
    (activity.materials?'<p class="materials">'+esc(activity.materials)+'</p>':'')+
    (figures?'<div class="material-images">'+figures+'</div>':'')+'</details>';
}

async function prepareMaterialImage(file) {
  if(file.size>15*1024*1024) throw Error('圖片原檔超過 15 MB。');
  const source=URL.createObjectURL(file);
  try {
    const img=new Image();
    img.src=source;
    await img.decode();
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('2d');
    if(!context||!img.naturalWidth||!img.naturalHeight) throw Error('無法讀取圖片。');
    const ratio=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
    for(const scale of [1,.77,.58,.44,.32]) {
      canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio*scale));
      context.fillStyle='#fff';
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(img,0,0,canvas.width,canvas.height);
      for(const quality of [.83,.64,.48]) {
        let src=canvas.toDataURL('image/webp',quality);
        if(!src.startsWith('data:image/webp;')) src=canvas.toDataURL('image/jpeg',quality);
        const image={src,alt:''};
        if(validMaterialImages([image])) return image;
      }
    }
    throw Error('圖片無法壓縮到可儲存的大小。');
  } finally { URL.revokeObjectURL(source); }
}

function edit(type,id) {
  const s = Object.hasOwn(strategies,type) ? strategies[type] : null, old = byId('activities',id);
  if(type==='evidence') return missing('資料判讀已從策略庫移除，已建立的場次仍可從課堂紀錄查看。');
  if(!s || (id && !old)) return missing();
  const mapSettings=type==='relations'?relationSettings(old?.fields):'';
  const crossSettings=type==='crosscheck'?'<fieldset class="mode-options"><legend>表格尺寸</legend>'+
    '<div class="relation-counts">'+[['rows','列數',2],['columns','欄數',3]].map(([key,label,initial])=>
      '<label class="field"><span>'+label+'</span><select name="'+key+'Count">'+
      Array.from({length:crosscheckLimits.max-crosscheckLimits.min+1},(_,i)=>{
        const value=i+crosscheckLimits.min;
        return '<option value="'+value+'" '+(value===(old?.fields?.[key+'Count']??initial)?'selected':'')+'>'+value+'</option>';
      }).join('')+'</select></label>').join('')+'</div><p>尺寸以學生要填寫的格子計算。做 T 表時可選 1 列 2 欄或 2 列 1 欄。</p></fieldset>':'';
  const frayerSettings=type==='frayer'?'<fieldset class="mode-options"><legend>作答模式</legend>'+
    '<label><input type="radio" name="frayerMode" value="classic" '+(old?.fields?.mode==='scaffold'?'':'checked')+'> 標準四格</label>'+
    '<label><input type="radio" name="frayerMode" value="scaffold" '+(old?.fields?.mode==='scaffold'?'checked':'')+'> 降階版・先分類</label>'+
    '<div id="frayer-cards">'+fields('words','分類詞卡',old?.fields?.words,{area:true,rows:4,placeholder:'混合例子與非例子，每行一張，共 4–16 張'})+'</div></fieldset>':'';
  main.innerHTML = '<a class="back" href="#'+(old?'activities':'library')+'">'+(old?'我的活動':'策略庫')+'</a>'+heading(old?'編輯活動':'新增活動',s.summary)+'<div class="editor"><form class="panel" id="editor">'+badge(type)+
    fields('title','活動名稱',old?.title,{required:true})+fields('unit','年級或單元',old?.unit,{placeholder:'例如：五年級・土地利用'})+
    fields('question',s.statement?'核心陳述':'核心問題',old?.question,{area:true,required:true,rows:2,placeholder:s.statement?'用最強的肯定或否定陳述，例如「這是最有效的方法」':''})+fields('materials','補充資料或討論說明',old?.materials,{area:true,rows:2,placeholder:'可以貼上資料文字或連結'})+
    '<div class="image-upload"><label class="field"><span>補充圖片</span><input type="file" id="material-image-files" accept="image/jpeg,image/png,image/webp" multiple aria-describedby="material-image-help"></label>'+
    '<p id="material-image-help">最多 '+materialImageLimits.count+' 張，可選 JPG、PNG 或 WebP。學生可直接在作答頁查看。</p><div id="material-image-list"></div><p id="material-image-status" role="status"></p></div>'+
    crossSettings+s.fields.filter(([name])=>type!=='relations'||name!=='nodes').map(([name,label,placeholder])=>fields(name,name==='analysisPrompt'?label+'（選填）':label,old?.fields[name],{required:name!=='analysisPrompt',placeholder,area:!['left','right','setA','setB','concept'].includes(name),rows:3})).join('')+
    mapSettings+frayerSettings+'<div class="actions wrap"><button type="submit" class="button primary">儲存活動</button><button type="button" id="preview" class="button secondary">更新預覽</button>'+(old?'':'<button type="button" id="sample" class="button subtle">帶入練習題</button>')+'</div><p class="error" role="alert"></p></form><section class="panel preview"><h2>學生畫面預覽</h2><div id="preview-content" class="empty">填入題目後可以更新預覽。</div></section></div>';
  const form = main.querySelector('#editor');
  const images=(old?.materialImages??[]).map(image=>({...image}));
  const imageFiles=form.querySelector('#material-image-files');
  const imageList=form.querySelector('#material-image-list');
  const imageStatus=form.querySelector('#material-image-status');
  const saveActivity=form.querySelector('[type=submit]');
  let loadingImages=false;
  function showImages() {
    imageList.innerHTML=images.map((image,index)=>
      '<div class="image-edit-row"><img src="'+esc(image.src)+'" alt="補充圖片 '+(index+1)+'">'+
      '<label class="field"><span>圖片 '+(index+1)+' 說明（選填）</span><input data-caption="'+index+'" maxlength="'+materialImageLimits.alt+'" value="'+esc(image.alt)+'"></label>'+
      '<button type="button" class="button secondary" data-remove-image="'+index+'" aria-label="移除圖片 '+(index+1)+'">移除</button></div>').join('');
    imageFiles.disabled=loadingImages||images.length>=materialImageLimits.count;
  }
  imageList.oninput=event=>{
    const input=event.target;
    if(input.hasAttribute('data-caption')) images[Number(input.dataset.caption)].alt=input.value;
  };
  imageList.onclick=event=>{
    const button=event.target.closest('[data-remove-image]');
    if(!button) return;
    images.splice(Number(button.dataset.removeImage),1);
    showImages();
    imageStatus.textContent='已移除圖片。';
    updatePreview();
  };
  imageFiles.onchange=async()=>{
    const files=[...imageFiles.files];
    if(!files.length) return;
    loadingImages=true;
    imageFiles.disabled=saveActivity.disabled=true;
    imageStatus.textContent='正在處理圖片…';
    const messages=[];
    for(const file of files) {
      if(images.length>=materialImageLimits.count) { messages.push('已達圖片數量上限。'); break; }
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)) { messages.push('請選擇 JPG、PNG 或 WebP。'); continue; }
      try { images.push(await prepareMaterialImage(file)); }
      catch(e) { messages.push(file.name+'：'+(e.message||'無法加入圖片。')); }
    }
    loadingImages=false;
    imageFiles.value='';
    saveActivity.disabled=false;
    showImages();
    imageStatus.textContent=messages.join(' ')||'已加入圖片。';
    updatePreview();
  };
  showImages();
  const cardSettings=form.querySelector('#frayer-cards');
  const mapData=mapSettings?bindRelationSettings(form,old?.fields):null;
  if(cardSettings) {
    const syncMode=()=>{
      const enabled=form.elements.frayerMode.value==='scaffold';
      cardSettings.hidden=!enabled;
      form.elements.words.disabled=!enabled;
    };
    form.querySelector('.mode-options').onchange=event=>{ if(event.target.name==='frayerMode') syncMode(); };
    syncMode();
  }
  function data() {
    const values = Object.fromEntries(Array.from(new FormData(form),([k,v])=>[k,v.trim()]));
    const activityFields=Object.fromEntries(s.fields.map(([name])=>[name,values[name]]));
    if(mapData) Object.assign(activityFields,mapData());
    if(crossSettings) {
      activityFields.rowsCount=Number(values.rowsCount);
      activityFields.columnsCount=Number(values.columnsCount);
    }
    if(cardSettings) {
      activityFields.mode=values.frayerMode;
      if(values.frayerMode==='scaffold') activityFields.words=values.words;
    }
    return {id:old?.id ?? uid(),strategy:type,title:values.title,unit:values.unit,question:values.question,materials:values.materials,
      ...(images.length?{materialImages:images.map(({src,alt})=>({src,alt:alt.trim()}))}:{}),fields:activityFields};
  }
  function updatePreview() {
    const a = data(), error = validateActivity(a);
    form.querySelector('.error').textContent = error;
    if(error) return;
    const draft = main.querySelector('#preview-content');
    draft.className = '';
    const previewActivity=crossSettings?{...a,requireAnalysis:Boolean(a.fields.analysisPrompt)}:a;
    draft.innerHTML = '<h3>'+esc(a.title)+'</h3><p>'+esc(a.question)+'</p>'+supplementalMaterials(a)+interaction(previewActivity);
    bindInteraction(draft,a);
  }
  main.querySelector('#preview').onclick = updatePreview;
  const sample = main.querySelector('#sample');
  if(sample) sample.onclick = () => {
    const scaffold=cardSettings&&form.elements.frayerMode.value==='scaffold';
    const example=scaffold?frayerScaffoldExample:s.example;
    const otherExample=scaffold?s.example:frayerScaffoldExample;
    if(crossSettings) {
      for(const key of ['rows','columns']) {
        if(!form.elements[key].value.trim()) form.elements[key+'Count'].value=String(lines(example[key]).length);
      }
    }
    for(const [key,value] of Object.entries(example)) {
      const input=form.elements[key];
      if(input&&(!input.value.trim()||(cardSettings&&input.value===otherExample[key]))) input.value=value;
    }
    updatePreview();
  };
  form.onsubmit = ev => {
    ev.preventDefault();
    if(loadingImages) return;
    const a = data(), error = validateActivity(a);
    form.querySelector('.error').textContent = error;
    if(error) return;
    try { upsert('activities',a); }
    catch { form.querySelector('.error').textContent='瀏覽器空間不足，無法儲存這份活動。請移除部分圖片後再試。'; return; }
    location.hash = '#activities';
    toast('已儲存活動');
  };
  if(old) updatePreview();
}

function viewpointTable(fields, cell) {
  const cross=Object.hasOwn(fields,'rows');
  const columns=lines(fields.columns);
  const head=columns.map(column=>'<th scope="col">'+esc(column)+'</th>').join('');
  const rows=lines(cross?fields.rows:fields.roles).map((role,i)=>'<tr><th scope="row">'+esc(role)+'</th>'+
    columns.map((column,j)=>'<td>'+cell(i,j,role+'／'+column)+'</td>').join('')+'</tr>').join('');
  return '<div class="table-wrap" tabindex="0" role="region" aria-label="'+(cross?'交叉比對表':'觀點圖表')+'"><table class="view-table"><caption>'+
    (cross?'交叉比對表':'觀點圖表')+'</caption><thead><tr><th scope="col">'+(cross?'比較對象':'角色')+'</th>'+head+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}

function causeMap(fields, slot) {
  const nodes=relationNodes(fields);
  const node=({label,index,role})=>'<div class="relation-node relation-'+role+'"><span class="node-label">'+esc(label)+'</span>'+
    slot(index,label)+'</div>';
  const branch=role=>{
    const selected=nodes.filter(item=>item.role===role);
    return '<div class="relation-branch relation-branch-'+role+'" role="group" aria-label="'+relationLabels[role]+'" style="--branches:'+selected.length+'"'+
      (selected.length>1?' data-multiple':'')+'>'+selected.map(node).join('')+'</div>';
  };
  const connector='<span class="relation-link" aria-hidden="true"></span>';
  return '<div class="diagram-scroll"><div class="relation-map" role="group" aria-label="因果關係導圖">'+
    branch('cause')+connector+nodes.filter(item=>item.role==='event').map(node).join('')+connector+branch('effect')+'</div></div>';
}

function vennMap(fields, slot) {
  const regions=vennRegions(fields);
  const circles='<div class="venn-circle circle-a"></div><div class="venn-circle circle-b"></div>';
  const zones=['a','both','b'].map(key=>'<div class="venn-zone zone-'+key+'"><strong>'+esc(regions[key])+'</strong>'+slot(key,regions[key])+'</div>').join('');
  return '<div class="diagram-scroll"><div class="venn-map" role="group" aria-label="文氏圖">'+circles+zones+'</div></div>'+
    '<div class="venn-none"><strong>'+esc(regions.none)+'</strong>'+slot('none',regions.none)+'</div>';
}

function attainmentMap(slot) {
  return '<div class="attainment-grid">'+Object.entries(attainmentRegions).map(([key,label])=>
    '<section class="attainment-zone" role="group" aria-label="'+label+'"><h3>'+label+'</h3>'+slot(key,label)+'</section>'
  ).join('')+'</div>';
}

function frayerMap(concept, cell) {
  return '<section class="frayer-map" aria-label="弗萊爾模型"><p class="frayer-concept"><strong>'+esc(concept)+'</strong></p>'+
    '<div class="frayer-grid">'+frayerFields.map(([key,label,hint])=>cell(key,label,hint)).join('')+'</div></section>';
}

function groupAnswer(activity, value) {
  const words=lines(activity.fields.words);
  return (readGrouping(activity,value)??[]).map(entry=>({
    name:entry.name,description:entry.description,cards:entry.cards.map(index=>words[index])
  }));
}

function reportValue(activity, key, value) {
  if(key!=='grouping') return value??'';
  return groupAnswer(activity,value).map(group=>[
    group.name,group.description,group.cards.join('、')
  ].join('\n')).join('\n\n');
}

function answerSummary(activity, answers) {
  const {strategy,fields}=activity;
  if(!answers) return '';
  const word=value=>'<span class="answer-word">'+esc(value||'—')+'</span>';
  if(strategy==='grouping') return '<div class="open-group-grid">'+groupAnswer(activity,answers.grouping).map(group=>
    '<section class="open-group"><h4>'+esc(group.name)+'</h4><p>'+esc(group.description)+'</p>'+
    '<div class="peer-words">'+group.cards.map(word).join('')+'</div></section>'
  ).join('')+'</div>';
  if(strategy==='relations') return causeMap(fields,i=>word(answers['node'+i]));
  const placedWords=(_,label)=>{
    const placed=lines(fields.words).filter((_,i)=>answers['word'+i]===label);
    return '<div class="peer-words">'+(placed.length?placed.map(word).join(''):word(''))+'</div>';
  };
  if(strategy==='venn') return vennMap(fields,placedWords)+'<p class="peer-choice"><strong>集合關係</strong> '+esc(answers.relation)+'</p>';
  if(strategy==='attainment') return attainmentMap(placedWords)+
    '<dl class="peer-selection attainment-findings"><div><dt>共同特徵</dt><dd>'+esc(answers.features)+'</dd></div>'+
    '<div><dt>推想的概念名稱</dt><dd>'+esc(answers.conceptName)+'</dd></div></dl>';
  if(isFrayerScaffold(activity)) return '<section class="frayer-map"><p class="frayer-concept"><strong>'+esc(fields.concept)+'</strong></p>'+
    attainmentMap(placedWords)+'<div class="frayer-grid frayer-peer-fields">'+frayerFields.slice(0,2).reverse().map(([key,label])=>
      '<div class="frayer-cell"><h4>'+label+'</h4><p>'+esc(answers[key])+'</p></div>').join('')+'</div></section>';
  if(strategy==='frayer') return frayerMap(fields.concept,(key,label)=>
    '<div class="frayer-cell"><h4>'+label+'</h4><p>'+esc(answers[key])+'</p></div>');
  if(strategy==='crosscheck') return viewpointTable(fields,(i,j)=>esc(answers['cell'+i+'-'+j]))+
    (crosscheckNeedsAnalysis(activity)?'<p class="peer-reason"><strong>分析結論</strong> '+esc(answers.analysis)+'</p>':'');
  if(strategy==='perspectives') return viewpointTable(fields,(i,j)=>esc(answers['cell'+i+'-'+j]));
  if(strategy==='spectrum') {
    const value=Number(answers.choice);
    return '<div class="spectrum peer-spectrum"><strong>表態位置 '+esc(value)+'／100</strong>'+
      '<meter min="0" max="100" value="'+esc(value)+'" aria-label="表態位置"></meter>'+
      '<div class="endpoints"><span>'+esc(fields.left)+'</span><span>'+esc(fields.right)+'</span></div></div>';
  }
  return '<dl class="peer-selection">'+prompts(activity).map(([key,label])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(answers[key]??'')+'</dd></div>').join('')+'</dl>';
}

function showPeers(root, session, version) {
  let last;
  let loading;
  function render(responses) {
    const signature=JSON.stringify(responses??null);
    if(signature===last) return;
    last=signature;
    root.innerHTML=responses?'<section class="peer-section"><h2>同儕回覆</h2>'+
      (responses.length?'<div class="stack">'+responses.map(r=>'<article class="panel peer-card"><h3>'+esc(r.participant)+'</h3>'+
        answerSummary(session.activity,r.answers)+(r.reason?'<p class="peer-reason"><strong>原因</strong> '+esc(r.reason)+'</p>':'')+
        '</article>').join('')+'</div>':'<div class="empty">這一輪還沒有回覆。</div>')+'</section>':'';
  }
  async function refresh() {
    if(!session.online||version!==routeVersion||loading) return;
    loading=true;
    clearTimeout(peerTimer);
    try {
      const current=await api.call('/sessions/'+session.id+'?view=peers');
      if(version===routeVersion) render(current.round===session.round?current.responses:undefined);
    } catch {
      if(version===routeVersion) render(undefined);
    } finally {
      loading=false;
      if(version===routeVersion) peerTimer=setTimeout(refresh,5000);
    }
  }
  render(session.responses);
  if(session.online) peerTimer=setTimeout(refresh,5000);
  return refresh;
}

function interaction(a) {
  const f=a.fields;
  if(a.strategy==='corners'||a.strategy==='quadrant') {
    return '<fieldset class="choice-grid"><legend>'+(a.strategy==='corners'?'選擇立場':'選出性質不同的一項')+'</legend>'+lines(f.options??f.cards).map((value,i)=>'<label class="choice"><input type="radio" name="choice" value="'+esc(value)+'" required><span class="letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(value)+'</span></label>').join('')+'</fieldset>';
  }
  if(a.strategy==='spectrum') return '<div class="spectrum"><label for="spectrum">你的立場 <output>50</output></label><input id="spectrum" type="range" name="choice" min="0" max="100" value="50"><div class="endpoints"><span>'+esc(f.left)+'</span><span>'+esc(f.right)+'</span></div></div>';
  if(['crosscheck','perspectives'].includes(a.strategy)) {
    const cross=a.strategy==='crosscheck';
    const analyze=crosscheckNeedsAnalysis(a);
    const table=viewpointTable(f,(i,j,label)=>'<textarea name="cell'+i+'-'+j+'" aria-label="'+esc(label)+'" maxlength="'+
      (cross?crosscheckLimits.cellLength:500)+'" rows="3" required></textarea>');
    if(!cross) return table;
    return '<p class="interaction-help">先依資料填表。如果資料沒有提到，可以填「未提供」。'+
      (analyze?'完成後，用表格裡的資料回答分析題。':'')+'</p>'+table+(analyze?
      '<section class="cross-analysis"><h3>根據表格做分析</h3><p>'+esc(f.analysisPrompt)+'</p>'+
      fields('analysis','分析結論','',{area:true,required:true,rows:4,placeholder:'引用表格中的資料，說明你的發現。'})+'</section>':'');
  }
  if(a.strategy==='evidence') return '<div class="stack">'+lines(f.statements).map((label,i)=>'<fieldset class="evidence"><legend>'+esc(label)+'</legend><label class="field"><span>判斷</span><select name="category'+i+'" required><option value="">請選擇</option><option>可查證的敘述</option><option>觀點</option><option>資訊不足</option></select></label>'+fields('check'+i,'如何查證？','',{required:true})+'</fieldset>').join('')+'</div>';
  if(a.strategy==='grouping') return '<p class="interaction-help">先建立需要的類別，再拖曳詞卡，或點詞卡後按「放在這裡」。每類都要寫共同特徵和名稱。</p>'+
    '<div class="word-bank" aria-label="待分類的詞卡"></div><div class="open-group-grid"></div>'+
    '<div class="actions wrap open-group-toolbar"><button type="button" class="button secondary" data-add-group>新增類別</button></div>'+
    '<input type="hidden" name="grouping">';
  if(isFrayerScaffold(a)) return frayerScaffold(a);
  if(a.strategy==='frayer') return frayerMap(f.concept,(key,label,hint)=>
    '<div class="frayer-cell">'+fields(key,label,'',{area:true,required:true,rows:3,placeholder:hint})+'</div>');
  const bank = '<p class="interaction-help">拖曳詞卡到圖上，也可先點詞卡、再點空格。已放好的詞卡可以移回詞庫。</p><div class="word-bank" aria-label="概念詞庫"></div>';
  const inputs='<div class="slot-fields"></div>';
  if(a.strategy==='attainment') return bank+attainmentMap(key=>'<div class="drop-slot" data-zone="'+key+'"></div>')+inputs+
    fields('features','共同特徵','',{area:true,required:true,rows:3,placeholder:'這些例子有哪些共同點？'})+
    fields('conceptName','推想的概念名稱','',{required:true,placeholder:'試著為這個概念取名'});
  if(a.strategy==='relations') {
    return bank+causeMap(f,(i,name)=>'<button type="button" class="drop-slot" data-node="'+i+'" aria-label="'+esc(name)+'">放入詞卡</button>')+inputs;
  }
  if(a.strategy==='venn') {
    const map=vennMap(f,(key)=>'<div class="drop-slot" data-zone="'+key+'"></div>');
    return bank+map+'<label class="field"><span>集合 A「'+esc(f.setA)+'」與集合 B「'+esc(f.setB)+'」的關係</span>'+
      '<select name="relation" required><option value="">請選擇</option><option>All｜A 的所有特徵都在 B</option>'+
      '<option>Some｜A 與 B 有共同特徵，也有 A 獨有的特徵</option><option>None｜A 與 B 沒有共同特徵</option></select></label>'+inputs;
  }
  return '';
}

function frayerScaffold(activity) {
  return '<section class="frayer-map" aria-label="弗萊爾模型降階版"><p class="frayer-concept"><strong>'+esc(activity.fields.concept)+'</strong></p>'+
    '<ol class="frayer-steps"><li aria-current="step">分類詞卡</li><li>寫特徵與定義</li></ol>'+
    '<div data-frayer-step="sort"><p class="interaction-help">拖曳詞卡到「例子」或「非例子」，也可先點詞卡再點放置區。</p>'+
    '<div class="word-bank" aria-label="分類詞卡"></div>'+
    attainmentMap(key=>'<div class="drop-slot" data-zone="'+key+'"></div>')+
    '<button type="button" class="button primary frayer-next">下一步：寫特徵與定義</button><p class="error frayer-sort-error" role="alert"></p></div>'+
    '<div data-frayer-step="write" hidden><div class="frayer-sorted"></div><fieldset class="frayer-writing" disabled>'+
    fields('features','特徵','',{area:true,required:true,rows:3,placeholder:'這些例子有哪些共同特徵？'})+
    fields('definition','定義','',{area:true,required:true,rows:3,placeholder:'根據你找到的特徵，用自己的話定義這個概念。'})+
    '</fieldset><button type="button" class="button secondary frayer-back">回上一步調整分類</button></div><div class="slot-fields"></div></section>';
}

function bindInteraction(root,a) {
  if(a.strategy==='grouping') {
    bindGrouping(root,a);
    return;
  }
  const slider=root.querySelector('input[type="range"]');
  if(slider) slider.oninput=()=>root.querySelector('output').value=slider.value;
  const scaffold=isFrayerScaffold(a);
  if(!scaffold&&!['relations','venn','attainment'].includes(a.strategy)) return;
  const words=lines(a.fields.words);
  const bank=root.querySelector('.word-bank');
  const nodes=[...root.querySelectorAll('[data-node]')], zones=[...root.querySelectorAll('[data-zone]')];
  const placements=new Map();
  const zoneNames=scaffold||a.strategy==='attainment'?attainmentRegions:vennRegions(a.fields);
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
  if(scaffold) bindFrayerSteps(root,a,words,placements);
}

function bindFrayerSteps(root, activity, words, placements) {
  const sort=root.querySelector('[data-frayer-step="sort"]');
  const write=root.querySelector('[data-frayer-step="write"]');
  const writing=write.querySelector('fieldset');
  const status=root.querySelectorAll('.frayer-steps li');
  const next=sort.querySelector('button.frayer-next');
  const submit=root.matches('form')?root.querySelector('.student-submit'):null;
  const reason=root.querySelector('[name="reason"]');

  function showWriting(ready) {
    sort.hidden=ready;
    write.hidden=!ready;
    writing.disabled=!ready;
    status[ready?0:1].removeAttribute('aria-current');
    status[ready?1:0].setAttribute('aria-current','step');
    if(submit) submit.disabled=submit.hidden=!ready;
    if(reason) reason.disabled=reason.closest('.field').hidden=!ready;
  }

  next.onclick=()=>{
    const choices=Object.fromEntries([...placements].map(([i,key])=>['word'+i,attainmentRegions[key]]));
    const error=sort.querySelector('.frayer-sort-error');
    if(!validFrayerSorting(activity.fields,choices)) {
      error.textContent='請完成所有詞卡的分類，並在「例子」和「非例子」各放至少一張。';
      return;
    }
    error.textContent='';
    write.querySelector('.frayer-sorted').innerHTML=attainmentMap(key=>'<div class="peer-words">'+
      words.filter((_,i)=>placements.get(i)===key).map(word=>'<span class="answer-word">'+esc(word)+'</span>').join('')+'</div>');
    showWriting(true);
    writing.querySelector('[name="features"]').focus();
  };
  write.querySelector('.frayer-back').onclick=()=>{
    showWriting(false);
    next.focus();
  };
  showWriting(false);
}

function bindGrouping(root, activity) {
  const words=lines(activity.fields.words);
  const bank=root.querySelector('.word-bank');
  const grid=root.querySelector('.open-group-grid');
  const add=root.querySelector('[data-add-group]');
  const answer=root.querySelector('[name="grouping"]');
  const placements=new Map();
  const groups=[];
  let index=1;
  let selected=null;

  function chip(card) {
    return '<button type="button" class="chip" draggable="true" data-group-word="'+card+
      '" aria-pressed="'+(selected===card)+'">'+esc(words[card])+'</button>';
  }

  function storeAnswer() {
    answer.value=JSON.stringify(groups.map(group=>({
      name:group.name.trim(),description:group.description.trim(),
      cards:words.flatMap((_,card)=>placements.get(card)===group.id?[card]:[])
    })));
  }

  function renderCards() {
    bank.innerHTML='<span class="bank-label">待分類</span>'+words.map((_,card)=>placements.has(card)?'':chip(card)).join('')+
      '<button type="button" class="return-word" data-group-target="bank">移回詞庫</button>';
    for(const slot of grid.querySelectorAll('.open-group-drop')) {
      const id=Number(slot.dataset.groupTarget);
      slot.innerHTML=words.map((_,card)=>placements.get(card)===id?chip(card):'').join('')+
        '<button type="button" class="place-word" data-group-target="'+id+'">放在這裡</button>';
    }
    storeAnswer();
  }

  function renderGroups() {
    grid.innerHTML=groups.map((group,i)=>'<section class="open-group" role="group" aria-label="第 '+(i+1)+' 類">'+
      '<div class="open-group-title"><h3>第 '+(i+1)+' 類</h3><button type="button" class="button subtle" data-remove-group="'+group.id+'"'+
      (groups.length===1?' disabled':'')+'>移除類別</button></div>'+
      '<div class="open-group-drop" data-group-target="'+group.id+'"></div>'+
      '<label class="field"><span>共同特徵</span><textarea data-group-field="description" rows="2" maxlength="300" required>'+esc(group.description)+'</textarea></label>'+
      '<label class="field"><span>類別名稱</span><input data-group-field="name" maxlength="80" required value="'+esc(group.name)+'"></label></section>').join('');
    add.disabled=groups.length>=words.length;
    renderCards();
  }

  function place(card,target) {
    if(!Number.isInteger(card)||card<0||card>=words.length) return;
    if(target==='bank') placements.delete(card);
    else if(groups.some(group=>group.id===Number(target))) placements.set(card,Number(target));
    selected=null;
    renderCards();
  }

  function addGroup() {
    const id=index++;
    groups.push({id,name:'',description:''});
    renderGroups();
    return id;
  }

  add.onclick=()=>{
    const id=addGroup();
    grid.querySelector('button[data-group-target="'+id+'"]').focus();
  };
  grid.addEventListener('input',event=>{
    const field=event.target.closest('[data-group-field]');
    if(!field) return;
    const id=Number(field.closest('section').querySelector('[data-remove-group]').dataset.removeGroup);
    groups.find(group=>group.id===id)[field.dataset.groupField]=field.value;
    storeAnswer();
  });
  root.addEventListener('click',event=>{
    const remove=event.target.closest('[data-remove-group]');
    const token=event.target.closest('[data-group-word]');
    const target=event.target.closest('button[data-group-target]');
    if(remove) {
      const id=Number(remove.dataset.removeGroup);
      groups.splice(groups.findIndex(group=>group.id===id),1);
      for(const [card,assigned] of placements) if(assigned===id) placements.delete(card);
      selected=null;
      renderGroups();
      add.focus();
    } else if(token) {
      const card=Number(token.dataset.groupWord);
      selected=selected===card?null:card;
      renderCards();
      root.querySelector('[data-group-word="'+card+'"]').focus();
    } else if(target&&selected!==null) {
      const id=target.dataset.groupTarget;
      place(selected,id);
      root.querySelector('button[data-group-target="'+id+'"]').focus();
    }
  });
  root.addEventListener('dragstart',event=>{
    const token=event.target.closest('[data-group-word]');
    if(token) event.dataTransfer.setData('text/social-tool-group-word',token.dataset.groupWord);
  });
  root.addEventListener('dragover',event=>{
    if(event.target.closest('[data-group-target],.word-bank')&&event.dataTransfer.types.includes('text/social-tool-group-word')) event.preventDefault();
  });
  root.addEventListener('drop',event=>{
    const target=event.target.closest('[data-group-target],.word-bank');
    const card=event.dataTransfer.getData('text/social-tool-group-word');
    if(!target||card==='') return;
    event.preventDefault();
    place(Number(card),target.dataset.groupTarget??'bank');
  });
  addGroup();
}

function launch(id) {
  const a=byId('activities',id);
  if(!a || !Object.hasOwn(strategies,a.strategy)) return missing();
  const cross=a.strategy==='crosscheck';
  const analysisSettings=cross?'<fieldset class="mode-options"><legend>根據表格做分析</legend>'+
    '<label class="field"><span>本場次的分析方式</span><select name="requireAnalysis" aria-describedby="analysis-mode-help">'+
    '<option value="yes">顯示分析題，線上必填</option><option value="no">隱藏分析題，改為口頭討論</option></select></label>'+
    '<p id="analysis-mode-help"></p>'+fields('analysisPrompt','表格分析題',a.fields.analysisPrompt,{area:true,rows:3})+'</fieldset>':'';
  main.innerHTML='<a class="back" href="#activities">我的活動</a>'+heading('開始上課',a.title)+'<form class="panel narrow">'+fields('className','班級或場次名稱','',{required:true,placeholder:'例如：六年甲班'})+'<label class="field"><span>作答方式</span><select name="mode"><option value="group">小組</option><option value="individual">個人</option></select></label>'+analysisSettings+'<label class="field"><span>是否要求說明原因</span><select name="requireReason"><option value="yes">需要說明原因（必填）</option><option value="no" '+(strategies[a.strategy].reasonByDefault===false?'selected':'')+'>不需要說明原因</option></select></label><button class="button primary">建立場次</button><p class="error" role="alert"></p></form>';
  const launchForm=main.querySelector('form');
  if(cross) {
    const {requireAnalysis,analysisPrompt}=launchForm.elements;
    if(!analysisPrompt.value.trim()) requireAnalysis.value='no';
    const syncAnalysis=()=>{
      analysisPrompt.required=requireAnalysis.value==='yes';
      launchForm.querySelector('#analysis-mode-help').textContent=analysisPrompt.required?
        '學生填表後，須線上提交分析結論。':'學生上網填表。你可保留分析題，建立場次後在教師頁查看並帶領口頭討論。';
    };
    requireAnalysis.onchange=syncAnalysis;
    syncAnalysis();
  }
  launchForm.onsubmit=async ev=>{
    ev.preventDefault();
    const form=ev.currentTarget, submit=form.querySelector('button');
    submit.disabled=true;
    const values=new FormData(form);
    const className=values.get('className').trim();
    if(!className) { form.querySelector('.error').textContent='請輸入場次名稱。'; submit.disabled=false; return; }
    const activity={...a,requireReason:values.get('requireReason')==='yes'};
    if(cross) {
      activity.requireAnalysis=values.get('requireAnalysis')==='yes';
      activity.fields={...a.fields,analysisPrompt:values.get('analysisPrompt').trim()};
      if(activity.requireAnalysis&&!activity.fields.analysisPrompt) {
        form.querySelector('.error').textContent='請填寫本場次要讓學生回答的分析題。';
        submit.disabled=false;
        return;
      }
    }
    const base={id:uid(),teacherKey:uid()+uid(),activity,className,mode:values.get('mode'),created:new Date().toISOString()};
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

function historyPage(archived) {
  const items=read('sessions').filter(s=>Boolean(s.archived)===archived);
  const tabs='<nav class="tabs" aria-label="課堂紀錄分類">'+
    '<a class="tab" href="#history" '+(!archived?'aria-current="page"':'')+'>未封存</a>'+
    '<a class="tab" href="#history/archived" '+(archived?'aria-current="page"':'')+'>已封存</a></nav>';
  main.innerHTML=heading('課堂紀錄','查看各班場次與已收集的討論結果。')+tabs+'<div class="stack">'+
    (items.length?items.map(s=>'<article class="list-card"><div>'+badge(s.activity.strategy)+'<h2>'+esc(s.activity.title)+'</h2>'+
      '<p>'+esc(s.className)+' · '+esc(new Date(s.created).toLocaleDateString('zh-TW'))+'</p></div><div class="actions wrap">'+
      '<a class="button secondary" href="'+href('session',s.id)+'">查看場次</a>'+
      '<a class="button secondary" href="'+href('session',s.id,archived?'restore':'archive')+'">'+(archived?'解除封存':'封存')+'</a>'+
      '<a class="button danger" href="'+href('session',s.id,'delete')+'">刪除</a></div></article>').join(''):
      '<div class="empty">'+(archived?'目前沒有已封存場次。':'目前沒有未封存場次。')+'</div>')+'</div>';
}

function responseRows(session,responses) {
  const labels=prompts(session.activity);
  return [['活動','核心問題','班級','回合','組別／座號',...labels.map(([,label])=>label),'討論理由','提交時間'],...responses.map(r=>[session.activity.title,session.activity.question,session.className,r.round,r.participant,...labels.map(([key])=>reportValue(session.activity,key,r.answers[key])),r.reason,new Date(r.created).toLocaleString('zh-TW')])];
}

function publicSession(s) {
  return {id:s.id,activity:s.activity,mode:s.mode,round:s.round,online:s.online,open:s.open};
}

const participantOrder=new Intl.Collator('zh-Hant',{numeric:true});

function spectrumResults(activity, responses) {
  const sorted=responses.toSorted((a,b)=>Number(a.answers.choice)-Number(b.answers.choice)||participantOrder.compare(a.participant,b.participant));
  const lanes=[];
  const points=sorted.map((response,index)=>{
    const score=Math.min(100,Math.max(0,Number(response.answers.choice)||0));
    let lane=lanes.findIndex(previous=>score-previous>=16);
    if(lane<0) lane=lanes.length;
    lanes[lane]=score;
    return '<button type="button" class="result-point" data-result="'+index+'" style="--position:'+score+'%;--lane:'+lane+'" aria-label="'+esc(response.participant)+'，'+score+' 分，查看理由"><span>'+esc(response.participant)+'</span></button>';
  }).join('');
  return '<div class="result-scroll" tabindex="0" role="region" aria-label="全班表態光譜">'+
    '<div class="class-spectrum" style="--lanes:'+lanes.length+'"><div class="class-spectrum-track">'+points+
    [0,25,50,75,100].map(score=>'<span class="result-tick" style="--position:'+score+'%">'+score+'</span>').join('')+
    '</div><div class="endpoints"><span>'+esc(activity.fields.left)+'</span><span>'+esc(activity.fields.right)+'</span></div></div></div>'+
    '<h3>依分數排列的理由</h3><ol class="ordered-reasons">'+sorted.map((r,i)=>'<li id="result-reason-'+i+'" tabindex="-1"><strong>'+esc(r.participant)+'</strong><span class="result-score">'+esc(r.answers.choice)+' 分</span><p>'+esc(r.reason||'未提供理由')+'</p></li>').join('')+'</ol>';
}

function comparisonResults(session, responses) {
  const activity=session.activity;
  const participant=session.mode==='individual'?'座號':'組別';
  const showReason=responses.some(response=>response.reason);
  const sorted=responses.toSorted((a,b)=>participantOrder.compare(a.participant,b.participant));
  const grouping=activity.strategy==='grouping';
  const labels=prompts(activity);
  const headings=grouping?['類別名稱','共同特徵','詞卡']:labels.map(([,label])=>label);
  const cells=values=>values.map(value=>'<td>'+esc(value)+'</td>').join('');
  const who=response=>'<th scope="row">'+esc(response.participant)+'</th>';
  const rows=grouping?sorted.map(response=>{
    const groups=groupAnswer(activity,response.answers.grouping);
    if(!groups.length) return '<tr>'+who(response)+'<td colspan="'+(showReason?4:3)+'">無可顯示的分類</td></tr>';
    return groups.map((group,index)=>'<tr>'+who(response)+cells([group.name,group.description,group.cards.join('、'),...(showReason?[index===0?response.reason:'']:[])])+'</tr>').join('');
  }):sorted.map(response=>'<tr>'+who(response)+cells([...labels.map(([key])=>reportValue(activity,key,response.answers[key])),...(showReason?[response.reason]:[])])+'</tr>');
  return '<div class="result-scroll" tabindex="0" role="region" aria-label="全班回覆比較表"><table class="class-results"><caption class="visually-hidden">全班回覆比較表</caption><thead><tr>'+
    [participant,...headings,...(showReason?['討論理由']:[])].map(label=>'<th scope="col">'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
}

async function sessionPage(id,version,initialAction) {
  let s=byId('sessions',id);
  if(!s) return missing('找不到這個課堂場次。');
  let responses=[];
  let hasLoaded=false;
  let selectedRound;
  const offlineResponses=()=>read('responses').filter(r=>r.session===id);
  function render() {
    const link=s.online?url(href('join',id)):url(href('join',encode(publicSession(s))));
    const oralPrompt=s.activity.strategy==='crosscheck'&&!crosscheckNeedsAnalysis(s.activity)&&s.activity.fields.analysisPrompt;
    const historyHref=s.archived?'#history/archived':'#history';
    const linkPanel=s.archived?'<p>此場次已封存。你仍可查看及下載既有回覆。</p>':
      '<h2>學生連結</h2><p>'+esc(s.online?(s.open?'收件中':'已停止收件'):'檔案收件模式。學生送出後可下載回覆檔，由老師匯入。')+'</p>'+
      '<div class="share"><input aria-label="學生連結" readonly value="'+esc(link)+'"><button class="button primary" id="copy-link">複製學生連結</button><a class="button secondary" target="_blank" rel="noopener" href="'+esc(link)+'">開啟學生頁</a></div>';
    const collection=s.archived?'':(s.online?
      '<button id="refresh" class="button secondary">更新回覆</button><button id="toggle" class="button secondary">'+(s.open?'停止收件':'重新開放')+'</button><button id="visibility" class="button secondary">'+(s.visible?'暫停公開同儕回覆':'公開同儕回覆')+'</button>':
      '<label class="button secondary" for="import">匯入回覆檔</label><input id="import" type="file" accept=".json,application/json" multiple hidden>')+
      '<button id="next" class="button secondary">開啟下一輪</button>';
    const rounds=[...new Set([s.round,...responses.map(r=>r.round)])].sort((a,b)=>b-a);
    const round=selectedRound??s.round;
    const roundResponses=responses.filter(r=>r.round===round);
    const roundPicker=rounds.length>1?'<label class="result-round">查看回合 <select id="result-round">'+rounds.map(value=>
      '<option value="'+value+'" '+(value===round?'selected':'')+'>第 '+value+' 輪</option>').join('')+'</select></label>':'';
    main.innerHTML='<a class="back" href="'+historyHref+'">課堂紀錄</a>'+heading(s.activity.title,s.className+'・第 '+s.round+' 輪'+(s.archived?'・已封存':''))+
      '<section class="panel session-panel">'+badge(s.activity.strategy)+linkPanel+
      (oralPrompt?'<p class="materials"><strong>口頭討論題</strong> '+esc(oralPrompt)+'</p>':'')+'<div class="actions wrap session-actions">'+collection+
      '<button id="export" class="button secondary" '+(responses.length?'':'disabled')+'>下載 CSV</button>'+
      '<button id="session-archive" class="button secondary" '+(hasLoaded?'':'disabled')+'>'+(s.archived?'解除封存':'封存場次')+'</button>'+
      '<button id="session-delete" class="button danger" '+(hasLoaded?'':'disabled')+'>刪除場次</button></div><p class="error session-error" role="alert"></p></section>'+
      '<section class="results"><div class="result-heading"><h2>全班討論結果 <span>'+roundResponses.length+' 筆</span></h2>'+roundPicker+'</div>'+
      (roundResponses.length?(s.activity.strategy==='spectrum'?spectrumResults(s.activity,roundResponses):comparisonResults(s,roundResponses)):'<div class="empty">這一輪目前沒有回覆。</div>')+'</section>'+
      '<dialog class="panel activity-dialog" aria-labelledby="session-dialog-title" aria-describedby="session-dialog-description">'+
      '<form id="session-decision"><h2 id="session-dialog-title"></h2><p id="session-dialog-description"></p><p class="error" role="alert"></p>'+
      '<div class="actions wrap"><button type="button" class="button secondary" id="session-cancel" autofocus>取消</button>'+
      '<button type="button" class="button secondary" id="session-backup">下載 CSV</button>'+
      '<button class="button" id="session-confirm"></button></div></form></dialog>';
    const dialog=main.querySelector('dialog');
    const confirm=main.querySelector('#session-confirm');
    const cancel=main.querySelector('#session-cancel');
    const backup=main.querySelector('#session-backup');
    const title=main.querySelector('#session-dialog-title');
    const description=main.querySelector('#session-dialog-description');
    const downloadResults=()=>download('探究討論-'+s.className+'.csv',csv(responseRows(s,responses)),'text/csv;charset=utf-8');
    const picker=main.querySelector('#result-round');
    if(picker) picker.onchange=()=>{
      selectedRound=Number(picker.value);
      render();
      main.querySelector('#result-round').focus({preventScroll:true});
    };
    main.querySelector('.results').onclick=event=>{
      const point=event.target.closest('[data-result]');
      if(point) main.querySelector('#result-reason-'+point.dataset.result)?.focus();
    };
    let action;

    function ask(nextAction) {
      action=nextAction;
      const deleting=action==='delete';
      const restoring=action==='restore';
      title.textContent=deleting?'刪除場次':restoring?'解除封存':'封存場次';
      description.textContent='「'+s.activity.title+'」・'+s.className+'。'+(deleting?
        ' 刪除後無法復原，場次和所有回覆都會移除。需要留存時，請先下載 CSV。':
        restoring?(s.online?' 場次會回到「未封存」，可再手動開放收件。':' 場次會回到「未封存」，可再開啟下一輪。'):' 場次會移到「已封存」，停止收件與同儕公開，既有回覆可繼續查看及下載。');
      confirm.className='button '+(deleting?'danger-solid':'primary');
      confirm.textContent=deleting?'確認刪除':restoring?'確認解除封存':'確認封存';
      backup.hidden=!deleting||!responses.length;
      dialog.querySelector('.error').textContent='';
      dialog.showModal();
    }
    cancel.onclick=()=>dialog.close();
    backup.onclick=downloadResults;
    main.querySelector('#export').onclick=downloadResults;
    main.querySelector('#session-archive').onclick=()=>ask(s.archived?'restore':'archive');
    main.querySelector('#session-delete').onclick=()=>ask('delete');
    dialog.oncancel=event=>{ if(confirm.disabled) event.preventDefault(); };
    main.querySelector('#session-decision').onsubmit=async event=>{
      event.preventDefault();
      confirm.disabled=cancel.disabled=true;
      try {
        if(action==='delete') {
          if(s.online) {
            try { await api.call('/sessions/'+id,null,s.teacherKey,'DELETE'); }
            catch(error) { if(error.status!==404) throw error; }
          } else save('responses',read('responses').filter(r=>r.session!==id));
          save('sessions',read('sessions').filter(item=>item.id!==id));
        } else {
          const archived=action==='archive';
          const patch={archived,open:false,visible:false};
          s=s.online?await api.call('/sessions/'+id,patch,s.teacherKey,'PATCH'):{...s,...patch};
          upsert('sessions',s);
        }
        if(version!==routeVersion) return;
        dialog.close();
        location.hash=action==='archive'||(action==='delete'&&s.archived)?'#history/archived':'#history';
        toast(action==='delete'?'已刪除場次與回覆':action==='archive'?'已封存場次':'已解除封存');
      } catch(error) {
        dialog.querySelector('.error').textContent=error.message;
        confirm.disabled=cancel.disabled=false;
      }
    };
    if(hasLoaded&&['archive','restore','delete'].includes(initialAction)) {
      const nextAction=initialAction;
      initialAction=null;
      if(nextAction==='delete'||(nextAction==='restore')===Boolean(s.archived)) ask(nextAction);
    }
    if(s.archived) return;
    main.querySelector('#copy-link').onclick=async()=>{
      try { await navigator.clipboard.writeText(link); toast('已複製學生連結'); }
      catch { main.querySelector('.share input').select(); toast('連結已選取，可手動複製。'); }
    };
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
      if(patch.round) selectedRound=undefined;
      upsert('sessions',s);
      await refresh();
    } catch(err) { if(version===routeVersion) main.querySelector('.session-error').textContent=err.message; }
  }
  async function refresh() {
    try {
      if(s.online) {
        const result=await api.call('/sessions/'+id,null,s.teacherKey);
        s=result.session;
        upsert('sessions',s);
        responses=result.responses;
      } else responses=offlineResponses();
      hasLoaded=true;
      if(version===routeVersion) render();
    } catch(err) {
      if(version===routeVersion) {
        hasLoaded=err.status===404;
        render();
        main.querySelector('.session-error').textContent=err.message;
      }
    }
  }
  await refresh();
}

function validResponse(r,s) {
  const keys=prompts(s.activity);
  if(isFrayerScaffold(s.activity)&&(!r?.answers||!validFrayerSorting(s.activity.fields,r.answers))) return false;
  return r?.session===s.id && typeof r.participant==='string' && r.participant.length<=30 &&
    typeof r.reason==='string' && r.reason.length<=2500 && (s.activity.requireReason===false || r.reason.trim()) && Number.isInteger(r.round) && r.round>0 &&
    r.id===s.id+':'+r.round+':'+r.participant && Number.isFinite(Date.parse(r.created)) &&
    keys.every(([key])=>key==='grouping'?Boolean(readGrouping(s.activity,r.answers?.[key])):
      typeof r.answers?.[key]==='string' && r.answers[key].length<=2500 && r.answers[key].trim());
}

function bindGroupTable(picker, form, session, refreshPeers) {
  const id='/sessions/'+session.id+'/group-table';
  const status=picker.querySelector('[role=status]');
  const error=form.querySelector('.submission-error');
  const output=form.querySelector('.submission');
  const submit=form.querySelector('.student-submit');
  const controls=new Map([...form.querySelectorAll('textarea[name]')].map(input=>[input.name,input]));
  const pending=new Map();
  let participant='';
  let inFlight;
  let timer;
  let submitting=false;

  const request=(action,fields)=>api.call(id,{action,participant,round:session.round,fields});
  function display(result) {
    for(const [key,input] of controls) {
      const value=result.fields[key]??'';
      if(!pending.has(key)&&input.value!==value&&input!==document.activeElement) input.value=value;
    }
    const message=pending.size?'正在同步修改…':result.submitted?'全組已送出。若再修改，請重新送出。':
      result.complete?'全組已填完，可送出這份表格。':'已同步。請與組員分工填寫不同格子。';
    if(status.textContent!==message) status.textContent=message;
  }
  function sync() {
    if(inFlight) return inFlight;
    const sent=new Map(pending);
    const changes=Object.fromEntries([...sent].map(([key,edit])=>[key,edit.value]));
    inFlight=request(sent.size?'save':'load',sent.size?changes:undefined).then(result=>{
      for(const [key,edit] of sent) if(pending.get(key)===edit) pending.delete(key);
      if(form.isConnected) display(result);
    }).finally(()=>{inFlight=undefined;});
    return inFlight;
  }
  function schedule(delay=2500) {
    clearTimeout(timer);
    if(!form.isConnected||!participant) return;
    timer=setTimeout(async()=>{
      if(!form.isConnected) return;
      if(!submitting&&(!document.hidden||pending.size)) {
        try { await sync(); }
        catch(err) { status.textContent=pending.size?'修改尚未同步，將重試。'+err.message:err.message; }
      }
      schedule(pending.size?700:2500);
    },delay);
  }
  async function flush() {
    if(inFlight) await inFlight;
    while(pending.size) await sync();
  }
  picker.onsubmit=async event=>{
    event.preventDefault();
    const next=picker.elements.participant.value.trim();
    if(!next||submitting) return;
    const button=picker.querySelector('button');
    button.disabled=true;
    form.querySelector('fieldset').disabled=true;
    submitting=true;
    clearTimeout(timer);
    try {
      await flush();
      const result=await api.call(id,{action:'load',participant:next,round:session.round});
      participant=next;
      picker.elements.participant.value=participant;
      controls.forEach(input=>{input.value='';});
      error.textContent='';
      output.textContent='';
      form.hidden=false;
      display(result);
      picker.querySelector('.active-group').textContent='共用表格 · '+participant;
    } catch(err) { status.textContent=err.message; }
    finally {
      submitting=false;
      form.querySelector('fieldset').disabled=false;
      button.disabled=false;
      schedule();
    }
  };
  form.oninput=event=>{
    const input=event.target;
    if(!controls.has(input.name)) return;
    pending.set(input.name,{value:input.value});
    output.textContent='';
    status.textContent='正在同步修改…';
    schedule(350);
  };
  form.onfocusout=()=>{ if(!submitting&&participant) schedule(350); };
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submitting||!participant) return;
    submitting=true;
    const fieldset=form.querySelector('fieldset');
    fieldset.disabled=submit.disabled=true;
    error.textContent='';
    try {
      await flush();
      display(await request('submit'));
      output.textContent='已送出全組表格。';
      await refreshPeers();
    } catch(err) { error.textContent=err.message; }
    finally {
      submitting=false;
      fieldset.disabled=submit.disabled=false;
      schedule();
    }
  };
}

async function join(token,version) {
  let s;
  try { s=token?.length===32 ? await api.call('/sessions/'+token) : decode(token); } catch { if(version===routeVersion) missing('無法開啟場次。請向老師確認學生連結。'); return; }
  if(version!==routeVersion) return;
  if(!s?.activity||!(Object.hasOwn(strategies,s.activity.strategy)||s.activity.strategy==='evidence')) return missing('學生連結有誤。請向老師確認。');
  const a=s.activity, participant=s.mode==='individual'?'座號':'組別';
  const shared=s.online&&s.mode==='group'&&supportsGroupTable(a);
  const requireReason=a.requireReason!==false;
  const reasonPrompt={
    corners:'你為什麼選擇這個立場？',
    quadrant:'你為什麼認為這一項的性質不同？',
    spectrum:'你為什麼選擇光譜上的這個位置？'
  };
  const entry=fields('participant',participant,'',{required:true,placeholder:s.mode==='individual'?'例如：12':'例如：第一組'});
  const reason=requireReason?fields('reason','說明原因','',{area:true,required:true,rows:3,placeholder:reasonPrompt[a.strategy]??'說明你的判斷、理由或證據。'}):'';
  const groupPicker=shared?'<form id="group-table-picker" class="panel"><h2>加入小組共用表</h2><p>組員請輸入相同的組別名稱，再分工填寫不同格子。全組完成後，由一人送出。</p>'+entry+'<button class="button primary">加入共用表</button><p class="active-group"></p><p role="status"></p></form>':'';
  main.innerHTML='<section class="student-intro">'+badge(a.strategy)+heading(a.title,'第 '+s.round+' 輪')+'<p class="prompt">'+esc(a.question)+'</p>'+supplementalMaterials(a)+'</section>'+
    (s.open?groupPicker+'<form class="student-form panel" '+(shared?'hidden novalidate':'')+'>'+(shared?'<fieldset class="shared-table-fields">':entry)+interaction(a)+reason+(shared?'</fieldset>':'')+'<button type="submit" class="button primary student-submit">'+(shared?'送出全組表格':'送出回覆')+'</button><p class="error submission-error" role="alert"></p><div class="submission" aria-live="polite"></div></form>':'<p class="empty">'+(s.archived?'此場次已封存。':'本輪已停止收件。')+'</p>')+
    '<div id="peer-responses"></div>';
  const peerRoot=main.querySelector('#peer-responses');
  const peerRefresh=showPeers(peerRoot,s,version);
  const form=main.querySelector('.student-form');
  if(!form) return;
  if(shared) {
    const picker=main.querySelector('#group-table-picker');
    picker.elements.participant.maxLength=30;
    bindGroupTable(picker,form,s,peerRefresh);
    return;
  }
  form.elements.participant.maxLength=30;
  bindInteraction(form,a);
  form.onsubmit=async ev=>{
    ev.preventDefault();
    const values=new FormData(form);
    const who=values.get('participant').trim(), reason=String(values.get('reason')??'').trim();
    const answers=Object.fromEntries(prompts(a).map(([key])=>[key,String(values.get(key)??'').trim()]));
    const r={id:s.id+':'+s.round+':'+who,session:s.id,participant:who,round:s.round,answers,reason,created:new Date().toISOString()};
    const error=form.querySelector('.submission-error'), output=form.querySelector('.submission'), submit=form.querySelector('.student-submit');
    error.textContent=''; output.textContent='';
    if(!who||!validResponse(r,s)) { error.textContent=a.strategy==='grouping'?'請放好所有詞卡，並為每類填寫共同特徵與名稱。':requireReason?'請完成作答並填寫原因，再送出。':'請完成作答再送出。'; return; }
    submit.disabled=true;
    try {
      if(s.online) {
        await api.call('/sessions/'+s.id+'/responses',r);
        output.textContent='已送出回覆。';
        await peerRefresh();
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

async function route() {
  const version=++routeVersion;
  clearTimeout(peerTimer);
  let parts;
  try { parts=location.hash.slice(1).split('/').map(decodeURIComponent); }
  catch { return missing(); }
  const [page,arg,id]=parts;
  links(page==='edit'||page==='launch'?'activities':page==='session'?'history':page||'library',page==='join');
  main.innerHTML='<p class="empty" role="status">載入中…</p>';
  if(teacherSyncKey()&&(['activities','history'].includes(page)||(page==='session'&&!byId('sessions',arg)))) {
    try { await syncTeacher(); } catch { if(version===routeVersion) toast('暫時無法同步，正在顯示這台裝置的資料。'); }
    if(version!==routeVersion) return;
  }
  if(page==='activities') activities();
  else if(page==='edit') edit(arg,id);
  else if(page==='launch') launch(arg);
  else if(page==='history') historyPage(arg==='archived');
  else if(page==='session') sessionPage(arg,version,id);
  else if(page==='join') join(arg,version);
  else if(page==='sync'&&api.enabled) teacherSyncPage();
  else library();
  window.scrollTo({top:0});
}

window.addEventListener('hashchange',route);
function syncOnReturn() {
  if(!teacherSyncKey()||location.hash.startsWith('#join/')) return;
  if(/^#(?:activities|history)(?:\/|$)/.test(location.hash)&&!main.querySelector('dialog[open], input:focus')) route();
  else syncTeacher().catch(()=>{});
}
window.addEventListener('online',syncOnReturn);
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible') syncOnReturn();
});
route();
