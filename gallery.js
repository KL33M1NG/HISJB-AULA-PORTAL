(()=>{'use strict';
const c=window.HISJB_GALLERY, g=document.getElementById('institutional-gallery');
if(!c||c.enabled!==true||!Array.isArray(c.photos)||!g)return;
const photos=c.photos.filter(p=>p&&typeof p.src==='string'&&/^assets\/galeria\/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$/.test(p.src));
if(!photos.length)return;
const byId=id=>document.getElementById(id), img=byId('gallery-photo'), prev=byId('gallery-prev'), next=byId('gallery-next'), toggle=byId('gallery-pause'), dots=byId('gallery-dots');
let index=0,timer=null,playing=c.autoplay===true&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
const interval=Number.isFinite(c.intervalMs)?Math.min(30000,Math.max(3000,c.intervalMs)):6000;
function stop(){if(timer!==null){clearInterval(timer);timer=null}}
function schedule(){stop();if(playing&&photos.length>1&&!document.hidden)timer=setInterval(()=>move(1),interval)}
function show(){const p=photos[index];img.src=p.src;img.alt=String(p.alt||'Fotografía institucional');byId('gallery-title').textContent=String(p.title||'Galería institucional');byId('gallery-counter').textContent=(index+1)+' de '+photos.length;Array.from(dots.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));toggle.textContent=playing?'Pausar':'Reproducir';toggle.setAttribute('aria-label',playing?'Pausar galería':'Reproducir galería')}
function move(d){index=(index+d+photos.length)%photos.length;show()}
photos.forEach((p,i)=>{const button=document.createElement('button');button.type='button';button.setAttribute('aria-label','Mostrar fotografía '+(i+1));button.addEventListener('click',()=>{index=i;show();schedule()});dots.append(button)});
prev.disabled=next.disabled=toggle.disabled=photos.length<2;
prev.addEventListener('click',()=>{move(-1);schedule()});next.addEventListener('click',()=>{move(1);schedule()});toggle.addEventListener('click',()=>{playing=!playing;show();schedule()});document.addEventListener('visibilitychange',schedule);
g.addEventListener('focusin',stop);g.addEventListener('focusout',schedule);g.addEventListener('mouseenter',stop);g.addEventListener('mouseleave',schedule);
g.hidden=false;show();schedule();
})();
