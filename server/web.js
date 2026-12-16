// Sirve únicamente los archivos públicos del catálogo.
const MIME={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',woff2:'font/woff2',webp:'image/webp',txt:'text/plain; charset=utf-8'}
export async function web(request,env,asset,apiHandler){
  const url=new URL(request.url),path=url.pathname
  if(path.startsWith('/api/')) return apiHandler(request,env)
  if(!['GET','HEAD'].includes(request.method))return new Response('Método no permitido',{status:405})
  const file=path==='/'?'index.html':path.slice(1)
  const origin=url.origin
  if(path==='/robots.txt')return new Response('User-agent: *\nDisallow: /api/\nSitemap: '+origin+'/sitemap.xml\n')
  if(path==='/sitemap.xml')return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+origin+'/</loc></url></urlset>',{headers:{'content-type':'application/xml'}})
  const mime=MIME[file.split('.').pop()]
  if(!mime||!/^([\w-]+\/)*[\w-]+\.[\w]+$/.test(file))return new Response('No encontrado',{status:404})
  let body=await asset(file)
  if(!body)return new Response('No encontrado',{status:404})
  if(file==='index.html'){
    body=new TextDecoder().decode(body).replace('content="img/portada.webp"','content="'+origin+'/img/portada.webp"').replace('</head>','<link rel="canonical" href="'+origin+'/"></head>')
  }
  const headers={'content-type':mime,'cache-control':/\.(woff2|webp)$/.test(file)?'public,max-age=86400':'no-cache',
    'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin',
    'permissions-policy':'camera=(), microphone=(), geolocation=()',
    'content-security-policy':"default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'"}
  if(url.protocol==='https:')headers['strict-transport-security']='max-age=31536000'
  return new Response(request.method==='HEAD'?null:body,{headers})
}
