import {api,uid} from './transport.js?v=5';

const prefix='social-tool:';
const syncKey=prefix+'teacher-sync-key';
const pendingKey=prefix+'teacher-sync-pending';
const kinds=['activities','sessions'];
const load=(key,fallback)=>{
  try { return JSON.parse(localStorage.getItem(key))??fallback; }
  catch { return fallback; }
};
const store=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
const compactSession=session=>{
  if(!session.online||!session.activity?.materialImages) return session;
  const {materialImages,...activity}=session.activity;
  return {...session,activity};
};
export const read=kind=>load(prefix+kind,[]);
export const teacherSyncKey=()=>localStorage.getItem(syncKey);
let running;

function queue(changes) {
  const merged=new Map(load(pendingKey,[]).map(op=>[op.kind+':'+op.id,op]));
  for(const change of changes) merged.set(change.kind+':'+change.id,{...change,revision:uid()});
  store(pendingKey,[...merged.values()]);
}

export function save(kind, items) {
  if(kind==='sessions') items=items.map(compactSession);
  if(api.enabled&&teacherSyncKey()&&kinds.includes(kind)) {
    const before=new Map(read(kind).filter(item=>kind==='activities'||item.online).map(item=>[item.id,item]));
    const changes=[];
    for(const item of items) {
      if(kind==='sessions'&&!item.online) continue;
      const old=before.get(item.id);
      if(!old||(kind==='activities'&&JSON.stringify(old)!==JSON.stringify(item))) {
        changes.push({kind,id:item.id,payload:kind==='activities'?item:item.teacherKey,seed:false});
      }
      before.delete(item.id);
    }
    for(const id of before.keys()) changes.push({kind,id,payload:null,seed:false});
    if(changes.length) {
      const prior=localStorage.getItem(pendingKey);
      queue(changes);
      try { store(prefix+kind,items); }
      catch(error) {
        if(prior===null) localStorage.removeItem(pendingKey);
        else localStorage.setItem(pendingKey,prior);
        throw error;
      }
      syncTeacher().catch(()=>{});
      return;
    }
  }
  store(prefix+kind,items);
}

export async function connectTeacher(code,create) {
  const key=create?uid()+uid():code.trim().toLowerCase();
  if(!/^[a-f0-9]{64}$/.test(key)) throw Error('請貼上完整的 64 碼教師同步碼。');
  await api.call('/teacher-space',null,key,create?'POST':'GET');
  const seeds=kinds.flatMap(kind=>read(kind).filter(item=>kind==='activities'||item.online).map(item=>({
    kind,id:item.id,payload:kind==='activities'?item:item.teacherKey,seed:true
  })));
  queue(seeds);
  localStorage.setItem(syncKey,key);
  return syncTeacher();
}

export function syncTeacher() {
  const key=teacherSyncKey();
  if(!api.enabled||!key) return Promise.resolve();
  if(!running) running=sync(key).finally(()=>{running=undefined;});
  return running;
}

async function sync(key) {
  while(true) {
    const changes=load(pendingKey,[]).slice(0,4);
    while(changes.length>1&&JSON.stringify(changes).length>410000) changes.pop();
    if(changes.length) {
      await api.call('/teacher-space/items',changes,key,'PATCH');
      const sent=new Set(changes.map(op=>op.revision));
      store(pendingKey,load(pendingKey,[]).filter(op=>!sent.has(op.revision)));
      continue;
    }
    const data=await api.call('/teacher-space',null,key);
    if(load(pendingKey,[]).length) continue;
    store(prefix+'activities',data.activities);
    store(prefix+'sessions',[...data.sessions.map(compactSession),...read('sessions').filter(item=>!item.online)]);
    return;
  }
}
