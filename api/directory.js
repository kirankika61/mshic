const {read}=require('../server/data');
module.exports=async(req,res)=>{res.setHeader('Cache-Control','no-store');if(req.method!=='GET')return res.status(405).end();try{return res.json(await read())}catch{return res.status(503).json({error:'Unable to load startup records. Please refresh to retry.'})}};
