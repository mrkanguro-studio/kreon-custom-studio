'use strict'
// Los cambios se validan de nuevo en el servidor. Una revisión evita sobrescribir
// cambios recientes si el panel estaba abierto en otra pestaña.
async function panel(tab='productos',pagina=0){
 if(!admin)return
 const labels={productos:'Productos',galeria:'Galería',contacto:'Contacto',pedidos:'Cotizaciones',metricas:'Analítica'}
 show('admin','Administración',`<div class="panelTabs">${Object.entries(labels).map(([k,title])=>`<button data-panel="${k}" aria-pressed="${tab===k}">${title}</button>`).join('')}</div><div id="panelBody"></div>`,'panel')
 const root=$('#panelBody')
 const isGallery=tab==='galeria'
 $$('[data-panel]').forEach(b=>b.onclick=()=>panel(b.dataset.panel))
 let busy=false
 async function save(change){
   if(busy)return
   busy=true
   const submit=$('[type=submit]',root)
   if(submit)submit.disabled=true
   try{
     const copy=structuredClone(catalog)
     await change(copy)
     const data=await api('admin/catalogo',{...copy,rev:revision})
     catalog=data.datos;revision=data.rev
     renderSite()
     if(root.isConnected){panel(tab);toast('Cambios guardados')}
   }catch(e){toast(errorText(e))}
   finally{busy=false;if(submit)submit.disabled=false}
 }
 function editor(index){
   const old=catalog[tab][index]||{},editing=index>=0
   let src=old.imagen
   root.innerHTML=`<form class="stack fields">
     <div class="row"><h3>${editing?'Editar':'Agregar'} ${isGallery?'fotografía':'producto'}</h3><button type="button" class="under" id="cancelEdit">Volver</button></div>
     <label>${isGallery?'Título de la foto':'Nombre'}<input minlength="2" maxlength="${isGallery?120:75}" name="titulo" value="${esc(old.nombre||old.titulo)}" required></label>
     ${isGallery?'':`<div class="row"><label>Categoría<select name="tipo"><option value="polo">Polos</option><option value="figura" ${old.tipo==='figura'?'selected':''}>Impresión 3D</option></select></label>
       <label>Precio desde (S/)<input name="precio" type="number" min="0" max="999999.99" step="0.01" value="${old.precio??0}" required></label></div>
       <p class="muted">El precio 0 muestra «Consultar precio» en el catálogo.</p>
       <label>Características<textarea name="detalle" maxlength="600" minlength="2" rows="3" required>${esc(old.detalle)}</textarea></label>`}
     <div class="panelEntry"><img id="photoPreview" ${src?`src="${esc(src)}"`:'hidden'} alt="Vista de la foto">
       <label class="btn outline">${ico('upload')}${editing?'Cambiar foto':'Cargar foto'}<input type="file" id="adminFile" class="visuallyHidden" accept="image/jpeg,image/webp,image/png"></label></div>
     <p class="muted">Elige una foto cuadrada de hasta 10 MB. Se optimiza al guardarla.</p>
     <button class="btn solid" type="submit">Guardar cambios</button>
   </form>`
   $('#cancelEdit').onclick=()=>panel(tab)
   const form=$('form',root),preview=$('#photoPreview',root),submit=$('[type=submit]',root)
   $('#adminFile').onchange=async e=>{
     if(!e.target.files[0])return
     submit.disabled=true
     try{
       src=compactImage(await readPhoto(e.target.files[0]),1120)
       preview.src=src;preview.hidden=false
     }catch(err){toast(errorText(err))}
     finally{submit.disabled=false}
   }
   form.onsubmit=e=>{
     e.preventDefault()
     if(!src)return toast('Selecciona una fotografía.')
     const values=Object.fromEntries(new FormData(form))
     save(async data=>{
       if(src.startsWith('data:'))src=(await api('admin/foto',{imagen:src})).imagen
       const item=isGallery?{titulo:values.titulo,imagen:src}:{id:old.id||crypto.randomUUID(),tipo:values.tipo,nombre:values.titulo,precio:Number(values.precio),detalle:values.detalle,imagen:src}
       if(editing)data[tab][index]=item
       else data[tab].unshift(item)
     })
   }
 }
 if(tab==='productos'||isGallery){
   root.innerHTML=`<div class="panelEntry"><div><strong>${isGallery?'Fotos de la galería':'Catálogo comercial'}</strong><p class="muted">${isGallery?'Sustituye las referencias por fotos de tu taller.':'Ordena las piezas que se muestran primero.'}</p></div>
    <button class="btn solid compact" id="new">${ico('plus')}Agregar</button></div>
    ${catalog[tab].map((p,i)=>`<div class="panelEntry"><img src="${esc(p.imagen)}" alt=""><div><strong>${esc(isGallery?p.titulo:p.nombre)}</strong>
      ${isGallery?'':`<p class="muted">${tipoNombre(p.tipo)} · ${p.precio?soles(p.precio):'Consultar'}</p>`}</div>
      <button data-first="${i}" class="icon" aria-label="Mover al inicio" title="Mover al inicio" ${i===0?'disabled':''}>${ico('up')}</button>
      <button data-edit="${i}" class="icon" aria-label="Editar ${esc(p.nombre||p.titulo)}">${ico('edit')}</button>
      <button data-del="${i}" class="icon" aria-label="Eliminar ${esc(p.nombre||p.titulo)}">${ico('trash')}</button>
    </div>`).join('')}`
   $('#new').onclick=()=>editor(-1)
   $$('[data-edit]').forEach(b=>b.onclick=()=>editor(+b.dataset.edit))
   $$('[data-first]').forEach(b=>b.onclick=()=>save(data=>data[tab].unshift(...data[tab].splice(+b.dataset.first,1))))
   $$('[data-del]').forEach(b=>b.onclick=async()=>{
     const i=+b.dataset.del,p=catalog[tab][i]
     if(await confirmAction('¿Retirar «'+(p.nombre||p.titulo)+'» de la web?'))save(data=>data[tab].splice(i,1))
   })
   return
 }
 if(tab==='contacto'){
   const map={whatsapp:['WhatsApp con código de país','51 y los 9 dígitos de tu número'],correo:['Correo del estudio','Correo de contacto'],instagram:['Instagram','https://www.instagram.com/…'],tiktok:['TikTok','https://www.tiktok.com/@…'],facebook:['Facebook','https://www.facebook.com/…']}
   root.innerHTML=`<p>Los canales que dejes vacíos no aparecerán en el pie de página. Sin número de WhatsApp, el botón flotante ofrece el formulario.</p>
    <form class="stack fields">${Object.entries(map).map(([k,[title,placeholder]])=>`<label>${title}<input name="${k}" maxlength="250" type="${k==='whatsapp'?'tel':k==='correo'?'email':'url'}" placeholder="${placeholder}" value="${esc(catalog.contacto[k])}"></label>`).join('')}
    <button type="submit" class="btn solid">Guardar contacto</button></form>`
   $('form',root).onsubmit=e=>{
     e.preventDefault()
     const contacto=Object.fromEntries(new FormData(e.target))
     contacto.whatsapp=contacto.whatsapp.replace(/[ +()-]/g,'')
     save(data=>{data.contacto=contacto})
   }
   return
 }
 root.innerHTML='<p>Cargando…</p>'
 try{
   const info=await api('admin/resumen?pagina='+pagina)
   if(!root.isConnected)return
   if(tab==='metricas'){
     const events=Object.fromEntries(info.eventos.map(s=>[s.event,s.total]))
     const nombres={visita:'Vistas de página',buscar:'Búsquedas abiertas',polo:'Consultas de polos',figura:'Consultas de figuras',personalizar:'Aperturas del editor',lista:'Artículos añadidos',whatsapp:'Clics en WhatsApp'}
     root.innerHTML=`<h3>Últimos 30 días</h3><p class="muted">Se cuentan acciones, sin identificar a visitantes únicos. Incluye tus propias pruebas. Hora de Lima.</p>
       <div class="metrics">${Object.entries(nombres).map(([k,n])=>`<div><strong>${events[k]||0}</strong>${n}</div>`).join('')}</div>
       <p class="muted">Solicitudes guardadas de todo el periodo · ${info.total}</p>`
     return
   }
   if(!info.total){root.innerHTML=`<div class="empty">${ico('message')}<h3>Aún no hay solicitudes</h3><p>Las cotizaciones enviadas desde el sitio aparecerán aquí.</p><button class="btn outline" data-panel-update>Actualizar</button></div>`;$('[data-panel-update]').onclick=()=>panel(tab);return}
   root.innerHTML=`<div class="panelList"><div class="row"><strong>Bandeja (${info.total})</strong><button class="under" id="updateRequests">Actualizar</button></div>
    ${info.pedidos.map(q=>`<details>
      <summary>${esc(q.name)}<span>KR-${esc(q.id.slice(0,8).toUpperCase())} · ${new Date(q.created).toLocaleString('es-PE',{timeZone:'America/Lima'})} · ${esc(q.status)}</span></summary>
      <p><strong>${esc(q.contact)}</strong></p><p>${esc(q.notes)}</p>
      ${q.items.map(it=>`<p>${it.cantidad} × ${esc(it.nombre)} · ${esc(it.opcion)}</p><div class="row">${it.imagenes.map((url,i)=>`<a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="Adjunto ${i+1}" loading="lazy"></a>`).join('')}</div>`).join('')}
      <div class="row fields"><label>Estado<select data-status="${q.id}">${['Nueva','En contacto','Cerrada'].map(op=>`<option ${q.status===op?'selected':''}>${op}</option>`).join('')}</select></label><button class="icon" data-rmquote="${q.id}" aria-label="Eliminar solicitud">${ico('trash')}</button></div>
    </details>`).join('')}
    <div class="row">${pagina?'<button class="chip" id="prevPage">Anterior</button>':''}${info.total>(pagina+1)*25?'<button class="chip" id="nextPage">Siguiente</button>':''}</div></div>`
   $('#updateRequests').onclick=()=>panel(tab,pagina)
   if($('#nextPage'))$('#nextPage').onclick=()=>panel(tab,pagina+1)
   if($('#prevPage'))$('#prevPage').onclick=()=>panel(tab,pagina-1)
   async function update(id,estado){
     try{await api('admin/estado',{id,estado});await panel(tab,estado==='Eliminar'?0:pagina);toast('Bandeja actualizada')}
     catch(e){toast(errorText(e))}
   }
   $$('[data-status]').forEach(n=>n.onchange=()=>update(n.dataset.status,n.value))
   $$('[data-rmquote]').forEach(b=>b.onclick=async()=>{
     if(await confirmAction('¿Eliminar la solicitud y sus archivos de forma permanente?'))update(b.dataset.rmquote,'Eliminar')
   })
 }catch(e){root.innerHTML='<p class="error">'+esc(errorText(e))+'</p>'}
}
