const el=id=>document.getElementById(id);let generation=0,token=null;
async function api(path,body){if(!/^https:\/\/[a-z0-9.-]+\.workers\.dev$/.test(window.AULA_API||''))throw Error('Portal aún no configurado');const r=await fetch(window.AULA_API+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body||{}),credentials:'omit'});const j=await r.json();if(!r.ok||j.ok===false)throw Error(j.error||'Sesión no disponible');return j}
function crearElemento(tag,text){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x}
function campo(form,label,type,max){const l=crearElemento('label',label),x=crearElemento(type==='textarea'?'textarea':'input');if(type!=='textarea')x.type=type;x.required=true;if(max)x.maxLength=max;l.append(x);form.append(l);return x}
async function cambioActividad(path,body,b,n){if(n!==generation||!token)return;b.disabled=true;try{await api(path,body);if(n!==generation)return;const r=await api('perfil');if(n!==generation)return;show(r.perfil);el('estado').textContent='Actividad '+(({crear:'guardada en borrador',publicar:'publicada',editar:'actualizada',archivar:'archivada'}[path.split('/').pop()]||'actualizada'))}catch(e){if(n===generation)el('estado').textContent=e.message+' · Actualizá antes de volver a intentar.'}finally{b.disabled=false}}
function formularioActividad(section,c){
 const n=generation,f=crearElemento('form'),h=crearElemento('h4','Crear actividad en borrador');f.className='activity-form';f.append(h);
 const titulo=campo(f,'Título','text',150),consigna=campo(f,'Consigna','textarea',2000),vencimiento=campo(f,'Vencimiento','date');
 const b=crearElemento('button','Guardar borrador');b.type='submit';f.append(b);f.onsubmit=e=>{e.preventDefault();if(!f.reportValidity())return;cambioActividad('actividades/crear',{cursoId:c.id,titulo:titulo.value,consigna:consigna.value,vencimiento:vencimiento.value},b,n)};section.append(f)
}
function entregasActividad(a,c,m,rol){
 const n=generation,btn=crearElemento('button',rol==='DOCENTE'?'Ver entregas':'Mi entrega'),box=crearElemento('div');
 btn.type='button';a.append(btn,box);const vigente=()=>n===generation&&box.isConnected;
 const args={cursoId:c.id,actividadId:m.id};
 async function cargar(){btn.disabled=true;box.replaceChildren(crearElemento('p','Cargando…'));try{const r=await api('entregas/listar',args);if(!vigente())return;box.replaceChildren(crearElemento('h4',rol==='DOCENTE'?'Listado de entregas':'Mi entrega'));
  if(!r.entregas.length&&rol==='ALUMNO'){const f=crearElemento('form');f.className='activity-form';const respuesta=campo(f,'Respuesta escrita','textarea',5000),b=crearElemento('button','Enviar entrega');b.type='submit';f.append(b);f.onsubmit=async e=>{e.preventDefault();if(!f.reportValidity()||!confirm('¿Enviar la única entrega de esta actividad?'))return;b.disabled=true;try{await api('entregas/crear',{...args,respuesta:respuesta.value,confirmacion:true});if(vigente())await cargar()}catch(e){if(vigente())el('estado').textContent=e.message}finally{b.disabled=false}};box.append(f)}
  else if(!r.entregas.length)box.append(crearElemento('p','No hay entregas.'));
  else for(const item of r.entregas){const row=crearElemento('div');row.className='activity-row';row.append(crearElemento('p',(rol==='DOCENTE'?item.alumno_id+' · ':'')+(item.estado==='REVISADA'?'Revisada':'Recibida')));const view=crearElemento('button','Ver entrega');view.type='button';view.onclick=()=>detalle(item);row.append(view);box.append(row)}
 }catch(e){if(vigente())box.replaceChildren(crearElemento('p',e.message))}finally{btn.disabled=false}}
 async function detalle(item){try{const r=await api('entregas/detalle',{...args,entregaId:item.id});if(!vigente())return;const x=r.entrega,back=crearElemento('button','Volver al listado');back.type='button';back.onclick=cargar;box.replaceChildren(back,crearElemento('h4','Respuesta'),crearElemento('p',x.respuesta));if(x.estado==='REVISADA')box.append(crearElemento('h4','Devolución docente'),crearElemento('p',x.devolucion));else if(rol==='DOCENTE'){const f=crearElemento('form'),d=campo(f,'Devolución','textarea',2000),b=crearElemento('button','Confirmar revisión');f.className='activity-form';b.type='submit';f.append(b);f.onsubmit=async e=>{e.preventDefault();if(!f.reportValidity()||!confirm('¿Publicar esta devolución?'))return;b.disabled=true;try{await api('entregas/revisar',{...args,entregaId:x.id,version:x.version,devolucion:d.value,confirmacion:true});if(vigente())await cargar()}catch(e){if(vigente())el('estado').textContent=e.message}finally{b.disabled=false}};box.append(f)}}catch(e){if(vigente())el('estado').textContent=e.message}}
 btn.onclick=cargar
}
function filaActividad(section,c,m,edicion,gestion,entregas,rol){
 const a=crearElemento('div');a.className='activity-row';a.append(crearElemento('h4',m.titulo),crearElemento('p',m.estado==='PUBLICADO'?'Publicada':'Borrador'));
 if(m.consigna)a.append(crearElemento('p',m.consigna));
 if(typeof m.vencimiento==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(m.vencimiento))a.append(crearElemento('p','Vencimiento: '+m.vencimiento.split('-').reverse().join('/')));
 if(edicion&&m.origen==='D1'&&m.estado==='BORRADOR'&&Number.isSafeInteger(m.version)){const n=generation,b=crearElemento('button','Publicar actividad');b.type='button';b.onclick=()=>{if(confirm('¿Publicar esta actividad de prueba?'))cambioActividad('actividades/publicar',{cursoId:c.id,id:m.id,version:m.version,confirmacion:true},b,n)};a.append(b)}
 if(edicion&&gestion&&m.origen==='D1'&&m.estado==='BORRADOR'&&Number.isSafeInteger(m.version)){
  const n=generation,editar=crearElemento('button','Editar borrador'),archivar=crearElemento('button','Archivar borrador');editar.type=archivar.type='button';
  editar.onclick=()=>{editar.disabled=true;const f=crearElemento('form');f.className='activity-form';const titulo=campo(f,'Título','text',150),consigna=campo(f,'Consigna','textarea',2000),vencimiento=campo(f,'Vencimiento','date');titulo.value=m.titulo;consigna.value=m.consigna;vencimiento.value=m.vencimiento;
   const guardar=crearElemento('button','Guardar cambios'),cancelar=crearElemento('button','Cancelar');guardar.type='submit';cancelar.type='button';cancelar.onclick=()=>{f.remove();editar.disabled=false};f.append(guardar,cancelar);
   f.onsubmit=e=>{e.preventDefault();if(f.reportValidity()&&confirm('¿Guardar los cambios del borrador?'))cambioActividad('actividades/editar',{cursoId:c.id,id:m.id,version:m.version,titulo:titulo.value,consigna:consigna.value,vencimiento:vencimiento.value,confirmacion:true},guardar,n)};a.append(f)
  };
  archivar.onclick=()=>{if(confirm('¿Archivar este borrador? Se conservará su registro de auditoría.'))cambioActividad('actividades/archivar',{cursoId:c.id,id:m.id,version:m.version,confirmacion:true},archivar,n)};a.append(editar,archivar)
 }
 if(entregas&&m.origen==='D1'&&m.estado==='PUBLICADO')entregasActividad(a,c,m,rol);
 section.append(a)
}
function show(p){
 if(!['DOCENTE','ALUMNO'].includes(p?.rol)||!Array.isArray(p.cursos))throw Error('Perfil no disponible');
 el('login').hidden=true;el('panel').hidden=false;el('titulo').textContent=p.rol==='DOCENTE'?'Panel docente':'Panel alumno';el('estado').textContent=p.actividadesEdicion===true?'Identidad verificada · Piloto académico':'Identidad verificada · Piloto de solo lectura';
 const root=el('cursos');root.replaceChildren();if(!p.cursos.length){root.textContent='No hay cursos asignados.';return}
 for(const c of p.cursos){
  const a=document.createElement('article'),h=document.createElement('h2'),d=document.createElement('p');h.textContent=c.titulo;d.textContent=c.descripcion;a.append(h,d);
  const grupos=[['Biblioteca',c.materiales],['Actividades',c.actividades],['Evaluaciones',c.evaluaciones]];
  for(const [titulo,items] of grupos){const section=document.createElement('section'),head=document.createElement('h3');head.textContent=titulo;section.append(head);
   const actividades=titulo==='Actividades',edicion=p.rol==='DOCENTE'&&p.actividadesEdicion===true;
   if(actividades&&edicion)formularioActividad(section,c);
   if(!Array.isArray(items)||!items.length){const empty=document.createElement('p');empty.textContent='No hay registros disponibles.';section.append(empty)}
   else for(const m of items){if(actividades){filaActividad(section,c,m,edicion,p.actividadesGestion===true,p.entregasHabilitadas===true,p.rol);continue}const line=document.createElement('p');line.textContent=m.titulo+(m.estado?' · '+m.estado:typeof m.publicado==='boolean'?' · '+(m.publicado?'Publicado':'Borrador'):'');section.append(line)}
   a.append(section)
  }
  root.append(a)
 }
}
async function start(){token=null;const n=++generation;el('panel').hidden=true;el('cursos').replaceChildren();el('login').hidden=false;el('google').replaceChildren();try{const c=await api('challenge');if(n!==generation)return;google.accounts.id.initialize({client_id:c.clientId,nonce:c.nonce,ux_mode:'popup',auto_select:false,callback:async r=>{if(n!==generation)return;try{const p=await api('login',{credential:r.credential,challenge:c.challenge});if(n===generation){token=p.token;show(p.perfil)}}catch(e){if(n===generation){await start();el('estado').textContent=e.message}}}});google.accounts.id.renderButton(el('google'),{theme:'outline',size:'large',text:'signin_with'})}catch{el('estado').textContent='No se pudo iniciar Google. Recargá la página.'}}
el('refresh').onclick=async()=>{const n=generation;try{const p=await api('perfil');if(n===generation)show(p.perfil)}catch{if(n===generation)start()}};
el('logout').onclick=async()=>{generation++;el('panel').hidden=true;el('cursos').replaceChildren();try{await api('logout',{});token=null;google.accounts.id.disableAutoSelect();await start();el('estado').textContent='Sesión cerrada'}catch{token=null;el('estado').textContent='No se confirmó el cierre en servidor. Cerrá la pestaña.'}};
start();