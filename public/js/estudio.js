'use strict'
// Modelo del diseño en memoria. Al volver al editor se conserva el borrador de esta página.
const poloDraft={frente:[],espalda:[],side:'frente',size:'M'}
const figureDraft={style:'urbano',hair:'#28232c',piel:'#f8c39a',color:'#2552e7',eyes:'sol',yaw:-16,size:'12 cm',mode:'cara',zoom:100,px:0,py:0}
let portraitSource=null,texturePixels=null
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
function rangeControl(label,key,min,max,value,unit='',step=1){
 return `<label for="${key}"><span class="rangeLabel">${label}<output id="${key}Val">${value}${unit}</output></span><input data-unit="${unit}" type="range" id="${key}" min="${min}" max="${max}" value="${value}" step="${step}"></label>`
}
function rangeBind(key,fn){
 const el=$('#'+key)
 el.oninput=()=>{$('#'+key+'Val').textContent=el.value+el.dataset.unit;fn(Number(el.value))}
}
function saveCanvas(canvas,file){
 try{
   canvas.toBlob(blob=>{
     if(!blob){toast('No se pudo exportar la vista.');return}
     const link=document.createElement('a')
     link.download=file+'.png';link.href=URL.createObjectURL(blob)
     link.click()
     setTimeout(()=>URL.revokeObjectURL(link.href),12000)
   },'image/png')
 }catch{toast('Usa npm start para exportar con las fotos del catálogo.')}
}
function startStudio(tipo){
 const shirt=tipo==='polo',state=shirt?poloDraft:figureDraft
 logEvent('personalizar')
 show('editor',shirt?'Diseña tu polo':'Crea tu figura 3D',`
  <div class="studio"><section class="stage">
  ${shirt?`<div class="segments"><button data-side="frente" aria-pressed="${state.side==='frente'}">Frente</button><button data-side="espalda" aria-pressed="${state.side==='espalda'}">Espalda</button></div>`:''}
  <canvas width="${shirt?1200:760}" height="${shirt?1200:760}" id="preview" tabindex="0" aria-label="${shirt?'Vista de tu polo, mueve la capa con las flechas':'Vista 3D, gira con el dedo o las flechas'}"></canvas>
  <p>${shirt?'Arrastra tu diseño dentro del área punteada.':'Arrastra para girar el personaje en 360°.'}</p>
  </section>
  <section class="fields customForm">
   <div class="kicker"><b class="slashes"></b>${shirt?'Sublimación':'Impresión 3D'}</div>
   <div><strong>${shirt?'Talla del polo':'Altura de la figura'}</strong>
    <div id="customSize" class="choices">${sizes(tipo,state.size)}</div></div>
   <div class="tools"><label class="btn outline">${ico('upload')}${shirt?'Subir imagen':'Subir mi foto'}<input id="upload" type="file" accept="image/png,image/jpeg,image/webp" class="visuallyHidden"></label>
   ${shirt?`<button id="addText" class="btn outline">${ico('text')}Añadir texto</button>`:''}</div>
   <p class="muted">${shirt?'JPG, PNG o WebP de hasta 10 MB. Puedes combinar hasta seis capas por lado.':'Usa una foto frontal de hasta 10 MB. Puedes proyectarla sobre el rostro o la ropa. La figura es una simulación para orientar el modelado.'}</p>
   <div id="editorTools"></div>
   <div class="studioActions"><button class="btn outline" id="download">${ico('download')}Guardar PNG</button>
   <button class="btn solid" id="saveDesign">${ico('bag')}Agregar a mi lista</button></div>
   <button id="restart" class="under smallText">Reiniciar diseño</button>
   <p class="muted">La lista guarda una vista de tu diseño. Solo se envía si confirmas la cotización.</p>
  </section></div>`,'editor','studio')
 $('#customSize').onclick=e=>{const b=e.target.closest('[data-size]');if(b)state.size=b.dataset.size}
 if(shirt)shirtEditor()
 else figureEditor()
}
function shirtEditor(){
 const el=$('#preview'),ctx=el.getContext('2d'),tools=$('#editorTools'),d=poloDraft
 const base={},N=1200
 let index=d[d.side].length-1,drag=null
 const list=()=>d[d.side]
 const bounds=()=>({left:296,top:d.side==='frente'?221:150,right:904,bottom:1026})
 for(const name of ['frente','espalda']){
   const img=new Image()
   img.onload=()=>{base[name]=img;draw()}
   img.src=globalThis.plantillasLocales?.[name] || 'img/'+name+'.webp'
 }
 function measure(layer){
   const w=layer.scale*5.75
   if(layer.type==='photo')return [w*Math.min(1,layer.img.width/layer.img.height),w*Math.min(1,layer.img.height/layer.img.width)]
   ctx.font='800 100px Inter, sans-serif'
   const ratio=Math.max(.32,ctx.measureText(layer.text||' ').width/110)
   return [Math.min(w,ratio*195),Math.min(w/ratio,195)]
 }
 function fit(layer){
   const [w,h]=measure(layer),box=bounds(),a=layer.angle*Math.PI/180
   const cx=Math.abs(w*Math.cos(a)/2)+Math.abs(h*Math.sin(a)/2)
   const cy=Math.abs(h*Math.cos(a)/2)+Math.abs(w*Math.sin(a)/2)
   const f=Math.min(1,(box.right-box.left)/(2*cx),(box.bottom-box.top)/(2*cy))
   layer.x=clamp(layer.x,box.left+f*cx,box.right-f*cx)
   layer.y=clamp(layer.y,box.top+f*cy,box.bottom-f*cy)
   return [w*f,h*f]
 }
 function draw(guides=true){
   ctx.clearRect(0,0,N,N)
   if(base[d.side])ctx.drawImage(base[d.side],0,0,N,N)
   const box=bounds()
   if(guides){
     ctx.save();ctx.setLineDash([13,11]);ctx.lineWidth=3;ctx.strokeStyle='#4c587e80'
     ctx.strokeRect(box.left,box.top,box.right-box.left,box.bottom-box.top);ctx.restore()
   }
   list().forEach((layer,i)=>{
     const [w,h]=fit(layer)
     ctx.save();ctx.translate(layer.x,layer.y);ctx.rotate(layer.angle*Math.PI/180)
     ctx.globalCompositeOperation='multiply'
     if(layer.type==='photo')ctx.drawImage(layer.img,-w/2,-h/2,w,h)
     else{
       ctx.fillStyle=layer.color;ctx.textBaseline='middle';ctx.textAlign='center'
       ctx.font='800 '+h*.9+'px Inter, sans-serif';ctx.fillText(layer.text,0,0,w)
     }
     if(guides&&i===index){
       ctx.globalCompositeOperation='source-over'
       ctx.lineWidth=3;ctx.strokeStyle='#2151ed';ctx.strokeRect(-w/2-6,-h/2-6,w+12,h+12)
       ctx.fillStyle='#2151ed'
       for(const x of [-1,1])for(const y of [-1,1])ctx.fillRect(x*(w/2+6)-7,y*(h/2+6)-7,14,14)
     }
     ctx.restore()
   })
 }
 function controls(){
   const layer=list()[index]
   if(!layer){tools.innerHTML=`<div class="emptyLayer">Sube una imagen o escribe un texto para empezar a diseñar ${d.side==='frente'?'el frente':'la espalda'}.</div>`;draw();return}
   tools.innerHTML=`<div id="layerEditor">
     <div id="layerList">${list().map((l,i)=>`<button class="chip" data-layer="${i}" aria-pressed="${index===i}">${ico(l.type==='photo'?'photo':'text')}${l.type==='photo'?'Imagen':'Texto'} ${i+1}</button>`).join('')}</div>
     ${layer.type==='text'?`<label>Tu texto<div class="row"><input id="textValue" type="text" maxlength="45" value="${esc(layer.text)}" placeholder="Tu frase"><input type="color" id="ink" aria-label="Color de texto" value="${layer.color}"></div></label>`:''}
     ${rangeControl('Tamaño','scale',10,105,layer.scale,'%')}
     ${rangeControl('Giro','turn',-180,180,layer.angle,'°')}
     <div class="tools"><button class="chip" id="center">Centrar</button><button id="up" class="chip" ${list().length===1?'disabled':''}>Traer al frente</button><button class="icon" id="removeLayer" aria-label="Eliminar capa">${ico('trash')}</button></div>
   </div>`
   $$('[data-layer]').forEach(b=>b.onclick=()=>{index=+b.dataset.layer;controls()})
   if(layer.type==='text'){
     $('#textValue').oninput=e=>{layer.text=e.target.value;draw()}
     $('#ink').oninput=e=>{layer.color=e.target.value;draw()}
   }
   rangeBind('scale',val=>{layer.scale=val;draw()})
   rangeBind('turn',val=>{layer.angle=val;draw()})
   $('#center').onclick=()=>{layer.x=600;layer.y=566;draw()}
   $('#up').onclick=()=>{list().push(...list().splice(index,1));index=list().length-1;controls()}
   $('#removeLayer').onclick=()=>{list().splice(index,1);index=list().length-1;controls()}
   draw()
 }
 function add(data){
   if(list().length>=6)return toast('Puedes usar seis capas por lado.')
   list().push({x:600,y:475+list().length*66,angle:0,scale:76,...data})
   index=list().length-1;controls()
 }
 $('#upload').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   try{const img=await readPhoto(file);if(el.isConnected)add({type:'photo',img})}catch(err){toast(errorText(err))}
   e.target.value=''
 }
 $('#addText').onclick=()=>{
   add({type:'text',text:'KREON',color:'#16181c'})
   $('#textValue')?.select()
 }
 $$('[data-side]').forEach(b=>b.onclick=()=>{
   d.side=b.dataset.side;index=list().length-1
   $$('[data-side]').forEach(x=>x.setAttribute('aria-pressed',x===b))
   controls()
 })
 const position=e=>{
   const box=el.getBoundingClientRect()
   return [(e.clientX-box.left)*N/box.width,(e.clientY-box.top)*N/box.height]
 }
 el.onpointerdown=e=>{
   const [x,y]=position(e)
   for(let i=list().length-1;i>=0;i--){
     const l=list()[i],a=l.angle*Math.PI/180,[w,h]=fit(l),dx=x-l.x,dy=y-l.y
     if(Math.abs(dx*Math.cos(a)+dy*Math.sin(a))<=w/2+20&&Math.abs(-dx*Math.sin(a)+dy*Math.cos(a))<=h/2+20){
       el.setPointerCapture(e.pointerId);index=i;drag={dx,dy};controls();break
     }
   }
 }
 el.onpointermove=e=>{
   if(!drag||!list()[index])return
   const [x,y]=position(e)
   list()[index].x=x-drag.dx;list()[index].y=y-drag.dy;draw()
 }
 el.onlostpointercapture=el.onpointerup=el.onpointercancel=()=>{drag=null}
 el.onkeydown=e=>{
   const l=list()[index]
   if(!l||!e.key.startsWith('Arrow'))return
   e.preventDefault()
   l.x+=e.key==='ArrowLeft'?-8:e.key==='ArrowRight'?8:0
   l.y+=e.key==='ArrowUp'?-8:e.key==='ArrowDown'?8:0;draw()
 }
 const hasArt=name=>d[name].some(l=>l.type==='photo'||l.text.trim())
 $('#saveDesign').onclick=()=>{
   const sides=['frente','espalda'].filter(hasArt)
   if(!sides.length)return toast('Añade una imagen o un texto antes de continuar.')
   if(!sides.every(s=>base[s]))return toast('Espera a que cargue la vista del polo.')
   const current=d.side
   try{
     const imagenes=sides.map(name=>{d.side=name;draw(false);return compactImage(el)})
     const texto=sides.flatMap(s=>d[s].filter(l=>l.type==='text').map(l=>l.text)).join(' · ')
     addBag({nombre:'Polo personalizado',tipo:'polo',opcion:('Talla '+d.size+' · '+sides.join(' y ')+(texto?' · '+texto:'')).slice(0,590),cantidad:1,imagenes})
   }catch{toast('Inicia el proyecto con npm start para adjuntar tu diseño.')}
   finally{d.side=current;draw()}
 }
 $('#restart').onclick=async()=>{
   if(await confirmAction('¿Borrar el diseño de ambos lados del polo?','Reiniciar')){
     d.frente=[];d.espalda=[];index=-1;controls()
   }
 }
 $('#download').onclick=()=>{draw(false);saveCanvas(el,'Kreon-polo-'+d.side+'-'+d.size);draw()}
 controls()
}
function figureEditor(){
 const d=figureDraft,canvas=$('#preview'),tools=$('#editorTools')
 let frame=0,drag=null
 const textMap={urbano:'Urbano',largo:'Largo',rizado:'Rizado',rapado:'Rapado',sol:'Lentes de sol',audio:'Audífonos',ninguno:'Sin accesorios',cara:'Proyectar en el rostro',polo:'Estampar en la polera',solo:'Solo como referencia'}
 const select=(title,key,opts)=>`<label>${title}<select id="${key}">${opts.map(s=>`<option value="${s}" ${d[key]===s?'selected':''}>${textMap[s]}</option>`).join('')}</select></label>`
 const colors=(title,key,values)=>`<div><strong>${title}</strong><div class="colors">${values.map((v,i)=>`<button aria-label="${title}, tono ${i+1}" data-palette="${key}" data-hex="${v}" style="background:${v}" aria-pressed="${d[key]===v}"></button>`).join('')}<input aria-label="${title} personalizado" type="color" id="${key}" value="${d[key]}"></div></div>`
 function draw(){
   if(!frame)frame=requestAnimationFrame(()=>{
     frame=0
     if(!canvas.isConnected)return
     const w=drag?396:760
     if(canvas.width!==w)canvas.height=canvas.width=w
     renderFigure(canvas,d,texturePixels)
   })
 }
 function controls(){
   tools.className='stack'
   tools.innerHTML=`
     ${portraitSource?`<div class="row reference"><img src="${portraitSource}" alt="Foto adjunta">${select('Usar foto','mode',['cara','polo','solo'])}<button class="icon" id="removePhoto" aria-label="Quitar foto">${ico('trash')}</button></div>
       <div id="figureAdjust" ${d.mode==='solo'?'hidden':''}>${rangeControl('Zoom de la imagen','zoom',60,300,d.zoom,'%')}${rangeControl('Horizontal','px',-95,95,d.px)}${rangeControl('Vertical','py',-95,95,d.py)}</div>`:''}
     ${rangeControl('Girar personaje','yaw',-180,180,d.yaw,'°')}
     <div class="row">${select('Cabello','style',['urbano','rizado','largo','rapado'])}${select('Accesorios','eyes',['sol','audio','ninguno'])}</div>
     ${colors('Color de la polera','color',['#2552e7','#e23b34','#42a499','#8952ce','#f4b82a','#272931','#f2f2f8'])}
     ${colors('Tono de piel','piel',['#ffe2c3','#f8c39a','#d99a67','#ae6f49','#794531','#4c2a24'])}
     ${colors('Color del cabello','hair',['#28232c','#583224','#a9683f','#ecbd70','#e7e7ef','#e55137'])}`
   for(const k of ['style','eyes','mode']){
     const input=$('#'+k)
     if(input)input.onchange=()=>{
       d[k]=input.value
       if(k==='mode')$('#figureAdjust').hidden=d.mode==='solo'
       draw()
     }
   }
   for(const k of ['yaw','zoom','px','py'])if($('#'+k))rangeBind(k,n=>{d[k]=n;draw()})
   const apply=(key,col)=>{
     d[key]=col
     $('#'+key).value=col
     $$('[data-palette="'+key+'"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.hex===col))
     draw()
   }
   $$('[data-palette]').forEach(b=>b.onclick=()=>apply(b.dataset.palette,b.dataset.hex))
   $$('.colors input').forEach(el=>el.oninput=()=>apply(el.id,el.value))
   if(portraitSource)$('#removePhoto').onclick=()=>{portraitSource=null;texturePixels=null;controls()}
   draw()
 }
 $('#upload').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   try{
     const photo=await readPhoto(file)
     if(!canvas.isConnected)return
     portraitSource=compactImage(photo,884)
     texturePixels=photo.getContext('2d').getImageData(0,0,photo.width,photo.height)
     Object.assign(d,{yaw:0,mode:'cara',eyes:'ninguno',zoom:110,px:0,py:0});controls()
   }catch(err){toast(errorText(err))}
   e.target.value=''
 }
 function rotate(degrees){
   d.yaw=Math.round(((degrees+180)%360+360)%360-180)
   $('#yaw').value=d.yaw;$('#yawVal').textContent=d.yaw+'°'
   draw()
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,initial:d.yaw}}
 canvas.onpointermove=e=>{if(drag)rotate(drag.initial+325*(e.clientX-drag.x)/canvas.getBoundingClientRect().width)}
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>{if(drag){drag=null;draw()}}
 canvas.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotate(d.yaw+(e.key==='ArrowRight'?8:-8))}
 }
 $('#restart').onclick=async()=>{
   if(await confirmAction('¿Restablecer el personaje y quitar la foto?','Reiniciar')){
     portraitSource=null;texturePixels=null
     Object.assign(d,{style:'urbano',hair:'#28232c',piel:'#f8c39a',color:'#2552e7',eyes:'sol',yaw:-16})
     controls()
   }
 }
 $('#download').onclick=()=>{renderFigure(canvas,d,texturePixels);saveCanvas(canvas,'Kreon-figura-3D')}
 $('#saveDesign').onclick=()=>{
   renderFigure(canvas,d,texturePixels)
   const imagenes=[compactImage(canvas)]
   if(portraitSource)imagenes.push(portraitSource)
   addBag({nombre:'Figura 3D personalizada',tipo:'figura',opcion:[d.size,textMap[d.style],textMap[d.eyes],'Polera '+d.color,'Piel '+d.piel,'Cabello '+d.hair,portraitSource?textMap[d.mode]:null].filter(Boolean).join(' · '),cantidad:1,imagenes})
 }
 controls()
}
