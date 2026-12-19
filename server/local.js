import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import worker from './worker.js';

const port=Number(process.env.PORT??'8766');
const host='127.0.0.1';
const origin='http://'+host+':'+port;
const database=new DatabaseSync(fileURLToPath(new URL('../.classroom.sqlite',import.meta.url)));
database.exec('PRAGMA foreign_keys = ON');
if(!database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='sessions'").get()) {
  database.exec(readFileSync(new URL('../migrations/0001_classrooms.sql',import.meta.url),'utf8'));
}

if(!database.prepare("SELECT name FROM pragma_table_info('sessions') WHERE name='archived'").get()) {
  database.exec(readFileSync(new URL('../migrations/0002_archive_sessions.sql',import.meta.url),'utf8'));
}
if(!database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='teacher_spaces'").get()) {
  database.exec(readFileSync(new URL('../migrations/0003_teacher_sync.sql',import.meta.url),'utf8'));
}
if(!database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='group_tables'").get()) {
  database.exec(readFileSync(new URL('../migrations/0004_group_tables.sql',import.meta.url),'utf8'));
}

const DB={
  async batch(statements) {
    database.exec('BEGIN');
    try {
      const result=statements.map(statement=>statement.run());
      database.exec('COMMIT');
      return result;
    } catch(error) {
      database.exec('ROLLBACK');
      throw error;
    }
  },
  prepare(sql) {
    const statement=database.prepare(sql);
    return {bind:(...args)=>({
      first:()=>statement.get(...args),
      all:()=>({results:statement.all(...args)}),
      run:()=>({meta:statement.run(...args)})
    })};
  }
};

const frontend=new Map([
  ['/', ['index.html','text/html']],['/index.html',['index.html','text/html']],
  ['/exploration.webp',['exploration.webp','image/webp']],
  ['/style.css',['style.css','text/css']],['/app.js',['app.js','text/javascript']],
  ['/strategies.js',['strategies.js','text/javascript']],['/transport.js',['transport.js','text/javascript']],
  ['/teacher-sync.js',['teacher-sync.js','text/javascript']]
]);

createServer(async (incoming,outgoing)=>{
  const address=new URL(incoming.url,origin);
  try {
    if(address.pathname.startsWith('/api/')) {
      const chunks=[];
      let size=0;
      const limit=['/api/teacher-space/items','/api/sessions'].includes(address.pathname)?550000:120000;
      for await(const chunk of incoming) {
        size+=chunk.length;
        if(size>limit) {
          outgoing.writeHead(413,{'Content-Type':'application/json'});
          return outgoing.end(JSON.stringify({error:'回覆內容過長。'}));
        }
        chunks.push(chunk);
      }
      const request=new Request(address,{method:incoming.method,headers:incoming.headers,body:chunks.length?Buffer.concat(chunks):undefined});
      const result=await worker.fetch(request,{DB,FRONTEND_ORIGINS:origin});
      outgoing.writeHead(result.status,Object.fromEntries(result.headers));
      return outgoing.end(Buffer.from(await result.arrayBuffer()));
    }
    if(address.pathname==='/config.js') {
      outgoing.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
      return outgoing.end("export const classroomApi = '/api';");
    }
    const asset=frontend.get(address.pathname);
    if(!asset) {
      outgoing.writeHead(404);
      return outgoing.end();
    }
    const [name,type]=asset;
    outgoing.writeHead(200,{'Content-Type':type.startsWith('text/')?type+'; charset=utf-8':type,'Cache-Control':'no-store'});
    return outgoing.end(readFileSync(new URL('../'+name,import.meta.url)));
  } catch {
    if(!outgoing.headersSent) outgoing.writeHead(500,{'Content-Type':'application/json'});
    return outgoing.end(JSON.stringify({error:'課堂服務發生錯誤。'}));
  }
}).listen(port,host,()=>console.log('社會探究工具箱 '+origin));
