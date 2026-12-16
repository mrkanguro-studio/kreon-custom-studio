'use strict'
// Visor 3D del personaje. Mallas paramétricas, iluminación por vértice y
// búfer de profundidad en JavaScript. No depende de WebGL ni de un servicio externo.
function renderFigure(canvas,options,tex){
 const {piel,hair,color,style,eyes,mode,zoom,px,py}=options
 const angle=options.yaw*Math.PI/180,C=Math.cos(angle),S=Math.sin(angle)
 const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,k=W/4.1
 const data=ctx.createImageData(W,H),pixels=data.data,zbuf=new Float32Array(W*H).fill(-10)
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
 const dark=(h,f)=>'#'+rgb(h).map(v=>Math.round(Math.min(255,v*f)).toString(16).padStart(2,'0')).join('')
 const mul=(v,a)=>Math.sign(v)*Math.pow(Math.abs(v),a)
 const clamp01=v=>Math.max(0,Math.min(1,v))
 const PI=Math.PI
 const portrait=tex&&mode==='cara',print=tex&&mode==='polo'
 // Proyección ortográfica con la cámara elevada unos grados.
 function shape(col,x,y,z,a,b,c,p=1,tilt=0,pitch=0,shine=.18,texture='',bend=0){
   const base=rgb(col),ct=Math.cos(tilt),st=Math.sin(tilt),cp=Math.cos(pitch),sp=Math.sin(pitch)
   const segments=a+b+c>1.4?44:a+b+c>.6?28:16,rows=segments/2
   const grid=[]
   for(let j=0;j<=rows;j++){
     const v=(j/rows-.5)*PI,cosv=Math.cos(v),sinv=Math.sin(v)
     const line=[]
     for(let i=0;i<=segments;i++){
       const u=i/segments*2*PI
       const fx=Math.sin(u)*cosv,fy=sinv,fz=Math.cos(u)*cosv
       const bx=mul(fx,p),by=mul(fy,p),bz=mul(fz,p)
       const X=a*bx+bend*by*by,Y=b*by*cp-c*bz*sp,Z=b*by*sp+c*bz*cp+z
       const wx=X*ct-Y*st+x,wy=X*st+Y*ct+y
       const dx=wx*C+Z*S,dz=Z*C-wx*S
       const sx=W*.5+k*dx,sy=H*.5-k*((wy-1.79)*.994-dz*.11),depth=dz*.994+(wy-1.79)*.11
       let nx=mul(fx,2-p)/a, ny=mul(fy,2-p)/b-2*by*bend*nx/b, nz=mul(fz,2-p)/c
       const nh=ny*cp-nz*sp,nv=nz*cp+ny*sp,nu=nx*ct-nh*st
       ny=nx*st+nh*ct; nx=nu*C+nv*S;nz=nv*C-nu*S
       const length=Math.sqrt(nx*nx+ny*ny+nz*nz)||1
       nx/=length;ny/=length;nz/=length
       const direct=Math.max(0,-.48*nx+.72*ny+.51*nz)
       const glossy=Math.pow(Math.max(0,-.27*nx+.475*ny+.837*nz),24)
       const rim=Math.pow(1-clamp01(nz*.994+ny*.11),3)*(.46+.48*ny)
       const occlusion=wy<.55?.84+.27*wy:wy<1.99?1-.23*Math.max(0,(wy-1.53)/.46):1
       const light=(.73+.36*direct+.105*ny-.04*nx)*occlusion
       let spec=(glossy*shine*143+rim*65+Math.pow(direct,6)*10)
       if(texture==='cara'&&portrait)spec*=.5
       line.push([sx,sy,depth,light,spec,bx,by,bz])
     }
     grid.push(line)
   }
   function tri(A,B,D){
     const x0=A[0],y0=A[1],rx=B[0]-x0,ry=B[1]-y0,tx=D[0]-x0,ty=D[1]-y0,denom=rx*ty-ry*tx
     if(Math.abs(denom)<.00005)return
     const minX=Math.max(0,Math.ceil(Math.min(x0,B[0],D[0]))),maxX=Math.min(W-1,Math.floor(Math.max(x0,B[0],D[0])))
     const minY=Math.max(0,Math.ceil(Math.min(y0,B[1],D[1]))),maxY=Math.min(H-1,Math.floor(Math.max(y0,B[1],D[1])))
     const useTexture=(portrait&&texture==='cara')||(print&&texture==='polo')
     for(let iy=minY;iy<=maxY;iy++){
       const yy=iy-y0
       for(let ix=minX;ix<=maxX;ix++){
         const xx=ix-x0,U=(xx*ty-yy*tx)/denom,V=(yy*rx-xx*ry)/denom,T=1-U-V
         if(U<-.00002||V<-.00002||T<-.00002)continue
         const index=iy*W+ix,depth=A[2]*T+B[2]*U+D[2]*V
         if(depth<zbuf[index])continue
         zbuf[index]=depth
         const light=A[3]*T+B[3]*U+D[3]*V, spec=A[4]*T+B[4]*U+D[4]*V
         let r=base[0],g=base[1],b=base[2]
         if(useTexture && A[7]*T+B[7]*U+D[7]*V>0){
           const hx=A[5]*T+B[5]*U+D[5]*V,hy=A[6]*T+B[6]*U+D[6]*V
           let alpha=portrait?clamp01((.72-hx*hx-(hy+.085)**2)*8):clamp01((.49-Math.max(Math.abs(hx),Math.abs(hy-.05)))*30)
           if(alpha>0){
             const m=(portrait?.59:.98)*100/zoom
             const fx=(.5+(hx-px*.01)*m*Math.min(1,tex.height/tex.width))*tex.width
             const fy=(.5-(hy+.03+py*.01)*m*Math.min(1,tex.width/tex.height))*tex.height
             if(fx>=0&&fy>=0&&fx<tex.width&&fy<tex.height){
               const j=4*(Math.floor(fy)*tex.width+Math.floor(fx))
               alpha*=tex.data[j+3]/255
               r+=alpha*(tex.data[j]-r);g+=alpha*(tex.data[j+1]-g);b+=alpha*(tex.data[j+2]-b)
             }
           }
         }
         const offset=index*4
         pixels[offset]=r*light+spec;pixels[offset+1]=g*light+spec;pixels[offset+2]=b*light+spec*1.05+1.5;pixels[offset+3]=255
       }
     }
   }
   for(let j=0;j<rows;j++)for(let i=0;i<segments;i++){
     const a0=grid[j][i],a1=grid[j][i+1],b0=grid[j+1][i],b1=grid[j+1][i+1]
     tri(a0,a1,b0);tri(a1,b1,b0)
   }
 }
 // Base y atuendo.
 const black='#20222b',sole='#fafbfc',hood=dark(color,.79)
 shape('#363842',0,-.045,0,1.02,.085,.93,.59)
 shape('#191b22',0,-.09,0,1.025,.053,.93,.56)
 for(const s of [-1,1]){
   shape(black,.245*s,.68,0,.223,.464,.245,.65,s*.09)
   shape('#2e3039',.374*s,.685,.005,.143,.163,.213,.52)
   shape('#181920',.28*s,.437,0,.21,.103,.21,.57)
   shape(sole,.285*s,.139,.077,.247,.106,.37,.59)
   shape(black,.285*s,.266,.066,.237,.147,.354,.57)
   shape(sole,.285*s,.254,.282,.209,.088,.156,.76)
   shape(color,.285*s,.334,.193,.137,.074,.145,.6,0,-.12)
   for(let m=0;m<3;m++)shape(sole,.285*s,.31+.032*m,.313-.045*m,.123,.015,.023,.73)
 }
 shape(hood,0,1.069,0,.482,.115,.353,.66)
 shape(hood,0,1.76,-.175,.595,.285,.388,.75)
 shape(color,0,1.431,0,.51,.437,.364,.68,0,0,.07,'polo')
 if(!print){
   shape(hood,0,1.228,.315,.343,.141,.075,.64)
   shape(color,0,1.251,.329,.309,.134,.072,.64)
 }
 for(const s of [-1,1]){
   shape(color,.485*s,1.482,.01,.196,.356,.228,.8,s*.325)
   shape(hood,.542*s,1.285,.139,.191,.128,.174,.8,s*.42)
   shape(color,.479*s,1.303,.224,.172,.225,.175,.74,-s*.69,.18)
   shape(hood,.355*s,1.222,.307,.104,.147,.112,.66,-s*.6)
   shape(color,.269*s,1.766,0,.337,.168,.303,.79,s*.15)
   if(!print){
     shape(hood,.128*s,1.65,.341,.024,.167,.027,.64,-s*.055)
     shape('#e4e7f0',.115*s,1.497,.356,.025,.046,.021,.64)
   }
 }
 // Cabeza de vinilo y peinado, independientes de la ropa y los accesorios.
 shape(piel,0,2.489,0,.897,.69,.713,.716,0,0,.14,'cara')
 for(const s of [-1,1]){
   shape(piel,.905*s,2.31,-.014,.143,.185,.133)
   shape(dark(piel,.85),.949*s,2.318,.071,.063,.097,.054)
 }
 if(style!=='rapado'){
   shape(hair,0,2.921,-.108,.979,.539,.8,.78)
   shape(hair,0,2.592,-.388,.946,.72,.482,.75)
   for(const s of [-1,1]){
     shape(hair,.851*s,2.68,.064,.13,.357,.377,.88,-s*.15)
     if(style==='largo'){
       shape(hair,.826*s,2.325,-.241,.213,.785,.45,.82,s*.12)
       shape(dark(hair,1.1),.853*s,2.282,.029,.147,.699,.217,.82,s*.11)
     }
   }
   if(style==='rizado'){
     for(let i=0;i<11;i++)shape(dark(hair,.89+i%3*.09),.846*Math.cos(i*PI/10),2.85+.48*Math.sin(i*PI/10),.255-.065*(i%3),.251,.277,.39)
     for(let i=0;i<7;i++)shape(dark(hair,.91+i%3*.09),(i-3)*.222,2.98+.09*Math.sin(i*PI/6),.556,.215,.227,.247)
   }else{
     shape(dark(hair,1.15),-.448,3.138,.478,.253,.574,.336,.89,-.845,-.05,.32,.11)
     shape(hair,.452,3.003,.453,.252,.548,.342,.9,.94,.18,.26,.047)
     shape(dark(hair,1.08),-.126,3.085,.581,.248,.553,.28,.91,-.602,-.08,.32,.204)
     shape(hair,.102,3.225,.283,.29,.471,.342,.83,-1.03,-.04,.25,.15)
     if(style==='urbano'){
       shape(dark(hair,1.22),.528,3.201,.275,.241,.523,.308,.83,-1.14,.18,.28,.12)
       shape(hair,-.749,3.037,.102,.386,.204,.416,.83,-.18,0,.29,-.05)
     }
   }
 }
 if(!portrait){
   shape(dark(piel,.9),0,2.221,.706,.044,.047,.038)
   for(const s of [-1,1]){
     shape(hair,.376*s,2.651,.653,.205,.042,.047,.74,s*.167)
     shape('#14151b',.373*s,2.363,.684,.141,.167,.065,.92,0,0,.75)
     shape('#ffffff',.373*s-.049,2.417,.743,.031,.031,.009)
   }
 }
 if(eyes==='sol'){
   shape('#17181f',0,2.453,.758,.13,.035,.034,.68)
   for(const s of [-1,1]){
     shape('#12131a',.391*s,2.395,.726,.355,.228,.078,.51,s*.065)
     shape('#242733',.391*s,2.397,.773,.31,.186,.05,.52,s*.065,0,.8)
     shape('#393c49',.391*s-.047,2.443,.823,.044,.134,.006,.44,-.38)
     shape('#181920',.777*s,2.47,.366,.053,.041,.415,.59,s*.03)
     shape('#181920',.73*s,2.47,.74,.07,.045,.039,.59)
   }
 }
 if(eyes==='audio'){
   shape('#12151c',0,3.335,-.065,.806,.179,.232,.8)
   for(const s of [-1,1]){
     shape(black,.925*s,2.816,-.034,.101,.568,.14,.76,s*.22)
     shape(black,1*s,2.375,.029,.184,.324,.304,.73)
     shape(color,1.137*s,2.375,.029,.085,.246,.231,.72)
   }
 }
 const layer=document.createElement('canvas')
 layer.width=W;layer.height=H
 layer.getContext('2d').putImageData(data,0,0)
 const bg=ctx.createRadialGradient(W*.39,H*.33,20,W*.5,H*.52,W*.7)
 bg.addColorStop(0,'#ffffff');bg.addColorStop(1,'#ededf0')
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
 ctx.save();ctx.translate(W*.52,H*.96);ctx.scale(1,.16)
 const shadow=ctx.createRadialGradient(0,0,0,0,0,k*1.54)
 shadow.addColorStop(0,'#1e213466');shadow.addColorStop(1,'#282a3600')
 ctx.fillStyle=shadow;ctx.fillRect(-W,-H,W*2,H*2);ctx.restore()
 ctx.drawImage(layer,0,0)
}
