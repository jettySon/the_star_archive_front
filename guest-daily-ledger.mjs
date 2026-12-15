import {DatabaseSync} from 'node:sqlite';
import {openSync,closeSync} from 'node:fs';
import {randomUUID} from 'node:crypto';

export function koreanDay(at){
  return new Date(at.getTime()+9*3600000).toISOString().slice(0,10);
}
export function dailyLedger(file){
  if(file!==':memory:')closeSync(openSync(file,'a',0o600));
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS daily(guest TEXT,day TEXT,profile TEXT NOT NULL,draw TEXT NOT NULL,
    position INTEGER NOT NULL,request TEXT NOT NULL UNIQUE,stamp TEXT NOT NULL,basic TEXT,
    state TEXT NOT NULL DEFAULT 'open',deadline INTEGER,prose TEXT,PRIMARY KEY(guest,day));
    CREATE TABLE IF NOT EXISTS pending(draw TEXT PRIMARY KEY,guest TEXT,day TEXT,profile TEXT);
    CREATE TABLE IF NOT EXISTS receipts(guest TEXT,profile TEXT,scope TEXT,report TEXT NOT NULL,PRIMARY KEY(guest,profile,scope));
    CREATE TABLE IF NOT EXISTS guests(id TEXT PRIMARY KEY, seen TEXT);`);
  const query=(sql,...values)=>db.prepare(sql).get(...values);
  const run=(sql,...values)=>db.prepare(sql).run(...values);
  const find=(guest,day)=>query('SELECT * FROM daily WHERE guest=? AND day=?',guest,day);
  const receipt=(guest,profile,scope)=>JSON.parse(query('SELECT report FROM receipts WHERE guest=? AND profile=? AND scope=?',guest,profile,scope)?.report??'null');
  return {find,receipt,
    saveReceipt(guest,profile,scope,report){
      run('INSERT OR IGNORE INTO receipts VALUES(?,?,?,?)',guest,profile,scope,JSON.stringify(report));
      return receipt(guest,profile,scope);
    },close:()=>db.close(),
    guest(id,day){run('INSERT OR REPLACE INTO guests VALUES(?,?)',id,day);},
    known:id=>!!query('SELECT 1 FROM guests WHERE id=?',id),
    expire(day){run("DELETE FROM receipts WHERE scope LIKE 'concern:%' AND scope<?",'concern:'+day);run('DELETE FROM pending WHERE day<?',day);run('DELETE FROM daily WHERE day<?',day);const cutoff=new Date(Date.parse(day)-400*86400000).toISOString().slice(0,10);
      run('DELETE FROM receipts WHERE guest IN (SELECT id FROM guests WHERE seen<?)',cutoff);
      run('DELETE FROM guests WHERE seen<?',cutoff);},
    open(draw,guest,day,profile){run('INSERT INTO pending VALUES(?,?,?,?)',draw,guest,day,profile);},
    owns:(draw,guest,day,profile)=>!!query('SELECT 1 FROM pending WHERE draw=? AND guest=? AND day=? AND profile=?',draw,guest,day,profile),
    claim(guest,day,profile,draw,position,at=new Date(),report=null){
      run('INSERT OR IGNORE INTO daily(guest,day,profile,draw,position,request,stamp,basic) VALUES(?,?,?,?,?,?,?,?)',guest,day,profile,draw,position,report?.readingId??randomUUID(),at.toISOString(),report?JSON.stringify(report):null);
      return find(guest,day);
    },
    saveBasic(id,report){run('UPDATE daily SET basic=? WHERE request=? AND basic IS NULL',JSON.stringify(report),id);},
    beginProse(id,deadline=Date.now()+15000){return run("UPDATE daily SET state='writing',deadline=? WHERE request=? AND basic IS NOT NULL AND state='open'",deadline,id).changes===1;},
    finish(id,paragraphs){return run("UPDATE daily SET state='done',prose=? WHERE request=? AND state='writing'",JSON.stringify(paragraphs),id).changes===1;},
    abandonExpired(id,now){run("UPDATE daily SET state='done',prose='null' WHERE request=? AND state='writing' AND deadline<=?",id,now);},
  };
}
