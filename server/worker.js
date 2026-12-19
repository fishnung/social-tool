import { strategies, lines, prompts, vennRegions, attainmentRegions, readGrouping, isFrayerScaffold, validFrayerSorting, validRelationFields, crosscheckLimits, crosscheckValidSize, crosscheckNeedsAnalysis, supportsGroupTable, validMaterialImages } from '../strategies.js';

const tokenPattern = /^[a-f0-9]{32}$/;
const keyPattern = /^[a-f0-9]{64}$/;
const text = (value, limit) => typeof value === 'string' && value.length<=limit && value.trim().length>0;
const optionalText = (value, limit) => typeof value === 'string' && value.length<=limit;
const hash = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))), b=>b.toString(16).padStart(2,'0')).join('');

function validActivity(a) {
  if(!a || !Object.hasOwn(strategies,a.strategy) || !tokenPattern.test(a.id) ||
    (a.requireReason!==undefined && typeof a.requireReason!=='boolean') || !text(a.title,140) || !text(a.question,2500) || !optionalText(a.materials,2500) || !optionalText(a.unit,140) || !validMaterialImages(a.materialImages)) return false;
  const limits={
    corners:{options:[4,4]},quadrant:{cards:[4,4]},perspectives:{roles:[2,5],columns:[2,4]},
    venn:{words:[1,16]},attainment:{words:[4,16]},grouping:{words:[3,16]}
  };
  if(a.strategy==='crosscheck') {
    if(a.requireAnalysis!==undefined&&typeof a.requireAnalysis!=='boolean') return false;
    const f=a.fields;
    return crosscheckValidSize(f)&&text(f.rows,2500)&&text(f.columns,2500)&&
      (crosscheckNeedsAnalysis(a)?text(f.analysisPrompt,2500):optionalText(f.analysisPrompt??'',2500));
  }
  if(a.strategy==='relations') return text(a.fields?.words,2500)&&text(a.fields?.nodes,2500)&&validRelationFields(a.fields);
  if(a.strategy==='venn'&&a.fields?.setA===a.fields?.setB) return false;
  if(a.strategy==='frayer'&&a.fields) {
    if(a.fields.mode!==undefined&&!['classic','scaffold'].includes(a.fields.mode)) return false;
    if(isFrayerScaffold(a)) {
      if(!text(a.fields.words,2500)) return false;
      const cards=lines(a.fields.words);
      if(cards.length<4||cards.length>16||new Set(cards).size!==cards.length) return false;
    }
  }
  return strategies[a.strategy].fields.every(([name])=>{
    const value=a.fields?.[name], range=limits[a.strategy]?.[name];
    if(!text(value,range?2500:140)) return false;
    if(!range) return true;
    const entries=lines(value);
    return entries.length>=range[0] && entries.length<=range[1] && (name!=='words'||new Set(entries).size===entries.length);
  });
}

function validAnswers(a, answers) {
  if(!answers || Array.isArray(answers) || typeof answers!=='object') return false;
  if(a.strategy==='grouping') return Object.keys(answers).length===1&&Boolean(readGrouping(a,answers.grouping));
  const keys=prompts(a);
  if(keys.length!==Object.keys(answers).length || !keys.every(([key])=>text(answers[key],2500))) return false;
  const f=a.fields;
  if(a.strategy==='spectrum') return /^(?:[0-9]|[1-9][0-9]|100)$/.test(answers.choice);
  if(a.strategy==='corners'||a.strategy==='quadrant') return lines(f.options??f.cards).includes(answers.choice);
  if(a.strategy==='relations') {
    const placements=keys.map(([key])=>answers[key]);
    const words=lines(f.words);
    return new Set(placements).size===keys.length && placements.every(word=>words.includes(word));
  }
  if(a.strategy==='crosscheck') return keys.every(([key])=>key==='analysis'||answers[key].length<=crosscheckLimits.cellLength);
  if(a.strategy==='venn') {
    const zones=Object.values(vennRegions(f));
    return /^(All｜A 的所有特徵都在 B|Some｜A 與 B 有共同特徵，也有 A 獨有的特徵|None｜A 與 B 沒有共同特徵)$/.test(answers.relation)
      && keys.slice(1).every(([key])=>zones.includes(answers[key]));
  }
  if(isFrayerScaffold(a)) return validFrayerSorting(f,answers);
  if(a.strategy==='attainment') {
    const zones=Object.values(attainmentRegions);
    return lines(f.words).every((_,i)=>zones.includes(answers['word'+i]));
  }
  if(a.strategy==='evidence') return keys.filter(([key])=>key.startsWith('category')).every(([key])=>['可查證的敘述','觀點','資訊不足'].includes(answers[key]));
  return true;
}

