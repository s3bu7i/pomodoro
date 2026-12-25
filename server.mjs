import http from 'node:http'
import https from 'node:https'
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync,statSync} from 'node:fs'
import {brotliCompressSync,gzipSync,constants as zlibConst} from 'node:zlib'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root=path.dirname(fileURLToPath(import.meta.url))
const storage=path.resolve(process.env.FOKUS_DATA||path.join(root,'private'))
mkdirSync(storage,{recursive:true,mode:0o700})
const keyfile=path.join(storage,'device.key'),file=path.join(storage,'vault.json')
if(!existsSync(keyfile))writeFileSync(keyfile,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'})
const key=readFileSync(keyfile,'utf8').trim()
if(!/^[0-9a-f]{64}$/.test(key))throw Error('device.key')
if(process.argv[2]==='key'){console.log(key);process.exit()}
const token=Buffer.from('Bearer '+createHash('sha256').update('Fokus/auth/'+key).digest('hex'))
const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||4317)
const tls=process.env.TLS_CERT&&process.env.TLS_KEY
if(!tls&&!['localhost','127.0.0.1','::1'].includes(host))throw Error('Use TLS or a localhost reverse proxy')
const mime={'/':'text/html; charset=utf-8','/index.html':'text/html; charset=utf-8','/sw.js':'text/javascript; charset=utf-8','/app.webmanifest':'application/manifest+json','/icon192.png':'image/png','/icon512.png':'image/png'}
const assets=new Map()
for(const [route,type] of Object.entries(mime)){
 const raw=readFileSync(path.join(root,'public',route==='/'?'index.html':route.slice(1)))
 const compressible=!type.startsWith('image/')
 const etag='"'+createHash('sha256').update(raw).digest('base64url').slice(0,16)+'"'
 const cacheControl=type.startsWith('image/')?'public, max-age=86400':'no-cache'
 const br=compressible?brotliCompressSync(raw,{params:{[zlibConst.BROTLI_PARAM_QUALITY]:6}}):null
 const gz=compressible?gzipSync(raw,{level:9}):null
 assets.set(route,{type,raw,br,gz,etag,cacheControl,compressible})
}
const accepts=(header,enc)=>{
 const m=new RegExp('(?:^|,)\\s*'+enc+'\\s*(?:;\\s*q\\s*=\\s*([0-9.]+))?','i').exec(header||'')
 return !!m&&(m[1]===undefined||Number(m[1])>0)
}
const matchEtag=(header,etag)=>!!header&&header.split(',').some(t=>{const s=t.trim().replace(/^W\//,'');return s==='*'||s===etag||s===etag.slice(1,-1)})
let vaultCache=null
const read=()=>{
 if(!existsSync(file)){vaultCache=null;return {rev:0,payload:null}}
 const st=statSync(file)
 if(vaultCache&&vaultCache.ino===st.ino&&vaultCache.mtimeMs===st.mtimeMs&&vaultCache.size===st.size)return vaultCache.data
 const data=JSON.parse(readFileSync(file,'utf8'))
 vaultCache={ino:st.ino,mtimeMs:st.mtimeMs,size:st.size,data}
 return data
}
async function serve(req,res){
 const send=(n,obj,extra={})=>{const body=Buffer.from(JSON.stringify(obj));res.writeHead(n,{'Content-Type':'application/json','Content-Length':body.length,'Cache-Control':'no-store',...extra});res.end(body)}
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
 try{
 const parsed=new URL(req.url,'http://localhost'),url=parsed.pathname
 if(url==='/api/vault'){
  res.setHeader('Cache-Control','no-store')
  const supplied=Buffer.from(req.headers.authorization||'')
  if(supplied.length!==token.length||!timingSafeEqual(supplied,token))return send(401,{})
  if(req.method==='GET'){
   const cur=read(),etag='"'+cur.rev+'"'
   if(matchEtag(req.headers['if-none-match'],etag)){res.writeHead(304,{'ETag':etag,'Cache-Control':'no-store'});return res.end()}
   const since=parsed.searchParams.get('since')
   if(since!==null&&since===String(cur.rev))return send(200,{rev:cur.rev,unchanged:true},{'ETag':etag})
   return send(200,cur,{'ETag':etag})
  }
  if(req.method!=='PUT')return send(405,{})
  let n=0,parts=[]
  for await(const part of req){n+=part.length;if(n>7000000)return send(413,{});parts.push(part)}
  let payload;try{payload=JSON.parse(Buffer.concat(parts).toString())}catch{return send(400,{})}
  if(payload?.sealed!==1||typeof payload.iv!=='string'||payload.iv.length!==16||typeof payload.data!=='string'||payload.data.length<24)return send(422,{})
  const prev=read()
  if(req.headers['if-match']!==String(prev.rev))return send(409,{})
  const rev=prev.rev+1,next={rev,payload}
  if(prev.rev)writeFileSync(file+'.previous',JSON.stringify(prev),{mode:0o600})
  writeFileSync(file+'.partial',JSON.stringify(next),{mode:0o600});renameSync(file+'.partial',file)
  const st=statSync(file);vaultCache={ino:st.ino,mtimeMs:st.mtimeMs,size:st.size,data:next}
  return send(200,{rev},{'ETag':'"'+rev+'"'})
 }
 const asset=assets.get(url)
 if(!asset||!['GET','HEAD'].includes(req.method))return send(404,{})
 const baseHeaders={'ETag':asset.etag,'Cache-Control':asset.cacheControl}
 if(asset.compressible)baseHeaders['Vary']='Accept-Encoding'
 if(matchEtag(req.headers['if-none-match'],asset.etag)){res.writeHead(304,baseHeaders);return res.end()}
 const ae=req.headers['accept-encoding']||''
 let body=asset.raw,encoding=''
 if(asset.br&&accepts(ae,'br')){body=asset.br;encoding='br'}
 else if(asset.gz&&accepts(ae,'gzip')){body=asset.gz;encoding='gzip'}
 const headers={...baseHeaders,'Content-Type':asset.type,'Content-Length':body.length}
 if(encoding)headers['Content-Encoding']=encoding
 res.writeHead(200,headers)
 res.end(req.method==='HEAD'?undefined:body)
 }catch{if(!res.headersSent)send(500,{})}
}
const listener=tls?https.createServer({cert:readFileSync(process.env.TLS_CERT),key:readFileSync(process.env.TLS_KEY)},serve):http.createServer(serve)
listener.listen(port,host,()=>console.log((tls?'https':'http')+'://'+host+':'+listener.address().port+'/'))
