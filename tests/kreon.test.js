import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {localDB} from '../server/localdb.js'
import {api} from '../server/api.js'
import {web} from '../server/web.js'
import '../public/js/catalogo.js'
const base='https://kreon.test'
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'estudio-'))
 const env={...localDB(dir),ADMIN_EMAIL:'equipo@example.test'}
 t.after(()=>{env.close();rmSync(dir,{recursive:true,force:true})})
 return async function call(path,data=null,admin=false,extra={}){
   const headers={...admin&&{'oai-authenticated-user-id':'prueba','oai-authenticated-user-email':env.ADMIN_EMAIL},
     ...data&&{'content-type':'application/json','origin':base,'x-kreon':'web'},...extra}
   return api(new Request(base+path,{headers,method:data?'POST':'GET',body:data?JSON.stringify(data):undefined}),env)
 }
}
const order={nombre:'Cliente de prueba',contacto:'prueba@example.test',comentario:'Polo para un evento',acepto:true,items:[{tipo:'polo',opcion:'Talla XXL',nombre:'Polo personalizado',cantidad:2,imagenes:[]}]}
const example=()=>({...structuredClone(globalThis.KREON),galeria:[],rev:0})
test('Catálogo sin cuentas de otros negocios',async t=>{
 const call=setup(t)
 assert.deepEqual(await (await call('/api/catalogo')).json(),{admin:false,rev:0,datos:null})
 assert.ok(Object.values(globalThis.KREON.contacto).every(k=>!k))
})
test('Autorización de administración y origen',async t=>{
 const call=setup(t)
 assert.equal((await call('/api/admin/resumen')).status,403)
 assert.equal((await call('/api/admin/catalogo',example())).status,403)
 assert.equal((await call('/api/admin/resumen',null,false,{'oai-authenticated-user-email':'equipo@example.test'})).status,403)
 assert.equal((await call('/api/admin/resumen',null,true,{'oai-authenticated-user-email':'otro@example.test'})).status,403)
 assert.equal((await call('/api/admin/resumen',null,true)).status,200)
 assert.equal((await call('/api/admin/catalogo',example(),true,{origin:'https://example.com'})).status,403)
})
test('Productos, fotos, precio, revisiones y medios de contacto',async t=>{
 const call=setup(t),data=example()
 data.contacto.instagram='https://instagram.com.evil.test'
 assert.equal((await call('/api/admin/catalogo',data,true)).status,400)
 data.contacto.instagram='https://instagram.com/ejemplo'
 data.productos[1].precio=87.50
 data.productos[1].nombre='Edición de prueba'
 data.galeria.push({titulo:'Ejemplo',imagen:'img/jade.webp'})
 assert.equal((await call('/api/admin/catalogo',data,true)).status,200)
 assert.equal((await call('/api/admin/catalogo',data,true)).status,409)
 const read=await (await call('/api/catalogo')).json()
 assert.equal(read.datos.productos[1].precio,87.5)
 assert.equal(read.datos.galeria[0].titulo,'Ejemplo')
 data.rev=read.rev;data.productos.splice(0,1)
 assert.equal((await call('/api/admin/catalogo',data,true)).status,200)
 assert.equal((await (await call('/api/catalogo')).json()).datos.productos.length,5)
})
test('Se rechazan solicitudes incompletas o sin consentimiento',async t=>{
 const call=setup(t)
 for(const patch of [{acepto:false},{contacto:'abcdefgh'},{items:[],comentario:''},{items:[{...order.items[0],cantidad:0}]},{items:[{...order.items[0],imagenes:['texto']}]}]){
   assert.equal((await call('/api/cotizar',{...order,...patch})).status,400)
 }
 assert.equal((await (await call('/api/admin/resumen',null,true)).json()).total,0)
})
test('Recepción, privacidad de los dos adjuntos y eliminación',async t=>{
 const call=setup(t)
 const sample='data:image/jpeg;base64,'+Buffer.from([255,216,255,...Array(40).fill(0),255,217]).toString('base64')
 const data=structuredClone(order)
 data.items[0].imagenes=[sample,sample]
 const create=await call('/api/cotizar',data)
 assert.equal(create.status,201)
 assert.match((await create.json()).codigo,/^KR-[0-9A-F]{8}$/)
 const {pedidos}=await (await call('/api/admin/resumen',null,true)).json()
 const q=pedidos[0],images=q.items[0].imagenes
 assert.equal(q.items[0].opcion,'Talla XXL')
 assert.equal(images.length,2)
 assert.equal((await call(images[0])).status,403)
 assert.equal((await call(images[0],null,true)).status,200)
 const change=estado=>call('/api/admin/estado',{id:q.id,estado},true)
 assert.equal((await change('En contacto')).status,200)
 assert.equal((await (await call('/api/admin/resumen',null,true)).json()).pedidos[0].status,'En contacto')
 assert.equal((await change('Eliminar')).status,200)
 for(const img of images)assert.equal((await call(img,null,true)).status,404)
})
test('Eventos de analítica agregados',async t=>{
 const call=setup(t)
 await call('/api/evento',{evento:'visita'});await call('/api/evento',{evento:'visita'})
 assert.equal((await call('/api/evento',{evento:'datos personales'})).status,400)
 const {eventos}=await (await call('/api/admin/resumen',null,true)).json()
 assert.deepEqual(eventos,[{event:'visita',total:2}])
})
test('Recursos locales, metadatos SEO y separación de las rutas privadas',async()=>{
 const load=file=>existsSync('public/'+file)?readFileSync('public/'+file):null
 const get=path=>web(new Request(base+path),{},load,api)
 const source=await (await get('/')).text()
 assert.ok(source.includes('rel="canonical"'))
 for(const [_,file] of source.matchAll(/(?:src|href|srcset)="((?:img|fonts|css|js)\/[^"]+)"/g)){
    assert.equal((await get('/'+file)).status,200,file)
 }
 for(const p of globalThis.KREON.productos)assert.ok(load(p.imagen))
 assert.equal((await get('/server/api.js')).status,404)
 assert.equal((await get('/.datos/kreon.sqlite')).status,404)
 assert.equal((await get('/sitemap.xml')).status,200)
})
