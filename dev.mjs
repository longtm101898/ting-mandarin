import http from 'node:http'
import fs from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import './build.mjs'
const { default: worker } = await import('./dist/server/index.js')
const db = new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_learning.sql', 'utf8'))
const DB = {
  prepare(sql) {
    const statement = db.prepare(sql)
    return {
      bind(...values) {
        return { run: () => statement.run(...values), all: () => ({ results: statement.all(...values) }) }
      },
    }
  },
  batch(statements) {
    db.exec('BEGIN')
    try {
      const results = statements.map((statement) => ({ meta: statement.run() }))
      db.exec('COMMIT')
      return results
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  },
}
const port=Number(process.argv[process.argv.indexOf('--port')+1])||process.env.PORT||5173;
http.createServer(async(req,res)=>{
 try{
 let b='';for await(const c of req)b+=c;
 const r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:{...req.headers,'oai-authenticated-user-id':'local'},body:b||undefined}),{DB});
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch(e){res.writeHead(500);res.end(String(e))}
}).listen(+port,'127.0.0.1')
