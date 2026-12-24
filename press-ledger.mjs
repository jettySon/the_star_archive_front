import {readingArchive} from './press-replays.mjs';
import {DatabaseSync} from 'node:sqlite';
import {createHmac} from 'node:crypto';
import {isIP} from 'node:net';
import {koreanDay} from './guest-daily-ledger.mjs';

// The proxy, allowance checks and manual searches must agree on the same identity.
function canonicalIP(raw){
  if(typeof raw!=='string'||!isIP(raw)||raw.includes('%'))return;
  if(isIP(raw)===4)return raw;
  const address=new URL('http://['+raw+']/').hostname.slice(1,-1);
  if(!address.startsWith('::ffff:'))return address;
  return address.slice(7).split(':').flatMap(hex=>{
    const n=parseInt(hex,16);
    return [n>>8,n&255];
  }).join('.');
}

export async function clientIP(req,{publicOrigin,trustProxy},requireOrigin){
  const peer=canonicalIP(req.socket.remoteAddress);
  const loopback=peer==='127.0.0.1'||peer==='::1';
  const {host,origin}=req.headers;
  if(publicOrigin){
    if(host!==new URL(publicOrigin).host||(requireOrigin&&origin!==publicOrigin))return;
    if(trustProxy){
      const trusted=typeof trustProxy==='function'?await trustProxy(peer):loopback;
      return trusted?canonicalIP(req.headers['x-real-ip']):undefined;
    }
  }else if(trustProxy||!loopback||(requireOrigin&&origin!=='http://'+host)||
    !['localhost:'+req.socket.localPort,'127.0.0.1:'+req.socket.localPort].includes(host))return;
  return peer;
}

