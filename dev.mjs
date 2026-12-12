import http from 'node:http';
import './build.mjs'
const { default: worker } = await import('./dist/server/index.js')
const db=new Map()
const DB={prepare(sql){return {bind(...args){return{args,all:()=>({results:[...db].map(([item,val])=>({item,val}))})}}}},batch(q){q.forEach(({args:[,k,v]})=>db.set(k,v))}}
const port=Number(process.argv[process.argv.indexOf('--port')+1])||process.env.PORT||5173;
http.createServer(async(req,res)=>{
 try{
 let b='';for await(const c of req)b+=c;
 const r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:{...req.headers,'oai-authenticated-user-id':'local'},body:b||undefined}),{DB});
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch(e){res.writeHead(500);res.end(String(e))}
}).listen(+port,'127.0.0.1')
