// Desarrollo local. El panel de esta copia es para el propietario de la computadora.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { localDB } from './localdb.js'
import { api } from './api.js'
import { web } from './web.js'

const cli=process.argv.slice(2)
const value=flag=>cli.includes(flag)?cli[cli.indexOf(flag)+1]:null
const port=Number(value('--port')||process.env.PORT||4173)
const host='127.0.0.1'
const env={...localDB('.datos'),localOnly:true}
async function asset(file){
  try{return await readFile(new URL('../public/'+file,import.meta.url))}catch{return null}
}
createServer(async(req,res)=>{
  try{
    const name=req.headers.host||''
    if(!['localhost:'+port,'127.0.0.1:'+port].includes(name)){
      res.writeHead(403).end()
      return
    }
    const url=new URL(req.url,'http://'+name)
    const init={method:req.method,headers:req.headers}
    if(!['GET','HEAD'].includes(req.method))Object.assign(init,{body:req,duplex:'half'})
    const request=new Request(url,init)
    const result=await web(request,env,asset,api)
    res.writeHead(result.status,Object.fromEntries(result.headers))
    res.end(Buffer.from(await result.arrayBuffer()))
  }catch{res.writeHead(500).end('Error del servidor local')}
}).listen(port,host,()=>console.log('KREON · http://localhost:'+port))
