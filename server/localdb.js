import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, existsSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import {fileURLToPath} from 'node:url'

export function localDB(dir){
  mkdirSync(join(dir,'foto'),{recursive:true})
  mkdirSync(join(dir,'adjunto'),{recursive:true})
  const sql = new DatabaseSync(join(dir,'kreon.sqlite'))
  const migrations=fileURLToPath(new URL('../drizzle/',import.meta.url))
  sql.exec('CREATE TABLE IF NOT EXISTS applied (file TEXT PRIMARY KEY)')
  for(const name of readdirSync(migrations).filter(n=>n.endsWith('.sql')).sort()){
    if(!sql.prepare('SELECT file FROM applied WHERE file=?').get(name)){
      sql.exec('BEGIN')
      sql.exec(readFileSync(join(migrations,name),'utf8'))
      sql.prepare('INSERT INTO applied VALUES (?)').run(name)
      sql.exec('COMMIT')
    }
  }
  const DB={prepare(text){
    const q=sql.prepare(text)
    const statement=(...args)=>({bind:statement,first:()=>q.get(...args),all:()=>({results:q.all(...args)}),run:()=>({meta:q.run(...args)})})
    return statement()
  }}
  const BUCKET={
    async get(k){return existsSync(join(dir,k))?{body:readFileSync(join(dir,k))}:null},
    async put(k,d){writeFileSync(join(dir,k),d)},
    async delete(k){rmSync(join(dir,k),{force:true})}
  }
  return {DB,BUCKET,close:()=>sql.close()}
}
