'use strict'
const $=(q,el=document)=>el.querySelector(q)
const $$=(q,el=document)=>Array.from(el.querySelectorAll(q))
const esc=s=>String(s??'').replace(/[<>&'"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&#39;','"':'&quot;'}[c]))
const norm=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim()
const soles=n=>'S/ '+Number(n).toFixed(2)
const opciones={polo:['S','M','L','XL','XXL'],figura:['8 cm','12 cm','16 cm','20 cm']}
const tipoNombre=t=>t==='polo'?'Polo sublimado':'Impresión 3D'
const sizes=(tipo,sel)=>opciones[tipo].map(k=>`<button type="button" data-size="${k}" aria-pressed="${k===sel}">${k}</button>`).join('')
const modal=$('#modal')
const initialGallery=[
  {imagen:'img/estampado.webp',titulo:'Del boceto al estampado'},
  {imagen:'img/urbano.webp',titulo:'Urban Blue · Figura de colección'},
  {imagen:'img/prensa.webp',titulo:'Sublimación sobre tela blanca'},
  {imagen:'img/impresora.webp',titulo:'Dragón azul · Impresión en PLA'}
]
let catalog={...KREON,galeria:initialGallery}, revision=0,admin=false,conectado=false
let filtro='todos',expanded=false,slide=0,lastView='',toastTimer
let favoritos=readStorage('favoritos',[]),bag=readStorage('lista',[],true),draft={},viewFrom=''
const find=id=>catalog.productos.find(p=>p.id===id)
function readStorage(k,def,session=false){
 try{const value=(session?sessionStorage:localStorage).getItem('kreon.'+k);return value?JSON.parse(value):def}catch{return def}
}
function saveStorage(k,data,session=false){
 try{(session?sessionStorage:localStorage).setItem('kreon.'+k,JSON.stringify(data))}
 catch{if(session)try{sessionStorage.removeItem('kreon.'+k)}catch{}}
}
function toast(msg){
 const el=$('#toast')
 el.textContent=msg
 if(modal.open)modal.append(el)
 else document.body.append(el)
 el.classList.add('visible')
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),3500)
}
function closeNav(){
 $('#nav').classList.remove('open')
 $('#menu').setAttribute('aria-expanded','false')
 $('#menu').innerHTML=ico('menu')
 $('#menu').setAttribute('aria-label','Abrir menú')
 $('#catMenu').hidden=true
 $('#catToggle').setAttribute('aria-expanded','false')
}
function closeView(){if(modal.open)modal.close();lastView=''}
function show(id,title,content,kind='',back=''){
 closeNav()
 const toastEl=$('#toast')
 if(toastEl){toastEl.classList.remove('visible');document.body.append(toastEl)}
 lastView=id
 modal.className=kind
 modal.innerHTML=`<div class="modalBox"><div class="modalHead">${back?`<button class="icon" data-open="${back}" aria-label="Volver">${ico('left')}</button>`:''}<h2 id="modalTitle">${esc(title)}</h2><button aria-label="Cerrar" class="icon closeBtn" data-dismiss>${ico('close')}</button></div><div class="modalBody">${content}</div></div>`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 $('.modalBody',modal).scrollTop=0
 $('.closeBtn',modal).focus({preventScroll:true})
}
function confirmAction(text,button='Eliminar'){
 const dialog=$('#confirm')
 dialog.innerHTML=`<form method="dialog"><h3 id="confirmTitle">${esc(text)}</h3><div class="buttons"><button class="btn outline" value="no" autofocus>Cancelar</button><button class="btn solid" value="si">${esc(button)}</button></div></form>`
 dialog.returnValue=''
 dialog.showModal()
 return new Promise(resolve=>dialog.onclose=()=>resolve(dialog.returnValue==='si'))
}
async function api(path,params){
 if(location.protocol==='file:')throw Error('Abre la web con npm start para conectar la bandeja de cotizaciones.')
 const resp=await fetch('/api/'+path,params===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json','X-Kreon':'web'},body:JSON.stringify(params)})
 const data=await resp.json().catch(()=>null)
 if(!resp.ok||!data)throw Error(data?.error||'No hay conexión con el estudio. Intenta nuevamente.')
 return data
}
function logEvent(evento){
 if(navigator.doNotTrack!=='1'&&navigator.globalPrivacyControl!==true)api('evento',{evento}).catch(()=>{})
}
function errorText(err){
 return err instanceof TypeError?'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.':err.message
}
async function readPhoto(file){
 if(!file||!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>10485760)throw Error('Selecciona una imagen JPG, PNG o WebP de hasta 10 MB.')
 const src=URL.createObjectURL(file)
 try{
   const img=new Image()
   img.src=src
   await img.decode()
   if(img.naturalWidth*img.naturalHeight>42000000)throw Error('Resolución demasiado grande. Usa una foto menor de 42 megapíxeles.')
   const canvas=document.createElement('canvas'),f=Math.min(1,1800/Math.max(img.width,img.height))
   canvas.width=Math.max(1,Math.round(img.width*f))
   canvas.height=Math.max(1,Math.round(img.height*f))
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
   return canvas
 }catch(e){throw Error(e.name==='EncodingError'?'Archivo de imagen dañado o incompatible.':e.message)}
 finally{URL.revokeObjectURL(src)}
}
function compactImage(src,limit=760){
 const c=document.createElement('canvas'),ctx=c.getContext('2d'),f=Math.min(1,limit/Math.max(src.width,src.height))
 c.width=Math.max(1,Math.round(src.width*f));c.height=Math.max(1,Math.round(src.height*f))
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
 ctx.drawImage(src,0,0,c.width,c.height)
 return c.toDataURL('image/jpeg',.88)
}
function updateNumbers(){
 for(const [id,n] of [['favNumber',favoritos.filter(find).length],['bagNumber',bag.reduce((s,v)=>s+v.cantidad,0)]]){
   const el=$('#'+id);el.hidden=!n;el.textContent=n>99?'99+':n
 }
}
function likeButton(p){
 const fav=favoritos.includes(p.id)
 return `<button class="icon like" aria-pressed="${fav}" data-like="${p.id}" aria-label="${fav?'Quitar de favoritos':'Guardar en favoritos'} ${esc(p.nombre)}">${ico('heart')}</button>`
}
function cards(list){
 return list.map(p=>`<article class="product">
  <button class="productLink" data-product="${p.id}">
    <span class="shot"><img loading="lazy" width="619" height="619" src="${esc(p.imagen)}" alt="${esc(p.nombre)}"></span>
    <strong>${esc(p.nombre)}</strong><span class="price">${p.precio?'Desde '+soles(p.precio):'Consultar precio'}</span>
  </button>${likeButton(p)}
 </article>`).join('')
}
function renderProducts(){
 const list=catalog.productos.filter(p=>filtro==='todos'||filtro===p.tipo)
 const amount=matchMedia('(min-width:761px) and (max-width:1023px)').matches?3:4
 $('#products').innerHTML=cards(expanded?list:list.slice(0,amount))||`<div class="empty"><p>Cuéntanos qué pieza te gustaría crear.</p><button class="under" data-open="quote">Solicitar diseño</button></div>`
 $$('.filters button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===filtro))
 $('#showMore').hidden=list.length<=amount
 $('#showMore').innerHTML=expanded?'Mostrar menos':'Ver más productos '+ico('down')
}
function renderSite(){
 renderProducts(); updateNumbers()
 const c=catalog.contacto
 $('#panelLink').hidden=!admin
 $('#channels').innerHTML=Object.keys(c).filter(k=>c[k]).map(k=>`<a class="icon" href="${esc(k==='correo'?'mailto:'+c[k]:k==='whatsapp'?'https://wa.me/'+c[k]:c[k])}" title="${esc(k==='correo'?c[k]:k)}" aria-label="${esc(k)}" rel="noopener noreferrer" target="_blank">${ico(k)}</a>`).join('')
 $('#channels').hidden=!$('#channels').innerHTML
 $('#gallery').innerHTML=catalog.galeria.map((item,i)=>`<button data-photo="${i}" aria-label="Ampliar ${esc(item.titulo)}"><img loading="lazy" src="${esc(item.imagen)}" alt="${esc(item.titulo)}" width="619" height="619">${ico('expand')}</button>`).join('')
 $('#galeria').hidden=!catalog.galeria.length
 $('#galleryNote').textContent=catalog.galeria.some(a=>a.imagen.startsWith('img/'))?'Referencias visuales de piezas y procesos.':'Una selección de nuestros trabajos.'
 $$('#nav a[href="#galeria"]').forEach(a=>a.hidden=!catalog.galeria.length)
 setSpots()
}
const slides=[
 {img:'portada',p:'dragon',f:'urbano',color:'#204ee8',alt:'Polo Dragón Azul y figura con polera azul'},
 {img:'kyoto',p:'kioto',f:'astro',color:'#e54a12',alt:'Polo Atardecer en Kioto y figura de astronauta'},
 {img:'orbit',p:'orbita',f:'jade',color:'#8036cb',alt:'Polo Órbita y dragón de jade'}
]
function setSpots(){
 $$('.spot').forEach((s,i)=>{
   const p=find(slides[slide][i?'f':'p'])
   s.hidden=!p
   if(p){s.dataset.product=p.id;s.dataset.caption=p.nombre;s.setAttribute('aria-label','Ver '+p.nombre)}
 })
}
function setSlide(n){
 slide=(n+slides.length)%slides.length
 const cur=slides[slide],art=$('#heroArt')
 $('#inicio').style.setProperty('--accent',cur.color)
 $('source',art).srcset='img/'+cur.img+'-m.webp'
 $('#heroPic').src='img/'+cur.img+'.webp'
 $('#heroPic').alt=cur.alt
 $$('[data-go]').forEach((b,i)=>b.setAttribute('aria-pressed',i===slide))
 setSpots()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)art.animate([{opacity:.25,translate:'14px 0'},{opacity:1,translate:'0'}],{duration:380,easing:'ease-out'})
}
let swipeX=0
$('#heroArt').addEventListener('touchstart',e=>swipeX=e.touches[0].clientX,{passive:true})
$('#heroArt').addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-swipeX
 if(Math.abs(dx)>60)setSlide(slide+(dx<0?1:-1))
},{passive:true})
$('#showMore').onclick=()=>{expanded=!expanded;renderProducts();if(!expanded)$('#catalogo').scrollIntoView()}
function toggleLike(id){
 const p=find(id);if(!p)return
 favoritos=favoritos.includes(id)?favoritos.filter(f=>f!==id):[...favoritos,id]
 saveStorage('favoritos',favoritos); updateNumbers()
 $$('[data-like="'+id+'"]').forEach(b=>b.outerHTML=likeButton(p))
 if(lastView==='favorites')showFavorites()
}
function showFavorites(){
 const list=favoritos.map(find).filter(Boolean)
 show('favorites','Mis favoritos',list.length?`<div class="grid miniGrid">${cards(list)}</div>`:`<div class="empty">${ico('heart')}<h3>Aún no tienes favoritos</h3><p>Guarda los productos que te gusten con el corazón de cada foto.</p><a class="btn solid" href="#catalogo" data-filter="todos">Explorar catálogo</a></div>`,'drawer')
}
let searchText=''
function showSearch(reset=true){
 if(reset){searchText='';logEvent('buscar')}
 show('search','Buscar en el catálogo',`<label class="searchWrap">${ico('search')}<input type="search" aria-label="Buscar en el catálogo" placeholder="Polo, dragón, astronauta…" id="searchInput" value="${esc(searchText)}"></label><div id="results" aria-live="polite"></div>`,'drawer')
 const input=$('#searchInput')
 input.oninput=()=>{
   searchText=input.value
   const results=catalog.productos.filter(p=>norm(searchText).split(/\s+/).every(q=>norm([p.nombre,p.detalle,tipoNombre(p.tipo),p.tipo,p.tipo==='polo'?'polos sublimados':'figuras 3d'].join(' ')).includes(q)))
   $('#results').innerHTML=results.length?`<div class="grid miniGrid">${cards(results)}</div>`:`<div class="empty"><h3>Sin resultados</h3><p>Prueba con otro nombre o pídenos un diseño personalizado.</p><button class="btn solid" data-open="studio">Personalizar</button></div>`
 }
 input.oninput();input.focus()
}
function showProduct(id){
 const p=find(id)
 if(!p)return
 logEvent(p.tipo)
 const polo=p.tipo==='polo'
 viewFrom=['favorites','search'].includes(lastView)?lastView:''
 show('detail',p.nombre,`<div class="detailGrid">
  <div class="shot"><img src="${esc(p.imagen)}" alt="${esc(p.nombre)}">${likeButton(p)}</div>
  <div class="details"><div class="kicker">${tipoNombre(p.tipo)}</div><h3>${p.precio?'Desde '+soles(p.precio):'Precio a consultar'}</h3>
  <p>${esc(p.detalle)}</p>
  <div><strong>${polo?'Talla':'Altura'}</strong><div id="size" class="choices">${sizes(p.tipo,opciones[p.tipo][1])}</div></div>
  <div class="stepLine">Cantidad ${stepper(1,'product')}</div>
  <button class="btn solid wide" id="addItem">${ico('bag')}Agregar a mi lista</button>
  <button class="under" data-studio="${p.tipo}">${polo?'Diseñar un polo propio':'Crear mi propio personaje'}</button>
  <p class="muted">Imagen ilustrativa. Confirmamos el precio final según las opciones y la cantidad.</p></div></div>`,'detailModal',viewFrom)
 $('#addItem').onclick=()=>{
   const attr=$('#size [aria-pressed=true]').dataset.size
   const opcion=(polo?'Talla ':'Altura ')+attr
   const cantidad=Number($('[data-count="product"]').value)
   addBag({id,nombre:p.nombre,tipo:p.tipo,opcion,cantidad,imagenes:[]})
 }
}
function stepper(n,id){
 return `<div class="stepper"><button type="button" data-step="-1" aria-label="Disminuir cantidad">${ico('minus')}</button><input type="number" min="1" max="999" step="1" aria-label="Cantidad" data-count="${id}" value="${n}"><button type="button" data-step="1" aria-label="Aumentar cantidad">${ico('plus')}</button></div>`
}
function addBag(item){
 const dup=item.id&&bag.find(row=>row.id===item.id&&item.opcion===row.opcion)
 if(dup)dup.cantidad=Math.min(999,dup.cantidad+item.cantidad)
 else{
   if(bag.length>=25)return toast('La lista admite hasta 25 piezas distintas.')
   bag.push(item)
 }
 logEvent('lista');syncBag();showBag()
}
function syncBag(){
 saveStorage('lista',bag,true);updateNumbers()
}
function totalText(){
 const price=bag.reduce((s,row)=>s+(find(row.id)?.precio||0)*row.cantidad,0)
 const extra=bag.some(row=>!find(row.id)?.precio)
 return price?`${soles(price)}${extra?' + diseños por cotizar':''}`:'Por cotizar'
}
function bagRows(edit=true){
 return bag.map((it,i)=>{
   const p=find(it.id)
   const img=it.imagenes[0]||p?.imagen||'img/kreon.webp'
   return `<div class="bagRow"><img src="${esc(img)}" alt=""><div><strong>${esc(it.nombre)}</strong><p class="muted">${esc(it.opcion)}</p>
     ${edit?stepper(it.cantidad,i):`<span>${it.cantidad} ud.</span>`}</div><div class="rowEnd">
     ${edit?`<button class="icon" data-remove="${i}" aria-label="Quitar ${esc(it.nombre)}">${ico('trash')}</button>`:''}
     <span data-subtotal="${i}">${p?.precio?soles(it.cantidad*p.precio):'A cotizar'}</span></div></div>`
 }).join('')
}
function showBag(){
 show('bag','Mi cotización',bag.length?`<div>${bagRows()}</div>
  <div class="subtotal"><span>Estimado</span><strong id="total">${totalText()}</strong></div>
  <p class="muted">Los importes son referenciales. Te confirmaremos el total y el envío antes de producir.</p>
  <div class="stack"><button class="btn solid" data-open="quote">Solicitar cotización</button>
   <a class="btn outline" href="#catalogo" data-filter="todos">Seguir explorando</a></div>`:
  `<div class="empty">${ico('bag')}<h3>Tu lista está vacía</h3><p>Elige productos del catálogo, arma tu propio diseño o descríbenos tu idea.</p><a class="btn solid" href="#catalogo" data-filter="todos">Ver catálogo</a><button class="under" data-open="quote">Cotizar una idea propia</button></div>`,'drawer')
}
function showQuote(){
 show('quote','Solicitar cotización',`
  ${bag.length?`<details class="summaryBag"><summary>Tu lista · ${bag.reduce((s,r)=>s+r.cantidad,0)} ud.</summary>${bagRows(false)}<button class="under" data-open="bag">Editar lista</button></details>`:''}
  <form id="quoteForm" class="stack fields">
    <label>Nombre<input required minlength="2" maxlength="90" name="nombre" autocomplete="name" value="${esc(draft.nombre)}" placeholder="Tu nombre"></label>
    <label>WhatsApp o correo<input required name="contacto" autocomplete="off" minlength="7" maxlength="140" value="${esc(draft.contacto)}" placeholder="Número o correo de contacto"></label>
    <label>${bag.length?'Comentarios (opcional)':'¿Qué quieres crear?'}<textarea ${bag.length?'':'required minlength="5"'} maxlength="1400" rows="4" name="comentario" placeholder="Cantidad, diseño, colores, distrito y fecha deseada…">${esc(draft.comentario)}</textarea></label>
    <input type="text" hidden tabindex="-1" name="web" autocomplete="off">
    <div class="attachment"><label class="btn outline">${ico('photo')}Adjuntar referencia<input type="file" class="visuallyHidden" id="extraFile" accept="image/jpeg,image/png,image/webp"></label><div id="extraPreview"></div></div>
    <label class="checkLine"><input type="checkbox" name="acepto" required><span>Acepto el uso de mis datos y las vistas adjuntas para recibir mi cotización. Tengo permiso para usar las imágenes.</span></label>
    <button type="button" class="under smallText" data-open="privacy">Política de privacidad</button>
    <p class="error" role="alert"></p>
    <button class="btn solid wide" type="submit">Enviar solicitud</button>
  </form>`,'drawer',bag.length?'bag':'')
 const form=$('#quoteForm'),submit=$('button[type=submit]',form)
 const error=$('.error',form)
 const update=()=>{for(const key of ['nombre','contacto','comentario'])draft[key]=form.elements[key].value}
 form.oninput=update
 function renderExtra(){
   $('#extraPreview').innerHTML=draft.img?`<img alt="Referencia adjunta" src="${draft.img}"><button type="button" class="icon" aria-label="Retirar imagen">${ico('close')}</button>`:''
   const remove=$('#extraPreview button')
   if(remove)remove.onclick=()=>{delete draft.img;$('#extraFile').value='';renderExtra()}
 }
 renderExtra()
 $('#extraFile').onchange=async e=>{
   if(!e.target.files.length)return
   submit.disabled=true;error.textContent=''
   try{draft.img=compactImage(await readPhoto(e.target.files[0]),1000);renderExtra()}catch(err){error.textContent=errorText(err)}
   finally{submit.disabled=false}
 }
 form.onsubmit=async e=>{
   e.preventDefault();update()
   const datos={...Object.fromEntries(new FormData(form)),acepto:form.elements.acepto.checked,
     items:bag.map(({nombre,tipo,cantidad,opcion,imagenes})=>({nombre,tipo,cantidad,opcion,imagenes}))}
   if(draft.img)datos.items.push({nombre:'Referencia adicional',opcion:'Imagen de la solicitud',tipo:'otro',cantidad:1,imagenes:[draft.img]})
   if(!bag.length&&datos.comentario.trim().length<5){error.textContent='Describe tu pedido con un poco más de detalle.';return}
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(datos.contacto.trim())&&!/^\+?\d{7,15}$/.test(datos.contacto.replace(/[\s()-]/g,''))){error.textContent='Revisa tu número de WhatsApp o tu correo.';return}
   submit.disabled=true;submit.textContent='Enviando…';error.textContent=''
   try{
     const r=await api('cotizar',datos)
     bag=[];draft={};syncBag()
     show('sent','Solicitud recibida',`<div class="empty success">${ico('check')}<h3>${esc(r.codigo)}</h3><p>Guarda este código. Recibimos tu solicitud y usaremos los datos que dejaste para confirmar precio y plazo.</p><button class="btn solid" data-dismiss>Listo</button></div>`)
   }catch(err){error.textContent=errorText(err);submit.disabled=false;submit.textContent='Enviar solicitud'}
 }
}
function whatsApp(){
 const tel=catalog.contacto.whatsapp
 if(!tel){
   show('whatsapp','Contacta con KREON',`<div class="empty">${ico('message')}<h3>WhatsApp aún no está disponible</h3><p>Déjanos tu consulta y un número o correo de contacto. Tu mensaje llegará a la bandeja del estudio.</p><button class="btn solid" data-open="quote">Escribir al estudio</button></div>`)
   return
 }
 logEvent('whatsapp')
 const lines=bag.slice(0,15).map(row=>`${row.cantidad} × ${row.nombre} (${row.opcion})`).join('\n')
 const msg='Hola, KREON. '+(lines?'Me gustaría cotizar estas piezas.\n'+lines:'Me gustaría consultar sobre sus productos personalizados.')
 window.open('https://wa.me/'+tel+'?text='+encodeURIComponent(msg.slice(0,1350)),'_blank','noopener,noreferrer')
}
function legal(privacy){
 const back=lastView==='quote'?'quote':''
 show('legal',privacy?'Política de privacidad':'Condiciones de compra',privacy?
 `<div class="prose"><h3>Información de tu pedido</h3><p>KREON Custom Studio, en Lima, Perú, utiliza tu nombre, contacto, mensaje y referencias para preparar la cotización y coordinar contigo el pedido. Compartir esta información es voluntario. Sin un medio de contacto no podremos responder.</p>
 <h3>Fotos y diseños</h3><p>El editor trabaja en tu dispositivo. Solo al enviar el formulario se guardan en el servidor las vistas de tu lista, la referencia de la figura y cualquier imagen adicional que adjuntes. Los adjuntos de la solicitud están restringidos a administración. Comparte únicamente material que tengas derecho a usar.</p>
 <h3>Almacenamiento</h3><p>Tus favoritos se guardan en este navegador y la lista durante la sesión de esta pestaña. Las solicitudes permanecen en la bandeja hasta que el estudio las elimine. Puedes solicitar acceso, corrección o eliminación indicando tu código de solicitud mediante el formulario de contacto.</p>
 <h3>Medición y enlaces externos</h3><p>Contamos por día las visitas e interacciones con el catálogo, el editor y WhatsApp sin guardar consultas de búsqueda ni identificadores de publicidad. Los enlaces externos se rigen por las condiciones de cada servicio.</p></div>`:
 `<div class="prose"><h3>Precio y aprobación</h3><p>El catálogo muestra precios referenciales en soles. Una solicitud no es una compra ni reserva un producto. El estudio confirma disponibilidad, diseño, cantidades, medidas, plazo, pago y costo de entrega antes de producir.</p>
 <h3>Personalización</h3><p>Las imágenes del catálogo, las escenas del taller y las vistas del editor son ilustrativas. Pueden variar los colores, las proporciones y el acabado. La propuesta definitiva se acuerda contigo y puede requerir el archivo original. Usa contenido propio o autorizado.</p>
 <h3>Entrega, cambios y consultas</h3><p>Revisa las tallas y detalles al aprobar el diseño. Si necesitas cambiar un pedido o detectas un problema al recibirlo, contacta al estudio con el código y una foto para revisar el caso. No ingreses datos de tarjetas en el formulario.</p></div>`,'',back)
}
function showPhoto(n){
 const photos=catalog.galeria
 const i=(n+photos.length)%photos.length
 const item=photos[i]
 show('photo',item.titulo,`<div class="viewer"><img src="${esc(item.imagen)}" alt="${esc(item.titulo)}">
  <button data-photo="${i-1}" class="icon" aria-label="Anterior">${ico('left')}</button><button data-photo="${i+1}" class="icon" aria-label="Siguiente">${ico('right')}</button></div>`,'lightbox')
}
function openView(k){
 const prior=lastView
 const actions={search:()=>showSearch(prior!=='detail'),favorites:showFavorites,bag:showBag,quote:showQuote,
   privacy:()=>legal(true),terms:()=>legal(false),whatsapp:whatsApp,admin:()=>{if(admin)panel()},
   studio:()=>show('studio','¿Qué te gustaría diseñar?',`<div class="pick">${[['polo','frente','Mi polo','Sube imágenes y agrega texto.'],['figura','urbano','Mi figura 3D','Personaliza un personaje giratorio.']].map(([t,img,label,d])=>`<button data-studio="${t}"><img src="img/${img}.webp" alt=""><strong>${ico(t==='polo'?'shirt':'box')}${label}</strong><p>${d}</p></button>`).join('')}</div>`,'pickModal')}
 actions[k]?.()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a')
 if(!e.target.closest('.drop')){$('#catMenu').hidden=true;$('#catToggle').setAttribute('aria-expanded','false')}
 if(!e.target.closest('.header'))closeNav()
 if(!b||b.disabled)return
 const d=b.dataset
 if(b.id==='catToggle'){
   const el=$('#catMenu');el.hidden=!el.hidden;b.setAttribute('aria-expanded',String(!el.hidden))
   return
 }
 if(b.id==='menu'){
   const opened=$('#nav').classList.toggle('open');b.setAttribute('aria-expanded',String(opened))
   b.innerHTML=ico(opened?'close':'menu');b.setAttribute('aria-label',opened?'Cerrar menú':'Abrir menú');return
 }
 if(b.matches('a[href^="#"]')){closeView();closeNav()}
 if('dismiss'in d)closeView()
 if(d.open)openView(d.open)
 if(d.studio)startStudio(d.studio)
 if(d.filter){filtro=d.filter;expanded=false;renderProducts();if(filtro!=='todos')logEvent(filtro)}
 if(d.like)toggleLike(d.like)
 if(d.product)showProduct(d.product)
 if('photo'in d)showPhoto(Number(d.photo))
 if('slide'in d)setSlide(slide+Number(d.slide))
 if('go'in d)setSlide(Number(d.go))
 if(d.size){
   $$('[data-size]',b.parentNode).forEach(el=>el.setAttribute('aria-pressed',el===b))
 }
 if(d.step){
   const input=$('input',b.parentNode)
   input.value=Number(input.value)+Number(d.step)
   input.dispatchEvent(new Event('change',{bubbles:true}))
 }
 if('remove'in d){bag.splice(Number(d.remove),1);syncBag();showBag()}
})
document.addEventListener('change',e=>{
 const input=e.target
 if(!input.matches('[data-count]'))return
 input.value=Math.min(999,Math.max(1,Math.round(input.valueAsNumber)||1))
 const i=input.dataset.count
 if(i!=='product'&&bag[i]){
   bag[i].cantidad=Number(input.value);syncBag()
   const p=find(bag[i].id)
   if(p?.precio)$('[data-subtotal="'+i+'"]').textContent=soles(p.precio*bag[i].cantidad)
   $('#total').textContent=totalText()
 }
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeNav()
 if(lastView==='photo'&&['ArrowLeft','ArrowRight'].includes(e.key))$$('.viewer button')[e.key==='ArrowLeft'?0:1]?.click()
})
modal.addEventListener('click',e=>{if(e.target===modal)closeView()})
modal.addEventListener('close',()=>{if(!modal.open)lastView=''})
function activeSection(){
 const visible=$$('main section[id]').filter(s=>!s.hidden&&s.getBoundingClientRect().top<innerHeight*.37).at(-1)
 $$('#nav a,#catToggle').forEach(el=>el.classList.toggle('active',el.id==='catToggle'?visible?.id==='catalogo':el.hash==='#'+visible?.id&&!el.closest('.drop')))
}
window.addEventListener('scroll',activeSection,{passive:true})
matchMedia('(min-width:761px) and (max-width:1023px)').addEventListener('change',renderProducts)
$('#year').textContent=new Date().getFullYear()
renderSite()
async function init(){
 try{
   const r=await api('catalogo')
   if(r.datos)catalog=r.datos
   revision=r.rev;admin=r.admin;conectado=true;renderSite();logEvent('visita')
   if(location.hash==='#administracion'&&admin)panel()
 }catch{conectado=false}
}
init()
