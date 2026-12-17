const crypto=require('node:crypto')
const file='/repos/oyarzunroblesleandro-coder/Oyarzun.System/contents/content.json'
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','private, no-store')
const {GH_CLIENT_ID:id,GH_CLIENT_SECRET:secret,SITE_ORIGIN:origin}=process.env
const deny=()=>res.status(403).send('Acceso restringido al titular.')
if(!id||!secret||origin!=='https://oyarzun-system.vercel.app'||'https://'+req.headers.host!==origin)return deny()
const url=new URL(req.url,origin), q=url.searchParams
const key=crypto.createHash('sha256').update(secret).digest()
function cookie(name,data,ttl){
const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv)
const value=Buffer.concat([iv,c.update(JSON.stringify({name,data,end:Date.now()+ttl*1000})),c.final(),c.getAuthTag()]).toString('base64url')
res.setHeader('Set-Cookie','__Host-'+name+'='+value+'; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age='+ttl)
}
function read(name){
try{
const b=Buffer.from(req.headers.cookie.split('; ').find(v=>v.startsWith('__Host-'+name+'=')).split('=')[1],'base64url')
const d=crypto.createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
d.setAuthTag(b.subarray(-16))
const obj=JSON.parse(Buffer.concat([d.update(b.subarray(12,-16)),d.final()]))
if(obj.name===name&&obj.end>Date.now())return obj.data
}catch{}
}
const redirect=to=>{res.setHeader('Location',to);res.status(303).end()}
try{
if(req.method==='POST'){
if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return deny()
if(q.has('logout')){cookie('session','',0);return res.status(204).end()}
}else if(req.method!=='GET')return deny()
const callback=origin+'/admin'
let token=read('session')
if(req.method==='GET'&&q.has('login')){
const state=crypto.randomBytes(32).toString('hex')
cookie('state',state,300)
return redirect('https://github.com/login/oauth/authorize?'+new URLSearchParams({client_id:id,state,redirect_uri:callback}))
}
const exchange=req.method==='GET'&&q.has('code')
if(exchange){
if(!q.get('state')||q.get('state')!==read('state'))return deny()
const r=await fetch('https://github.com/login/oauth/access_token',{method:'POST',redirect:'error',headers:{Accept:'application/json'},body:new URLSearchParams({client_id:id,client_secret:secret,code:q.get('code'),redirect_uri:callback})})
token=(await r.json()).access_token
}
if(exchange&&!token)return deny()
if(!token){
if(req.method==='POST'||exchange||q.has('data'))return deny()
return res.status(401).send('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><link rel=stylesheet href=/style.css><header>Oyarzun.System · Editor</header><a class=cta href="/admin?login">Ingresar con GitHub</a>')
}
const gh=(path,options={})=>fetch('https://api.github.com'+path,{...options,redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','User-Agent':'Oyarzun-System'}})
const user=await gh('/user')
if(!user.ok||(await user.json()).id!==248107007)return deny()
const repo=await gh('/repos/oyarzunroblesleandro-coder/Oyarzun.System')
if(!repo.ok)return deny()
const metadata=await repo.json()
if(metadata.id!==1500178049||metadata.owner?.id!==248107007||metadata.full_name!=='oyarzunroblesleandro-coder/Oyarzun.System'||metadata.default_branch!=='main'||metadata.permissions?.push!==true)return deny()
if(exchange){cookie('session',token,3600);return redirect('/admin')}
if(req.method==='GET'){
if(q.has('data')){
const r=await gh(file)
if(!r.ok)return deny()
const {sha,content}=await r.json()
return res.json({sha,...JSON.parse(Buffer.from(content,'base64'))})
}
return res.send(`<!doctype html><html lang=es><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Editor privado</title><link rel=stylesheet href=/style.css><form><h2>Oyarzun.System</h2><p>Editor privado</p><br><label>Nombre<input required maxlength=60 id=person></label><label>Especialidad<input required maxlength=100 id=role></label><label>Sobre mí<textarea id=bio maxlength=600></textarea></label><label>Proyectos · uno por línea<textarea required id=list></textarea></label><label>Foto · JPEG, PNG o WebP hasta 4 MB<input type=file accept="image/jpeg,image/png,image/webp" id=pick></label><img alt="Vista previa"><button type=button id=resetPic>Restaurar órbita</button><button id=publish disabled>Publicar</button><button type=button id=exit>Salir</button><p role=status>El borrador se pierde al salir. Lo publicado queda en el historial público de GitHub.</p></form><script src=/edit.js></script></html>`)
}
const {sha,name,role,about,projects,photo}=req.body||{}
const valid=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n
if(!/^[a-f0-9]{40}$/.test(sha)||!valid(name,60)||!valid(role,100)||typeof about!=='string'||about.length>600||!Array.isArray(projects)||!projects.length||projects.length>12||!projects.every(s=>valid(s,80))||typeof photo!=='string'||photo.length>720000||photo&&(!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(photo)||Buffer.from(photo.split(',')[1],'base64').readUInt16BE(Buffer.from(photo.split(',')[1],'base64').length-2)!==0xffd9))return res.status(400).end()
const content=Buffer.from(JSON.stringify({name,role,about,projects,photo})).toString('base64')
const result=await gh(file,{method:'PUT',body:JSON.stringify({message:'Publicar portafolio',sha,content,branch:'main'})})
if(!result.ok)return res.status(result.status===409?409:403).end()
res.json({sha:(await result.json()).content.sha})
}catch{return res.status(502).send('No se pudo completar la operación.')}
}
