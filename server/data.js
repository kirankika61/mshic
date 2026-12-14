const {createHash,timingSafeEqual}=require('node:crypto');
const seed=require('../server/seed.json');
const fields=require('../server/schema.json').flatMap(g=>g.fields);
const allowed=new Set([...fields.map(f=>f[0]),'id','demo','group','logo','showTag','tagLabel']);
const namespace='genesis:'+ (process.env.VERCEL_ENV||'development')+':';
const storeKey=namespace+'directory:v1';
function configured(){return !!((process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL)&&(process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN))}
async function redis(command){
 const response=await fetch(process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL,{method:'POST',headers:{Authorization:'Bearer '+(process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN),'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(9000)});
 if(!response.ok)throw Error('Storage unavailable');const body=await response.json();if(body.error)throw Error('Storage operation failed');return body.result
}
function valid(records){
 return Array.isArray(records)&&records.length===seed.length&&records.every((r,i)=>r&&r.id===seed[i].id&&['supported','other','none'].includes(r.group)&&typeof r.demo==='boolean'&&Object.entries(r).every(([k,v])=>allowed.has(k)&&(k==='showTag'?typeof v==='boolean':k==='demo'||typeof v==='string'))&&(!r.logo||/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(r.logo))&&fields.every(([k,,type])=>type!=='url'||!r[k]||/^https?:\/\//i.test(r[k])))
}
const documentLogos=require('./document-logos.json');
async function read(){
 const raw=configured()?await redis(['GET',storeKey]):null;
 const directory=raw?JSON.parse(raw):{version:0,records:seed};
 if(!directory.documentLogosApplied){
  directory.records=directory.records.map(record=>{
   const logo=documentLogos[record.id];
   return logo&&!record.logo?{...record,logo}:record;
  });
 }
 if(!directory.profileTagResetApplied){
  directory.records=directory.records.map(record=>({...record,showTag:false}));
 }
 return directory;
}
async function authenticate(req,res){
 const user=process.env.ADMIN_USERNAME,password=process.env.ADMIN_PASSWORD;
 if(!user||!password||!configured()){res.status(503).send('Admin setup required: configure the admin credentials and Upstash Redis, then redeploy.');return false}
 const input=req.headers.authorization||'';const hash=s=>createHash('sha256').update(s).digest();const key=namespace+'login:'+hash(String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown')).toString('hex');
 if(input.startsWith('Basic ')){
  if(Number(await redis(['GET',key]))>=15){res.setHeader('Retry-After','300');res.status(429).send('Too many attempts. Try again in five minutes.');return false}
  if(timingSafeEqual(hash(input),hash('Basic '+Buffer.from(user+':'+password).toString('base64'))))return true;
  await redis(['EVAL',"local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],300) end; return n",1,key]);
 }
 res.setHeader('WWW-Authenticate','Basic realm="GENESIS Admin", charset="UTF-8"');res.status(401).send('Sign in to edit the startup directory.');return false
}
const compareAndSet="local old=redis.call('GET',KEYS[1]); local ver=0; if old then ver=cjson.decode(old).version end; if ver~=tonumber(ARGV[1]) then return 0 end; redis.call('SET',KEYS[1],ARGV[2]); return 1";
module.exports={seed,valid,read,redis,authenticate,storeKey,compareAndSet};