function sessionData(row, key, includeImages=true) {
  const activity=JSON.parse(row.activity);
  if(!includeImages) delete activity.materialImages;
  const data={id:row.id,activity,mode:row.mode,round:row.round,open:Boolean(row.open)&&!row.archived,archived:Boolean(row.archived),online:true};
  return key ? {...data,teacherKey:key,className:row.class_name,created:row.created,visible:Boolean(row.visible)} : data;
}

function answerData(row) {
  return {participant:row.participant,round:row.round,answers:JSON.parse(row.answer_json),reason:row.reason,created:row.created};
}

async function groupTable(db,row,data,json) {
  const activity=JSON.parse(row.activity);
  if(row.mode!=='group'||!supportsGroupTable(activity)) return json({error:'此場次未使用小組共用表。'},404);
  if(!data||!text(data.participant,30)||!['load','save','submit'].includes(data.action)) return json({error:'請先輸入老師指定的組別。'},400);
  if(!row.open||row.archived||row.round!==data.round) return json({error:'這一輪已停止收件。請重新開啟學生連結。'},409);

  const participant=data.participant.trim();
  const address=[row.id,row.round,participant];
  const keys=prompts(activity).map(([key])=>key);
  const required=activity.requireReason===false?keys:[...keys,'reason'];
  const saved=await db.prepare('SELECT answer_json,reason FROM responses WHERE session_id=? AND round=? AND participant=?').bind(...address).first();
  const previous=saved?{...JSON.parse(saved.answer_json),...(required.includes('reason')?{reason:saved.reason}:{})}:{};
  const draft=()=>db.prepare('SELECT fields_json FROM group_tables WHERE session_id=? AND round=? AND participant=?').bind(...address).first();
  if(data.action==='save') {
    const changes=data.fields;
    if(!changes||typeof changes!=='object'||Array.isArray(changes)||!Object.entries(changes).length||
      Object.entries(changes).some(([key,value])=>!required.includes(key)||!optionalText(value,key.startsWith('cell')?
        (activity.strategy==='crosscheck'?crosscheckLimits.cellLength:500):2500))) return json({error:'表格內容格式有誤。'},400);
    const patch=JSON.stringify(changes);
    const write=await db.prepare(`INSERT INTO group_tables (session_id,round,participant,fields_json)
      SELECT id,round,?,json_patch(?,?) FROM sessions WHERE id=? AND round=? AND open=1 AND archived=0
      ON CONFLICT (session_id,round,participant) DO UPDATE SET fields_json=json_patch(group_tables.fields_json,?)`)
      .bind(participant,JSON.stringify(previous),patch,row.id,row.round,patch).run();
    if(!write.meta.changes) return json({error:'這一輪已停止收件。'},409);
  }
  const record=await draft();
  const fields=record?JSON.parse(record.fields_json):previous;
  const complete=required.every(key=>text(fields[key],2500));
  if(data.action==='submit') {
    if(!complete) return json({error:'還有欄位未完成。請和組員一起填完再送出。'},400);
    const answers=Object.fromEntries(keys.map(key=>[key,fields[key].trim()]));
    if(!validAnswers(activity,answers)) return json({error:'請確認表格內容後再送出。'},400);
    const reason=activity.requireReason===false?'':fields.reason.trim();
    const write=await db.prepare(`INSERT INTO responses (session_id,round,participant,answer_json,reason,created)
      SELECT id,round,?,?,?,? FROM sessions WHERE id=? AND round=? AND open=1 AND archived=0 AND
      (SELECT fields_json FROM group_tables WHERE session_id=? AND round=? AND participant=?) IS ?
      ON CONFLICT (session_id,round,participant) DO UPDATE SET answer_json=excluded.answer_json,reason=excluded.reason,created=excluded.created`)
      .bind(participant,JSON.stringify(answers),reason,new Date().toISOString(),row.id,row.round,...address,record?.fields_json??null).run();
    if(!write.meta.changes) return json({error:'表格或場次剛更新。請確認目前內容後再送出。'},409);
    return json({fields,complete,submitted:true},201);
  }
  return json({fields,complete,submitted:Boolean(saved)&&required.every(key=>String(fields[key]??'').trim()===String(previous[key]??'').trim())});
}