const pageSize=12;
export function pressLedger({usageFile=':memory:',clock=()=>new Date()}){
  const db=new DatabaseSync(usageFile);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS reading_pause(id INTEGER PRIMARY KEY, until_ms INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS ip_key(id INTEGER PRIMARY KEY, secret BLOB NOT NULL);
    INSERT OR IGNORE INTO ip_key VALUES(1,randomblob(32));
    CREATE TABLE IF NOT EXISTS ip_usage(address TEXT,scope TEXT,used INTEGER,stamp TEXT,
      PRIMARY KEY(address,scope));
    CREATE TABLE IF NOT EXISTS ip_blocks(address TEXT PRIMARY KEY, since INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS ip_events(id INTEGER PRIMARY KEY, at INTEGER NOT NULL,
      address TEXT NOT NULL, action TEXT NOT NULL, scope TEXT, amount INTEGER);
    CREATE INDEX IF NOT EXISTS ip_event_owner ON ip_events(address,id);
    CREATE INDEX IF NOT EXISTS ip_event_time ON ip_events(at);`);
  const archive=readingArchive(db,usageFile,clock);
  const secret=db.prepare('SELECT secret FROM ip_key WHERE id=1').get().secret;
  const identify=ip=>createHmac('sha256',secret).update(ip).digest('hex');
  const lookup=db.prepare('SELECT used,stamp FROM ip_usage WHERE address=? AND scope=?');
  const save=db.prepare(`INSERT INTO ip_usage VALUES(?,?,1,?)
    ON CONFLICT(address,scope) DO UPDATE SET used=used+1 WHERE used<?`);
  const block=db.prepare('SELECT since FROM ip_blocks WHERE address=?');
  const anyBlock=db.prepare('SELECT 1 FROM ip_blocks LIMIT 1');
  const blocked=address=>!!block.get(address);
  const log=db.prepare('INSERT INTO ip_events(at,address,action,scope,amount) VALUES(?,?,?,?,?)');
  const event=(address,action,scope=null,amount=null)=>log.run(clock().getTime(),address,action,scope,amount);
  const active=new Map();
  let cleaned;
  function maintain(){
    const now=clock(),today=koreanDay(now);
    if(cleaned!==today){
      db.prepare("DELETE FROM ip_usage WHERE scope LIKE 'daily:%' AND scope<?").run('daily:'+today);
      const midnight=Date.parse(today+'T00:00:00+09:00');
      const cutoff=midnight-89*86400000;
      db.prepare('DELETE FROM ip_events WHERE at<?').run(cutoff);
      db.prepare('DELETE FROM api_calls WHERE at<?').run(cutoff);
      cleaned=today;
    }
    return today;
  }
  let cleanup;
  function schedule(){
    maintain();
    const next=Date.parse(cleaned+'T00:00:00+09:00')+86400000;
    cleanup=setTimeout(schedule,Math.max(1000,next-clock().getTime())).unref();
  }
  schedule();
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE');
    try{
      const result=fn();
      db.exec('COMMIT');
      return result;
    }catch(error){
      db.exec('ROLLBACK');
      throw error;
    }
  }
  function history(address,offset){
    return db.prepare(`SELECT at,address,action,scope,amount,ref,version FROM ip_events LEFT JOIN reading_replays ON event=id
      ${address?'WHERE address=?':''} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(...(address?[address]:[]),pageSize+1,offset);
  }
  function page(rows){
    return {rows:rows.slice(0,pageSize),more:rows.length>pageSize};
  }
  function admin(op,body,actor){
    const day=maintain();
    const {target,scope,offset=0}=body;
    if(!Number.isSafeInteger(offset)||offset<0)return {error:'INVALID'};
    if(op==='calls')return archive.calls(body,day,pageSize);
    if(op==='exchange')return archive.exchange(body.ref);
    if(op==='events')return page(history(null,offset));
    if(op==='list'){
      // Old allowance rows have no timestamp. Never infer one from a migration.
      const rows=db.prepare(`WITH activity AS (
          SELECT address, MAX(at) AS recent FROM ip_events GROUP BY address
        ), usage AS (
          SELECT address, SUM(used) AS used FROM ip_usage GROUP BY address
        ), owners AS (
          SELECT address FROM usage UNION SELECT address FROM ip_blocks UNION SELECT address FROM activity
        )
        SELECT address, COALESCE(used,0) AS used, since, COALESCE(recent,since) AS last
        FROM owners LEFT JOIN usage USING(address) LEFT JOIN activity USING(address)
        LEFT JOIN ip_blocks USING(address) ${body.blocked===true?'WHERE since IS NOT NULL':''}
        ORDER BY last DESC, address LIMIT ? OFFSET ?`).all(pageSize+1,offset);
      return {...page(rows),day,blocks:db.prepare('SELECT COUNT(*) AS n FROM ip_blocks').get().n};
    }
    if(typeof target!=='string')return {error:'INVALID'};
    const ip=canonicalIP(target);
    const address=ip?identify(ip):target;
    if(!/^[a-f0-9]{64}$/.test(address))return {error:'INVALID'};
    const self=address===actor;
    if(op==='detail'){
      const usage=db.prepare('SELECT scope,used FROM ip_usage WHERE address=? ORDER BY scope').all(address);
      return {address,self,day,usage,since:block.get(address)?.since??null,...page(history(address,offset))};
    }
    if(op==='block'&&self)return {error:'SELF'};
    if(!['reset','block','unblock'].includes(op))return {error:'INVALID'};
    return transaction(()=>{
      if(op==='reset'){
        if(typeof scope!=='string')return {error:'INVALID'};
        const all=scope==='all';
        const prefix=address+'/';
        if(all?[...active.keys()].some(key=>key.startsWith(prefix)):active.has(prefix+scope))
          return {error:'BUSY'};
        const removed=db.prepare("DELETE FROM ip_usage WHERE address=? AND (scope=? OR ?='all') RETURNING used")
          .all(address,scope,scope);
        if(!removed.length)return {error:'STALE'};
        event(address,op,scope,removed.reduce((n,row)=>n+row.used,0));
      }else{
        const result=op==='block'
          ?db.prepare('INSERT OR IGNORE INTO ip_blocks VALUES(?,?)').run(address,clock().getTime())
          :db.prepare('DELETE FROM ip_blocks WHERE address=?').run(address);
        if(!result.changes)return {error:'STALE'};
        event(address,op);
      }
      return {ok:true};
    });
  }
  return {
    active,identify,blocked,maintain,admin,archive,hasBlocks:()=>!!anyBlock.get(),
    resumeAt:db.prepare('SELECT until_ms FROM reading_pause WHERE id=1').get()?.until_ms??0,
    pause:until=>db.prepare('INSERT OR REPLACE INTO reading_pause VALUES(1,?)').run(until),
    lookup:(address,scope)=>lookup.get(address,scope),
    charge:(address,scope,key,limit,snapshot)=>transaction(()=>{
      if(!save.run(address,scope,key,limit).changes)return false;
      const id=event(address,'read',scope,1).lastInsertRowid;
      return {ticket:snapshot?archive.save(id,snapshot):undefined};
    }),
    publish:(ref,{address,scope,version},result)=>transaction(()=>{
      if(!archive.publish(ref,version,result))return false;
      event(address,'refresh',scope,version+1);
      return true;
    }),
    close(){clearTimeout(cleanup);db.close()}
  };
}
