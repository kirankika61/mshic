const fs=require('node:fs'),path=require('node:path');
const {read,valid,redis,authenticate,storeKey,compareAndSet}=require('../server/data');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Frame-Options','DENY');res.setHeader('X-Content-Type-Options','nosniff');
 try{
 if(!await authenticate(req,res))return;
 if(req.method==='GET'&&req.query?.records==='1')return res.json(await read());
 if(req.method==='GET'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.send(fs.readFileSync(path.join(process.cwd(),'server/admin.html'),'utf8'))}
 if(req.method!=='POST')return res.status(405).end();
 if(req.headers.origin!=='https://'+req.headers.host||req.headers['x-genesis-edit']!=='1'||!(req.headers['content-type']||'').startsWith('application/json'))return res.status(403).end();
 const body=req.body;if(!body||!Number.isSafeInteger(body.version)||body.version<0||!valid(body.records))return res.status(400).json({error:'Invalid directory data.'});
 const version=body.version+1,serialized=JSON.stringify({version,documentLogosApplied:true,profileTagResetApplied:true,records:body.records});
 if(Buffer.byteLength(serialized)>3500000)return res.status(413).json({error:'Directory exceeds 3.5 MB. Reduce the size of uploaded logos.'});
 const saved=await redis(['EVAL',compareAndSet,1,storeKey,body.version,serialized]);
 if(!saved)return res.status(409).json({error:'Another save changed this directory. Download your backup, then reload before retrying.'});
 return res.json({version})
 }catch{return res.status(503).send('The directory service is temporarily unavailable.')}
};