async function teacherSpace(request, db, itemsRoute, json, body) {
  const key=request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if(!key) return json({error:'請輸入有效的教師同步碼。'},403);
  const keyHash=await hash(key);
  if(request.method==='POST'&&!itemsRoute) {
    await db.prepare('INSERT OR IGNORE INTO teacher_spaces (key_hash) VALUES (?)').bind(keyHash).run();
    return json({ok:true},201);
  }
  const space=await db.prepare('SELECT 1 FROM teacher_spaces WHERE key_hash=?').bind(keyHash).first();
  if(!space) return json({error:'找不到這組教師同步碼。'},404);
  if(request.method==='GET'&&!itemsRoute) {
    const {results:activities}=await db.prepare(`SELECT payload FROM teacher_space_items
      WHERE key_hash=? AND kind='activities' AND payload IS NOT NULL ORDER BY updated DESC, rowid DESC`).bind(keyHash).all();
    const {results:sessions}=await db.prepare(`SELECT s.*, i.payload AS session_key FROM teacher_space_items i
      JOIN sessions s ON s.id=i.item_id WHERE i.key_hash=? AND i.kind='sessions' AND i.payload IS NOT NULL
      ORDER BY s.created DESC`).bind(keyHash).all();
    return json({activities:activities.map(row=>JSON.parse(row.payload)),sessions:sessions.map(row=>sessionData(row,row.session_key,false))});
  }
  if(request.method==='PATCH'&&itemsRoute) {
    const operations=await body(420000);
    if(!Array.isArray(operations)||!operations.length||operations.length>20||operations.some(op=>
      !op||typeof op.id!=='string'||!tokenPattern.test(op.id)||!['activities','sessions'].includes(op.kind)||
      typeof op.seed!=='boolean'||(op.payload!==null&&(op.kind==='activities'?
        op.payload?.id!==op.id||!Object.hasOwn(strategies,op.payload?.strategy)||!validMaterialImages(op.payload?.materialImages)||JSON.stringify(op.payload).length>390000:
        typeof op.payload!=='string'||!keyPattern.test(op.payload))))) return json({error:'同步資料格式有誤。'},400);
    const statements=[];
    for(const op of operations) {
      if(op.kind==='sessions'&&op.payload!==null) {
        const session=await db.prepare('SELECT teacher_hash FROM sessions WHERE id=?').bind(op.id).first();
        if(!session||session.teacher_hash!==await hash(op.payload)) continue;
      }
      const payload=op.payload===null||op.kind==='sessions'?op.payload:JSON.stringify(op.payload);
      const conflict=op.seed?'DO NOTHING':'DO UPDATE SET payload=excluded.payload, updated=excluded.updated';
      statements.push(db.prepare(`INSERT INTO teacher_space_items (key_hash,kind,item_id,payload,updated) VALUES (?,?,?,?,?)
        ON CONFLICT (key_hash,kind,item_id) ${conflict}`).bind(keyHash,op.kind,op.id,payload,new Date().toISOString()));
    }
    if(statements.length) await db.batch(statements);
    return json({ok:true});
  }
  return json({error:'無法執行這個同步動作。'},405);
}

