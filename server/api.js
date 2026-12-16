// API compartida por el servidor de desarrollo y la versión alojada.
// Solo se confía en la identidad que inyecta el alojamiento privado.
const response=(data,status=200)=> Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}})
function assertApi(ok,error='Revisa los datos ingresados.',status=400){
  if(!ok) throw Object.assign(new Error(error),{status})
}
function field(input,limit,min=0){
  assertApi(typeof input==='string' && input.trim().length>=min && input.length<=limit)
  return input.trim()
}
function isAdmin(req,env){
  if(env.localOnly===true) return true
  const mail = req.headers.get('oai-authenticated-user-email')
  return !!(env.ADMIN_EMAIL && mail && mail.trim().toLowerCase()===env.ADMIN_EMAIL.trim().toLowerCase() && req.headers.get('oai-authenticated-user-id'))
}
function configInput(body){
  const contacto={}
  for(const k of ['whatsapp','correo','tiktok','instagram','facebook']){
    const val=field(body.contacto?.[k]??'',250)
    if(val){
      if(k==='whatsapp') assertApi(/^\d{8,15}$/.test(val),'Escribe el WhatsApp con código de país.')
      else if(k==='correo') assertApi(/^[^@\s?&#]+@[^@\s?&#]+\.[^@\s?&#]+$/.test(val),'Revisa el correo del estudio.')
      else{
        const url=URL.canParse(val)?new URL(val):null
        assertApi(url?.protocol==='https:' && !url.username && !url.password && (url.hostname===k+'.com'||url.hostname.endsWith('.'+k+'.com')),'Revisa el enlace de '+k+'. Usa la URL completa con https.')
      }
    }
    contacto[k]=val
  }
  const validImage=src=>{
    assertApi(typeof src==='string' && /^(?:img\/[a-z0-9-]+\.webp|\/api\/foto\/[a-f0-9-]{36})$/.test(src),'Selecciona una imagen válida.')
    return src
  }
  assertApi(Array.isArray(body.productos)&&body.productos.length<=150)
  const ids=new Set()
  const productos=body.productos.map(p=>{
    assertApi(p && ['polo','figura'].includes(p.tipo) && /^[a-z0-9-]{2,48}$/.test(p.id) && !ids.has(p.id))
    ids.add(p.id)
    assertApi(Number.isFinite(p.precio) && p.precio>=0 && p.precio<1000000)
    return {id:p.id,tipo:p.tipo,nombre:field(p.nombre,75,2),detalle:field(p.detalle,600,2),precio:Math.round(p.precio*100)/100,imagen:validImage(p.imagen)}
  })
  assertApi(Array.isArray(body.galeria) && body.galeria.length<=40)
  const galeria=body.galeria.map(p=>({titulo:field(p.titulo,120,2),imagen:validImage(p.imagen)}))
  return {contacto,productos,galeria}
}
async function readBody(request,limit){
  assertApi((request.headers.get('content-type')||'').startsWith('application/json'),'Se necesita JSON.',415)
  assertApi(Number(request.headers.get('content-length')||0)<=limit,'Solicitud demasiado grande.',413)
  const reader=request.body?.getReader()
  assertApi(reader)
  const dec=new TextDecoder()
  let data='',size=0
  while(true){
    const {done,value}=await reader.read()
    if(done)break
    size+=value.byteLength
    if(size>limit){await reader.cancel();assertApi(false,'Divide tu solicitud en dos o más cotizaciones.',413)}
    data+=dec.decode(value,{stream:true})
  }
  try{const obj=JSON.parse(data+dec.decode());if(obj && typeof obj==='object')return obj}catch{}
  assertApi(false)
}
function jpeg(data){
  assertApi(typeof data==='string' && data.length<1450000 && /^data:image\/jpeg;base64,\/9j\//.test(data),'La imagen debe ser JPG y pesar menos de 1 MB.')
  let bin
  try{bin=atob(data.slice(23))}catch{assertApi(false,'La imagen no se pudo leer.')}
  assertApi(bin.length>=32 && bin.endsWith('\xff\xd9'),'Archivo incompleto.')
  return Uint8Array.from(bin,c=>c.charCodeAt(0))
}
async function handle(request,env){
  const {pathname:path,searchParams,origin}=new URL(request.url)
  const db=env.DB, bucket=env.BUCKET, admin=isAdmin(request,env)
  const get=request.method==='GET'
  const query=(sql,...values)=>{const st=db.prepare(sql);return values.length?st.bind(...values):st}
  if(!get){
    const from=request.headers.get('origin')
    assertApi(request.headers.get('x-kreon')==='web' && (!from || from===origin || env.previewOrigin===from) && request.headers.get('sec-fetch-site')!=='cross-site','Origen no permitido.',403)
    assertApi(request.method==='POST','Método no permitido.',405)
  }
  if(path==='/api/catalogo'&&get){
    const saved=await query('SELECT config,rev FROM studio WHERE id=1').first()
    return response({admin,rev:saved?.rev||0,datos:saved?JSON.parse(saved.config):null})
  }
  if(get && /^\/api\/(foto|adjunto)\/[a-f0-9-]{36}$/.test(path)){
    const internal=path.startsWith('/api/adjunto/')
    if(internal)assertApi(admin,'Acceso restringido.',403)
    const file=await bucket.get(path.slice(5))
    assertApi(file,'Imagen no encontrada.',404)
    return new Response(file.body,{headers:{'content-type':'image/jpeg','cache-control':internal?'private, no-store':'public, max-age=86400','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'"}})
  }
  const now=new Date(),day=new Date(+now-18000000).toISOString().slice(0,10)
  const count=key=>query('INSERT INTO events(day,event,total) VALUES(?,?,1) ON CONFLICT(day,event) DO UPDATE SET total=total+1',day,key).run()
  if(!get && path==='/api/evento'){
    const {evento}=await readBody(request,256)
    assertApi(['visita','polo','figura','buscar','personalizar','whatsapp','lista'].includes(evento))
    await count(evento)
    return response({ok:true})
  }
  if(!get && path==='/api/cotizar'){
    const b=await readBody(request,8000000)
    assertApi(b.acepto===true && !b.web && Array.isArray(b.items)&&b.items.length<=25)
    const nombre=field(b.nombre,90,2),contacto=field(b.contacto,140,7),nota=field(b.comentario,1400)
    assertApi(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contacto)||/^\+?\d{7,15}$/.test(contacto.replace(/[\s()-]/g,'')),'Revisa tu número de WhatsApp o tu correo electrónico.')
    assertApi(nota.length>=5 || b.items.length>0,'Cuéntanos qué te gustaría cotizar.')
    const uploads=[]
    const items=b.items.map(item=>{
      assertApi(item && ['polo','figura','otro'].includes(item.tipo) && Number.isInteger(item.cantidad) && item.cantidad>0 && item.cantidad<=999)
      assertApi(Array.isArray(item.imagenes)&&item.imagenes.length<=3)
      const imagenes=item.imagenes.map(img=>{
        const key='adjunto/'+crypto.randomUUID()
        uploads.push([key,jpeg(img)])
        return '/api/'+key
      })
      return {nombre:field(item.nombre,100,2),tipo:item.tipo,opcion:field(item.opcion,600),cantidad:item.cantidad,imagenes}
    })
    assertApi(uploads.length<=18,'Envía menos de 19 imágenes por solicitud.')
    const id=crypto.randomUUID()
    try {
      for(const [key,bytes] of uploads) await bucket.put(key,bytes,{httpMetadata:{contentType:'image/jpeg'}})
      await query('INSERT INTO quotes(id,created,name,contact,notes,items) VALUES (?,?,?,?,?,?)',id,now.toISOString(),nombre,contacto,nota,JSON.stringify(items)).run()
    }catch(err){
      await Promise.allSettled(uploads.map(([key])=>bucket.delete(key)))
      throw err
    }
    return response({codigo:'KR-'+id.slice(0,8).toUpperCase()},201)
  }
  assertApi(admin,'Acceso restringido.',403)
  if(!get && path==='/api/admin/catalogo'){
    const body=await readBody(request,350000)
    const data=configInput(body),rev=body.rev
    assertApi(Number.isInteger(rev)&&rev>=0)
    const result=await (rev===0
      ? query('INSERT OR IGNORE INTO studio(id,config,rev) VALUES (1,?,1)',JSON.stringify(data))
      : query('UPDATE studio SET config=?,rev=rev+1 WHERE id=1 AND rev=?',JSON.stringify(data),rev)).run()
    assertApi(result.meta.changes===1,'El catálogo se modificó en otra pestaña. Actualiza la página antes de guardar.',409)
    return response({datos:data,rev:rev+1})
  }
  if(!get && path==='/api/admin/foto'){
    const {imagen}=await readBody(request,1500000)
    const key='foto/'+crypto.randomUUID()
    await bucket.put(key,jpeg(imagen),{httpMetadata:{contentType:'image/jpeg'}})
    return response({imagen:'/api/'+key})
  }
  if(get && path==='/api/admin/resumen'){
    const pagina=Math.max(0, Math.min(100000,parseInt(searchParams.get('pagina'))||0))
    const {results}=await query('SELECT * FROM quotes ORDER BY created DESC LIMIT 25 OFFSET ?',pagina*25).all()
    const {total}=await query('SELECT count(*) AS total FROM quotes').first()
    const {results:eventos}=await query("SELECT event, sum(total) AS total FROM events WHERE day>=date(?,'-29 days') GROUP BY event",day).all()
    const pedidos=results.map(q=>({...q,items:JSON.parse(q.items)}))
    return response({pedidos,total,eventos})
  }
  if(!get && path==='/api/admin/estado'){
    const {id,estado}=await readBody(request,512)
    assertApi(typeof id==='string'&&['Nueva','En contacto','Cerrada','Eliminar'].includes(estado))
    if(estado==='Eliminar'){
      const q=await query('SELECT items FROM quotes WHERE id=?',id).first()
      assertApi(q,'Solicitud no encontrada.',404)
      for(const item of JSON.parse(q.items))for(const img of item.imagenes)await bucket.delete(img.slice(5))
      await query('DELETE FROM quotes WHERE id=?',id).run()
    }else await query('UPDATE quotes SET status=? WHERE id=?',estado,id).run()
    return response({ok:true})
  }
  return response({error:'Recurso no encontrado.'},404)
}
export async function api(request, env){
  try{return await handle(request,env)}
  catch(e){
    if(!e.status)console.error('KREON API',new URL(request.url).pathname,e.name)
    return response({error:e.status?e.message:'No se pudo guardar o consultar la información. Vuelve a intentarlo.'},e.status||500)
  }
}
