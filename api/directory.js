const {read}=require('../server/data');
const investorProfile=require('../public/assets/profile-data');
module.exports=async(req,res)=>{res.setHeader('Cache-Control','no-store');if(req.method!=='GET')return res.status(405).end();try{const directory=await read();return res.json({...directory,records:directory.records.map(investorProfile)})}catch{return res.status(503).json({error:'Unable to load startup records. Please refresh to retry.'})}};
