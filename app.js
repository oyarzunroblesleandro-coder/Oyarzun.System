const $=s=>document.querySelector(s)
const menuBtn=$('#menu'),navBar=$('nav'),modal=$('dialog')
menuBtn.onclick=()=>menuBtn.setAttribute('aria-expanded',navBar.classList.toggle('open'))
navBar.onclick=()=>{navBar.classList.remove('open');menuBtn.setAttribute('aria-expanded',false)}
$('dialog button').onclick=()=>modal.close()
function render(d){
$('h1 span').textContent=d.name
$('#sobre p').textContent=d.role
$('#sobre p+p').textContent=d.about
$('#sobre p+p').hidden=!d.about
if(d.photo){$('img').src=d.photo;$('img').className='photo';$('img').alt=d.name}
$('#cards').replaceChildren(...d.projects.map(name=>{
const card=document.createElement('article'),b=document.createElement('button'),label=document.createElement('small')
b.textContent=name;label.textContent='Demo　⟶';b.append(label);card.append(b)
b.onclick=()=>{$('dialog h2').textContent=name;modal.showModal()}
return card}))
}
render({"name":"Leandro Oyarzún","role":"Desarrollo web y automatización","about":"","projects":["Donde Lea","ALIBI: Zero Trust"],"photo":""})
fetch('/content.json',{cache:'no-store'}).then(r=>r.json()).then(render)