export default {
  async fetch(request, env) {
    const origin=request.headers.get('Origin');
    const allowed=new Set((env.FRONTEND_ORIGINS??'https://fishnung.github.io').split(',').map(s=>s.trim()));
    const headers={'Cache-Control':'no-store','Vary':'Origin'};
    if(origin&&allowed.has(origin)) headers['Access-Control-Allow-Origin']=origin;
    const json=(body,status=200)=>Response.json(body,{status,headers});
    if(origin&&!allowed.has(origin)) return json({error:'來源未獲授權。'},403);
    if(request.method==='OPTIONS') {
      return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, PATCH, DELETE, OPTIONS'}});
    }
    const address=new URL(request.url);
    const path=address.pathname;
    const space=path.match(/^(?:\/api)?\/teacher-space(\/items)?$/);
    if(space) return teacherSpace(request,env.DB,Boolean(space[1]),json,body);
    const route=path.match(/^(?:\/api)?\/sessions(?:\/([a-f0-9]{32})(\/(?:responses|group-table))?)?$/);
    if(!route) return json({error:'找不到服務。'},404);
    const [,id,responsesPath]=route;
    const method=request.method;
    const db=env.DB;
    async function body(limit=29000) {
      const raw=await request.text();
      if(raw.length>limit) return null;
      try { return JSON.parse(raw); } catch { return null; }
    }
    if(!id&&method==='POST') {
      const s=await body(400000);
      if(!s||!tokenPattern.test(s.id)||!keyPattern.test(s.teacherKey)||!validActivity(s.activity)||
        !text(s.className,140)||!['group','individual'].includes(s.mode)) return json({error:'場次資料不完整。'},400);
      const teacherHash=await hash(s.teacherKey);
      const created=new Date().toISOString();
      await db.prepare('INSERT OR IGNORE INTO sessions (id,teacher_hash,activity,class_name,mode,created) VALUES (?,?,?,?,?,?)').bind(s.id,teacherHash,JSON.stringify(s.activity),s.className,s.mode,created).run();
      const row=await db.prepare('SELECT * FROM sessions WHERE id = ? AND teacher_hash = ?').bind(s.id,teacherHash).first();
      if(!row) return json({error:'場次已存在，請重新建立。'},409);
      return json(sessionData(row,s.teacherKey),201);
    }
    if(!id) return json({error:'找不到場次。'},404);
    const row=await db.prepare('SELECT * FROM sessions WHERE id = ?').bind(id).first();
    if(!row) return json({error:'找不到場次。'},404);
    const header=request.headers.get('Authorization');
    const key=header?.startsWith('Bearer ')?header.slice(7):null;
    const teacher=!!key&&keyPattern.test(key)&&await hash(key)===row.teacher_hash;
    if(header&&!teacher) return json({error:'無法存取教師場次。'},403);
    if(responsesPath==='/group-table') {
      if(method!=='POST') return json({error:'無法執行這個動作。'},405);
      return groupTable(db,row,await body(),json);
    }
    if(!responsesPath&&method==='GET') {
      const session=!teacher&&address.searchParams.get('view')==='peers'?{round:row.round}:sessionData(row,teacher?key:null);
      if(teacher) {
        const {results}=await db.prepare('SELECT * FROM responses WHERE session_id=? ORDER BY round, created').bind(id).all();
        return json({session,responses:results.map(answerData)});
      }
      if(row.visible&&!row.archived) {
        const {results}=await db.prepare('SELECT participant,answer_json,reason FROM responses WHERE session_id=? AND round=? ORDER BY created').bind(id,row.round).all();
        session.responses=results.map(({participant,answer_json,reason})=>({participant,answers:JSON.parse(answer_json),reason}));
      }
      return json(session);
    }
    if(!responsesPath&&method==='DELETE') {
      if(!teacher) return json({error:'無法刪除教師場次。'},403);
      await db.batch([
        db.prepare('DELETE FROM responses WHERE session_id=? AND EXISTS (SELECT 1 FROM sessions WHERE id=? AND teacher_hash=?)').bind(id,id,row.teacher_hash),
        db.prepare('DELETE FROM sessions WHERE id=? AND teacher_hash=?').bind(id,row.teacher_hash)
      ]);
      return json({ok:true});
    }
    if(!responsesPath&&method==='PATCH'&&teacher) {
      const patch=await body();
      if(!patch||typeof patch!=='object'||Array.isArray(patch)||
        (patch.round!==undefined && patch.round!==row.round+1)||
        ['open','visible','archived'].some(k=>patch[k]!==undefined&&typeof patch[k]!=='boolean')) return json({error:'場次已更新，請重新整理後再試。'},409);
      const archived=patch.archived??Boolean(row.archived);
      if((archived||row.archived)&&(patch.open||patch.visible||patch.round!==undefined)) {
        return json({error:'請先解除封存，再調整收件或回合。'},409);
      }
      const open=!archived&&(patch.open??Boolean(row.open));
      const visible=!archived&&(patch.visible??Boolean(row.visible));
      const next=await db.prepare('UPDATE sessions SET round=?,open=?,visible=?,archived=? WHERE id=? AND round=? AND archived=? RETURNING *')
        .bind(patch.round??row.round,Number(open),Number(visible),Number(archived),id,row.round,row.archived).first();
      if(!next) return json({error:'場次已更新，請重新整理後再試。'},409);
      return json(sessionData(next,key));
    }
    if(responsesPath&&method==='POST') {
      const r=await body();
      const a=JSON.parse(row.activity);
      if(!r||r.session!==id||!text(r.participant,30)||!optionalText(r.reason,2500)||(a.requireReason!==false&&!r.reason.trim())||!validAnswers(a,r.answers)) return json({error:'請完成所有題目。'},400);
      if(row.archived) return json({error:'此場次已封存。'},409);
      if(!row.open||r.round!==row.round) return json({error:'這一輪已結束。請重新開啟老師的學生連結。'},409);
      const write=await db.prepare(`INSERT INTO responses (session_id,round,participant,answer_json,reason,created)
        SELECT id,round,?,?,?,? FROM sessions WHERE id=? AND open=1 AND archived=0 AND round=?
        ON CONFLICT(session_id,round,participant) DO UPDATE SET answer_json=excluded.answer_json,reason=excluded.reason,created=excluded.created`)
        .bind(r.participant.trim(),JSON.stringify(r.answers),a.requireReason===false?'':r.reason.trim(),new Date().toISOString(),id,r.round).run();
      return write.meta.changes ? json({ok:true},201) : json({error:'這一輪已結束。'},409);
    }
    return json({error:'無法執行這個動作。'},405);
  }
};
