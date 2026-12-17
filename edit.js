const el=id=>document.getElementById(id),statusLine=document.querySelector('[role=status]'),preview=document.querySelector('img'),submit=el('publish')
let sha,photo=''
function show(value){photo=value;preview.src=value||'/orbit.svg'}
const post=(body,url='/admin')=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
fetch('/admin?data').then(r=>r.json()).then(d=>{
sha=d.sha;el('person').value=d.name;el('role').value=d.role;el('bio').value=d.about;el('list').value=d.projects.join('\n');show(d.photo);submit.disabled=false
}).catch(()=>statusLine.textContent='No se pudo cargar. Vuelve a ingresar.')
el('resetPic').onclick=()=>{show('');el('pick').value='';statusLine.textContent='Órbita en borrador.'}
el('exit').onclick=async()=>{if((await post({},'/admin?logout')).ok)location.replace('/')}
el('pick').onchange=async e=>{
const f=e.target.files[0];if(!f)return
submit.disabled=el('resetPic').disabled=e.target.disabled=true
try{
if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>4000000)throw Error()
const b=await createImageBitmap(f),canvas=document.createElement('canvas'),s=Math.min(1,960/Math.max(b.width,b.height))
canvas.width=b.width*s;canvas.height=b.height*s
canvas.getContext('2d').drawImage(b,0,0,canvas.width,canvas.height);b.close()
const data=canvas.toDataURL('image/jpeg',.83)
if(data.length>720000||!data.startsWith('data:image/jpeg'))throw Error()
show(data);statusLine.textContent='Vista previa privada. Pulsa Publicar para compartir.'
}catch{e.target.value='';statusLine.textContent='Imagen inválida o demasiado grande.'}
finally{e.target.disabled=el('resetPic').disabled=false;submit.disabled=!sha}
}
document.querySelector('form').onsubmit=async e=>{
e.preventDefault();if(submit.disabled||!confirm('¿Publicar estos cambios en el sitio y el historial público de GitHub?'))return
submit.disabled=true
try{
const r=await post({sha,photo,name:el('person').value,role:el('role').value,about:el('bio').value,projects:el('list').value.split('\n').map(s=>s.trim()).filter(Boolean)})
if(!r.ok)throw Error()
sha=(await r.json()).sha;statusLine.textContent='Guardado en GitHub. Vercel actualizará la portada en unos minutos.'
}catch{statusLine.textContent='No se confirmó la publicación. Revisa la sesión y el contenido antes de reintentar.'}
finally{submit.disabled=false}
}