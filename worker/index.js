const site = 'https://studyx-apprentissage.wiryhymn11.chatgpt.site'
const server = 'https://studyx-amber.vercel.app'
const routes = new Set(['status','resume','sync','disconnect','connect/password','connect/qr','connect/demo'])
const responseHeaders = {'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}
function fail(status,code='CONNECTOR_UNAVAILABLE'){
  return Response.json({error:{code}}, {status,headers:responseHeaders})
}

export default {
  async fetch(request,env){
    const url = new URL(request.url)
    const prefix='/api/pronote/'
    if(!url.pathname.startsWith(prefix)){
      if(url.pathname.startsWith('/api/'))return fail(404,'NOT_FOUND')
      if(env.ASSETS)return env.ASSETS.fetch(request)
      return new Response('Page indisponible',{status:404})
    }
    const op=url.pathname.slice(prefix.length)
    if(!routes.has(op)||url.search)return fail(404,'NOT_FOUND')
    const post=op!=='status'
    if(request.method!==(post?'POST':'GET'))return fail(405,'INVALID_INPUT')
    const origin=request.headers.get('origin')
    if(url.origin!==site || (origin?origin!==site:post||request.headers.get('sec-fetch-site')!=='same-origin'))return fail(403,'ORIGIN_DENIED')
    const secret=env.VERCEL_AUTOMATION_BYPASS_SECRET
    if(!secret)return fail(503)
    const headers=new Headers({origin:site,accept:'application/json','x-vercel-protection-bypass':secret})
    // Signed-in sessions are keyed by STUDYX account, never by a Sites cookie.
    for(const key of ['x-studyx-workspace','x-studyx-csrf']){
      const value=request.headers.get(key)
      if(value)headers.set(key,value)
    }
    const account=request.headers.get('x-studyx-account')
    if(account?.startsWith('Bearer '))headers.set('authorization',account)
    let body
    if(post){
      if(!request.headers.get('content-type')?.startsWith('application/json'))return fail(415,'INVALID_INPUT')
      if(Number(request.headers.get('content-length'))>24000)return fail(413,'INVALID_INPUT')
      body=await request.arrayBuffer()
      if(body.byteLength>24000)return fail(413,'INVALID_INPUT')
      headers.set('content-type','application/json')
    }
    try{
      const result=await fetch(server+prefix+op,{method:request.method,headers,body,redirect:'manual'})
      if(!result.headers.get('content-type')?.includes('application/json')||result.status>=300&&result.status<400)return fail(502)
      const out=new Headers(responseHeaders)
      if(result.headers.has('retry-after'))out.set('retry-after',result.headers.get('retry-after'))
      return new Response(result.body,{status:result.status,headers:out})
    }catch{return fail(502)}
  }
}
