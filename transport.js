import { classroomApi } from './config.js?v=3';

export const uid = () => crypto.randomUUID().replaceAll('-','');
export const encode = value => {
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  return btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
};
export const decode = value => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))));
export const csv = rows => '\ufeff'+rows.map(row=>row.map(value=>{
  let text=String(value??'');
  if(/^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}).join(',')).join('\r\n');

export function download(name,data,type) {
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([data],{type}));
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

export const api={
  enabled:Boolean(classroomApi),
  async call(path,body,key,method=body?'POST':'GET') {
    if(!classroomApi) throw Error('目前未連線到課堂收件服務。');
    let response;
    try {
      const headers={};
      if(body) headers['Content-Type']='application/json';
      if(key) headers.Authorization='Bearer '+key;
      response=await fetch(classroomApi+path,{method,headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000)});
    } catch { throw Error('無法連線到課堂收件服務。請稍後再試。'); }
    let result;
    try { result=await response.json(); }
    catch { throw Error('課堂收件服務暫時無法使用。'); }
    if(!response.ok) {
      const error=Error(result.error??'課堂收件服務暫時無法使用。');
      error.status=response.status;
      throw error;
    }
    return result;
  }
};
