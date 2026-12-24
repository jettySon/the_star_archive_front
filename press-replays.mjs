import {createCipheriv,createDecipheriv,createHash,randomBytes,randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

function storageKey(file){
  if(file===':memory:')return randomBytes(32);
  const path=(file instanceof URL?fileURLToPath(file):file)+'.replay-key';
  try{writeFileSync(path,randomBytes(32),{flag:'wx',mode:0o600})}
  catch(error){if(error.code!=='EEXIST')throw error}
  const key=readFileSync(path);
  if(key.length!==32)throw Error('운세 갱신 암호화 키를 확인하세요.');
  return key;
}
const digest=ticket=>createHash('sha256').update(ticket).digest('hex');
const count=n=>Number.isSafeInteger(n)&&n>=0?n:null;
const dayMs=86400000;

export function readingArchive(db,file,clock){
  db.exec(`PRAGMA foreign_keys=ON;
    PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS reading_replays(
      event INTEGER PRIMARY KEY REFERENCES ip_events(id) ON DELETE CASCADE,
      ref TEXT UNIQUE NOT NULL, ticket TEXT UNIQUE NOT NULL, original BLOB NOT NULL,
      version INTEGER NOT NULL DEFAULT 0, latest BLOB);
    CREATE TABLE IF NOT EXISTS api_calls(
      id INTEGER PRIMARY KEY, at INTEGER NOT NULL, address TEXT NOT NULL, scope TEXT NOT NULL,
      operation TEXT NOT NULL, model TEXT NOT NULL, status INTEGER, outcome TEXT NOT NULL,
      elapsed INTEGER NOT NULL, input INTEGER, output INTEGER, total INTEGER, cached INTEGER, reasoning INTEGER);
    CREATE INDEX IF NOT EXISTS api_call_time ON api_calls(at);
    CREATE INDEX IF NOT EXISTS api_call_owner ON api_calls(address,at);`);
  const key=storageKey(file);
  function seal(context,data){
    const nonce=randomBytes(12);
    const cipher=createCipheriv('aes-256-gcm',key,nonce);
    cipher.setAAD(Buffer.from(context));
    const encrypted=Buffer.concat([cipher.update(JSON.stringify(data),'utf8'),cipher.final()]);
    return Buffer.concat([nonce,cipher.getAuthTag(),encrypted]);
  }
  function open(context,blob){
    const cipher=createDecipheriv('aes-256-gcm',key,blob.subarray(0,12));
    cipher.setAuthTag(blob.subarray(12,28));
    cipher.setAAD(Buffer.from(context));
    return JSON.parse(Buffer.concat([cipher.update(blob.subarray(28)),cipher.final()]).toString());
  }
  const insert=db.prepare(`INSERT INTO api_calls(at,address,scope,operation,model,status,outcome,elapsed,
    input,output,total,cached,reasoning) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  return {
    save(event,snapshot){
      const ticket=randomBytes(32).toString('base64url'),ref=randomUUID();
      db.prepare('INSERT INTO reading_replays(event,ref,ticket,original) VALUES(?,?,?,?)')
        .run(event,ref,digest(ticket),seal(ref,snapshot));
      return ticket;
    },
    original(ref){
      const row=db.prepare(`SELECT original,address,scope,version FROM reading_replays
        JOIN ip_events ON id=event WHERE ref=?`).get(ref);
      if(row)return {...row,snapshot:open(ref,row.original)};
    },
    publish(ref,version,result){
      return db.prepare('UPDATE reading_replays SET version=version+1,latest=? WHERE ref=? AND version=?')
        .run(seal(ref+'/'+(version+1),result),ref,version).changes;
    },
    update(ticket,version){
      if(typeof ticket!=='string'||!/^[-_a-zA-Z0-9]{43}$/.test(ticket)||count(version)===null)return;
      const row=db.prepare('SELECT ref,version,latest FROM reading_replays WHERE ticket=? AND version>?')
        .get(digest(ticket),version);
      if(row)return {version:row.version,reflection:open(row.ref+'/'+row.version,row.latest)};
    },
    observe(address,scope,operation,{model,status,outcome,elapsed,usage}){
      const input=count(usage?.input_tokens),output=count(usage?.output_tokens);
      const total=count(usage?.total_tokens)??(input!==null&&output!==null?input+output:null);
      insert.run(clock().getTime(),address,scope,operation,model,status??null,outcome,elapsed,input,output,total,
        count(usage?.input_tokens_details?.cached_tokens),count(usage?.output_tokens_details?.reasoning_tokens));
    },
    calls({days=1,offset=0,address},day,size){
      if(![1,7,90].includes(days)||(address!==undefined&&(typeof address!=='string'||!/^[a-f0-9]{64}$/.test(address))))
        return {error:'INVALID'};
      const since=Date.parse(day+'T00:00:00+09:00')-(days-1)*dayMs;
      const where=' FROM api_calls WHERE at>=?'+(address?' AND address=?':'');
      const args=address?[since,address]:[since];
      const totals=db.prepare(`SELECT count(*) AS calls,count(total) AS measured,sum(total) AS total,
        sum(input) AS input,sum(output) AS output,count(*) FILTER(WHERE outcome!='ok') AS failed`+where).get(...args);
      const rows=db.prepare('SELECT *'+where+' ORDER BY id DESC LIMIT ? OFFSET ?').all(...args,size+1,offset);
      return {totals,rows:rows.slice(0,size),more:rows.length>size};
    }
  };
}
