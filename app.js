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
  const grupos=[['Biblioteca',c.materiales],['Actividades',c.actividades],['Evaluaciones',c.evaluaciones],...(p.calificacionesHabilitadas===true?[['Calificaciones',[]]]:[]),...(p.asistenciaHabilitada===true?[['Asistencia',[]]]:[])];
  for(const [titulo,items] of grupos){const section=document.createElement('section'),head=document.createElement('h3');head.textContent=titulo;section.append(head);
   const actividades=titulo==='Actividades',edicion=p.rol==='DOCENTE'&&p.actividadesEdicion===true;
   if(titulo==='Evaluaciones'&&p.evaluacionesHabilitadas===true){renderEvaluaciones(section,c,p);a.append(section);continue}
   if(titulo==='Calificaciones'){renderCalificaciones(section,c,p);a.append(section);continue}
   if(titulo==='Asistencia'){renderAsistencia(section,c,p);a.append(section);continue}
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
// Evaluaciones V8.6: interfaz del piloto. La autorización y el cálculo final son del servidor.
function renderEvaluaciones(section,c,p){
 const n=generation,docente=p.rol==='DOCENTE',box=crearElemento('div'),menu=crearElemento('div');section.append(menu,box);
 const vigente=()=>n===generation&&box.isConnected;
 const button=(parent,label,fn)=>{const b=crearElemento('button',label);b.type='button';b.onclick=fn;parent.append(b);return b};
 const message=s=>{if(vigente())el('estado').textContent=s};
 const call=(path,args={})=>api('evaluaciones/'+path,{cursoId:c.id,...args});
 const reload=async()=>{const r=await api('perfil');if(vigente())show(r.perfil)};
 const guard=fn=>async ev=>{const b=ev?.currentTarget;if(b)b.disabled=true;try{await fn(ev)}catch(e){message(e.message)}finally{if(b)b.disabled=false}};
 const heading=t=>box.replaceChildren(crearElemento('h4',t));
 const evaluaciones=Array.isArray(c.evaluaciones)?c.evaluaciones:[];
 function lista(){heading(docente?'Mis evaluaciones':'Evaluaciones disponibles');if(!evaluaciones.length)box.append(crearElemento('p','No hay evaluaciones.'));for(const e of evaluaciones){const row=crearElemento('div');row.className='activity-row';row.append(crearElemento('h4',e.titulo),crearElemento('p',e.estado==='PUBLICADO'?'Publicada':'Borrador'));if(e.instrucciones)row.append(crearElemento('p',e.instrucciones));if(e.apertura)row.append(crearElemento('p','Apertura: '+new Date(e.apertura).toLocaleString('es-AR')+' · Cierre: '+new Date(e.cierre).toLocaleString('es-AR')));box.append(row);
  if(e.origen!=='D1'){row.append(crearElemento('p','Material de demostración · solo lectura'));continue}
  if(docente&&e.estado==='BORRADOR')button(row,'Publicar evaluación',guard(async()=>{if(!confirm('¿Publicar esta evaluación de prueba? Las preguntas quedarán fijas.'))return;await call('publicar',{evaluacionId:e.id,version:e.version,confirmacion:true});await reload()}));
  button(row,docente?'Ver preguntas':'Abrir evaluación',guard(()=>detalle(e)));
 }}
 function select(parent,label,options){const l=crearElemento('label',label),s=crearElemento('select');s.required=true;s.append(crearElemento('option','Seleccionar…'));s.options[0].value='';options.forEach((label,j)=>{const o=crearElemento('option',label);o.value=String(j);s.append(o)});l.append(s);parent.append(l);return s}
 function crear(){heading('Crear evaluación desde plantilla');const f=crearElemento('form');f.className='activity-form';const titulo=campo(f,'Título','text',150),instrucciones=campo(f,'Instrucciones','textarea',1000),apertura=campo(f,'Apertura','datetime-local'),cierre=campo(f,'Cierre','datetime-local');box.append(f);const preguntas=crearElemento('div'),controles=crearElemento('div'),items=[];f.append(preguntas,controles);
  function agregar(tipo){if(items.length>=20){message('Máximo 20 preguntas');return}const row=crearElemento('section');row.append(crearElemento('h4',tipo.replaceAll('_',' ')));const enunciado=campo(row,'Enunciado','textarea',500),puntaje=campo(row,'Puntaje','number');puntaje.min='1';puntaje.max='100';puntaje.step='1';puntaje.value='1';let extra;
   if(tipo==='ABIERTA'){const criterio=campo(row,'Criterio de corrección','textarea',500);extra=()=>({criterio:criterio.value})}
   if(tipo==='VERDADERO_FALSO'){const respuesta=select(row,'Respuesta correcta',['Verdadero','Falso']);extra=()=>({respuesta:respuesta.value==='0'})}
   if(tipo==='OPCION_MULTIPLE'){const opciones=['A','B','C'].map(x=>campo(row,'Opción '+x,'text',200)),respuesta=select(row,'Respuesta correcta',['A','B','C']);extra=()=>({opciones:opciones.map(x=>x.value),respuesta:Number(respuesta.value)})}
   const item=()=>({tipo,enunciado:enunciado.value,puntaje:Number(puntaje.value),...extra()});items.push(item);button(row,'Quitar pregunta',()=>{const j=items.indexOf(item);if(j>=0)items.splice(j,1);row.remove()});preguntas.append(row)
  }
  button(controles,'+ Opción múltiple',()=>agregar('OPCION_MULTIPLE'));button(controles,'+ Verdadero / falso',()=>agregar('VERDADERO_FALSO'));button(controles,'+ Abierta',()=>agregar('ABIERTA'));agregar('OPCION_MULTIPLE');const submit=crearElemento('button','Guardar evaluación en borrador');submit.type='submit';f.append(submit);
  f.onsubmit=async ev=>{ev.preventDefault();if(!f.reportValidity()||!items.length)return;submit.disabled=true;try{await call('crear',{titulo:titulo.value,instrucciones:instrucciones.value,apertura:new Date(apertura.value).toISOString(),cierre:new Date(cierre.value).toISOString(),preguntas:items.map(fn=>fn())});await reload()}catch(e){message(e.message)}finally{submit.disabled=false}}
 }
 function mostrarPregunta(parent,q,j,rs,correcta){const card=crearElemento('section');card.append(crearElemento('h4',`${j+1}. ${q.enunciado} (${q.puntaje} pts)`));if(rs!==undefined)card.append(crearElemento('p','Respuesta: '+(q.tipo==='OPCION_MULTIPLE'?q.opciones[rs]:q.tipo==='VERDADERO_FALSO'?(rs?'Verdadero':'Falso'):rs)));if(correcta){if(q.tipo==='ABIERTA')card.append(crearElemento('p','Criterio: '+q.criterio));else card.append(crearElemento('p','Correcta: '+(q.tipo==='OPCION_MULTIPLE'?q.opciones[q.respuesta]:q.respuesta?'Verdadero':'Falso')))}parent.append(card);return card}
 async function detalle(e){const r=await call('detalle',{evaluacionId:e.id});if(!vigente())return;const x=r.evaluacion;heading(x.titulo);button(box,'Volver a evaluaciones',lista);box.append(crearElemento('p',x.instrucciones));if(docente){x.preguntas.forEach((q,j)=>mostrarPregunta(box,q,j,undefined,true));return}if(x.intento){box.append(crearElemento('p',x.intento.estado==='CORREGIDA'?'Corregida':'Pendiente de revisión'));button(box,'Ver mi evaluación',guard(()=>verIntento(e,x.intento.id)));return}if(!x.preguntas.length){box.append(crearElemento('p','Evaluación fuera del período habilitado.'));return}const f=crearElemento('form');f.className='activity-form';const respuestas=x.preguntas.map((q,j)=>{const card=mostrarPregunta(f,q,j);if(q.tipo==='ABIERTA'){const input=campo(card,'Respuesta','textarea',1000);return ()=>input.value}const s=select(card,'Respuesta',q.tipo==='OPCION_MULTIPLE'?q.opciones:['Verdadero','Falso']);return ()=>q.tipo==='OPCION_MULTIPLE'?Number(s.value):s.value==='0'});const submit=crearElemento('button','Enviar evaluación');submit.type='submit';f.append(submit);box.append(f);f.onsubmit=async ev=>{ev.preventDefault();if(!f.reportValidity()||!confirm('¿Enviar tu único intento de evaluación?'))return;submit.disabled=true;try{await call('enviar',{evaluacionId:e.id,respuestas:respuestas.map(fn=>fn()),confirmacion:true});await detalle(e)}catch(e){message(e.message)}finally{submit.disabled=false}}}
 async function bandeja(){heading('Corregir y calificar');const disponibles=evaluaciones.filter(e=>e.origen==='D1'&&e.estado==='PUBLICADO');if(!disponibles.length){box.append(crearElemento('p','No hay evaluaciones publicadas.'));return}const s=select(box,'Evaluación',disponibles.map(e=>e.titulo)),result=crearElemento('div');box.append(result);s.onchange=async()=>{const e=disponibles[Number(s.value)];if(s.value==='')return result.replaceChildren();const elegido=s.value;try{const r=await call('intentos',{evaluacionId:e.id});if(!vigente()||elegido!==s.value||!result.isConnected)return;result.replaceChildren(crearElemento('p',`${r.intentos.length} entregas · ${r.intentos.filter(i=>i.estado==='PENDIENTE_REVISION').length} pendientes · ${r.intentos.filter(i=>i.estado==='CORREGIDA').length} corregidas`));for(const i of r.intentos){const row=crearElemento('section');row.append(crearElemento('p',`${i.alumno_id} · ${new Date(i.fecha).toLocaleString('es-AR')} · ${i.estado==='CORREGIDA'?'Corregida · Nota: '+i.nota:'Pendiente de revisión'}`));button(row,i.estado==='CORREGIDA'?'Ver corrección':'Corregir evaluación',guard(()=>verIntento(e,i.id)));result.append(row)}}catch(e){message(e.message)}}}
 async function verIntento(e,id){const r=await call('intento',{evaluacionId:e.id,intentoId:id});if(!vigente())return;const x=r.intento;heading(e.titulo);button(box,docente?'Volver al listado':'Volver a evaluaciones',docente?bandeja:lista);if(x.estado==='CORREGIDA')box.append(crearElemento('p',`Nota: ${x.nota}/10 · Puntaje: ${x.puntaje}/${x.maximo}`));else box.append(crearElemento('p','Pendiente de revisión'));const f=crearElemento('form');f.className='activity-form';const revisiones=[];x.preguntas.forEach((q,j)=>{const card=mostrarPregunta(f,q,j,x.respuestas[j],docente);if(q.tipo!=='ABIERTA')return;if(x.estado==='CORREGIDA'){const rr=x.revision?.find(r=>r.indice===j);if(rr)card.append(crearElemento('p',`Puntaje: ${rr.puntaje}/${q.puntaje}`),crearElemento('p','Devolución: '+rr.devolucion));return}if(docente){const puntaje=campo(card,'Puntaje asignado','number');puntaje.min='0';puntaje.max=String(q.puntaje);puntaje.step='0.1';const devolucion=campo(card,'Devolución','textarea',1000);revisiones.push(()=>({indice:j,puntaje:Number(puntaje.value),devolucion:devolucion.value}))}});box.append(f);if(docente&&x.estado!=='CORREGIDA'){f.append(crearElemento('p',`Puntaje automático: ${x.puntaje}/${x.maximo}`));const b=crearElemento('button','Confirmar nota y publicar');b.type='submit';f.append(b);f.onsubmit=async ev=>{ev.preventDefault();if(!f.reportValidity()||!confirm('¿Confirmar y publicar la nota de esta evaluación ficticia?'))return;b.disabled=true;try{await call('corregir',{evaluacionId:e.id,intentoId:id,version:x.version,revision:revisiones.map(fn=>fn()),confirmacion:true});await verIntento(e,id)}catch(e){message(e.message)}finally{b.disabled=false}}}}
 if(docente){button(menu,'Mis evaluaciones',lista);button(menu,'Crear evaluación',crear);button(menu,'Corregir y calificar',bandeja)}lista();
}

// Libro de calificaciones V8.6 (consulta y exportación autorizada, sin escritura).
function celdaCsvCalificaciones(value){
 let s=String(value??'');if(typeof value==='string'&&/^[\s\uFEFF]*[=+\-@\t\r\n]/.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
function csvCalificaciones(registros){
 const rows=[['Alumno','Evaluación','Estado','Fecha de entrega','Fecha de calificación','Nota / 10','Puntaje','Máximo'],...registros.map(r=>[r.alumnoId,r.evaluacion,r.estado,r.fechaEntrega,r.fechaCalificacion,r.nota,r.puntaje,r.maximo])];
 return '\uFEFF'+rows.map(row=>row.map(celdaCsvCalificaciones).join(';')).join('\r\n');
}
function renderCalificaciones(section,c,p){
 const n=generation,docente=p.rol==='DOCENTE',box=crearElemento('div'),button=crearElemento('button',docente?'Ver libro de calificaciones':'Ver mis calificaciones');button.type='button';section.append(button,box);
 const vigente=()=>n===generation&&box.isConnected;
 const estado=s=>({CALIFICADA:'Calificada',PENDIENTE_REVISION:'Pendiente de revisión',NO_ABIERTA:'Aún no disponible',SIN_ENTREGA:'Sin entrega',SIN_ENTREGA_VENCIDA:'Sin entrega · cerrada',SIN_EVALUACIONES:'Sin evaluaciones',CALIFICACIONES_COMPLETAS:'Calificaciones completas',EN_CURSO:'En curso'}[s]||s);
 const fecha=s=>s?new Date(s).toLocaleString('es-AR',{timeZone:'America/Argentina/Catamarca'}):'—';
 const nota=x=>x===null?'—':String(x).replace('.',',');
 function tabla(parent,head,rows){const wrap=crearElemento('div');wrap.style.overflowX='auto';const t=crearElemento('table'),thead=crearElemento('thead'),body=crearElemento('tbody'),h=crearElemento('tr');head.forEach(v=>{const x=crearElemento('th',v);x.scope='col';h.append(x)});thead.append(h);rows.forEach(row=>{const tr=crearElemento('tr');row.forEach(v=>tr.append(crearElemento('td',v)));body.append(tr)});t.append(thead,body);wrap.append(t);parent.append(wrap)}
 button.onclick=async()=>{button.disabled=true;box.replaceChildren(crearElemento('p','Consultando calificaciones…'));try{
  const r=await api('calificaciones/listar',{cursoId:c.id});if(!vigente())return;box.replaceChildren(crearElemento('h4',docente?'Resumen por alumno':'Mi historial académico'),crearElemento('p',r.criterioPromedio));
  if(!r.resumen.length){box.append(crearElemento('p','No hay alumnos habilitados.'));return}
  tabla(box,[...(docente?['Alumno']:[]),'Calificadas','Pendientes','Sin entrega','Por abrir','Promedio / 10','Estado'],r.resumen.map(x=>[...(docente?[x.alumnoId]:[]),`${x.calificadas}/${x.total}`,String(x.pendientes),String(x.sinEntrega),String(x.noAbiertas),nota(x.promedio),estado(x.estado)]));
  const controls=crearElemento('div'),detalle=crearElemento('div');box.append(controls,detalle);let filtered=r.registros;
  let filtro;if(docente){const label=crearElemento('label','Filtrar por alumno'),s=crearElemento('select');const all=crearElemento('option','Todos los alumnos');all.value='';s.append(all);r.resumen.forEach(x=>{const o=crearElemento('option',x.alumnoId);o.value=x.alumnoId;s.append(o)});label.append(s);controls.append(label);filtro=s}
  const exportar=crearElemento('button','Exportar CSV para Excel');exportar.type='button';controls.append(exportar);
  function render(){filtered=filtro?.value?r.registros.filter(x=>x.alumnoId===filtro.value):r.registros;detalle.replaceChildren(crearElemento('h4','Historial de evaluaciones'));exportar.disabled=!filtered.length;if(!filtered.length){detalle.append(crearElemento('p','No hay evaluaciones publicadas.'));return}tabla(detalle,[...(docente?['Alumno']:[]),'Evaluación','Estado','Entrega','Calificación','Nota / 10'],filtered.map(x=>[...(docente?[x.alumnoId]:[]),x.evaluacion,estado(x.estado),fecha(x.fechaEntrega),fecha(x.fechaCalificacion),nota(x.nota)]))}
  if(filtro)filtro.onchange=render;exportar.onclick=()=>{if(!vigente()||!filtered.length)return;const blob=new Blob([csvCalificaciones(filtered)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=crearElemento('a');a.download='HISJB-Calificaciones-Piloto.csv';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};render();
 }catch(e){if(vigente())box.replaceChildren(crearElemento('p',e.message))}finally{button.disabled=false}};
}

function renderAsistencia(section,c,p){
 const n=generation,docente=p.rol==='DOCENTE',root=crearElemento('div'),menu=crearElemento('div'),box=crearElemento('div');root.append(menu,box);section.append(root);
 const vigente=()=>n===generation&&root.isConnected;
 const call=(path,args={})=>api('asistencia/'+path,{cursoId:c.id,...args});
 const label=s=>({PRESENTE:'Presente',AUSENTE:'Ausente',TARDANZA:'Tardanza',JUSTIFICADO:'Justificado'}[s]||s);
 const date=s=>s.split('-').reverse().join('/');
 const estados=['PRESENTE','AUSENTE','TARDANZA','JUSTIFICADO'];
 const btn=(parent,t,fn)=>{const b=crearElemento('button',t);b.type='button';b.onclick=fn;parent.append(b);return b};
 const status=s=>{if(vigente())el('estado').textContent=s};
 let datos=null,seq=0;
 async function cargar(t){const k=++seq;box.replaceChildren(crearElemento('p','Consultando asistencia…'));try{const r=await call('listar');if(!vigente()||k!==seq)return;datos=r;if(t==='crear')formulario();else historial()}catch(e){if(vigente()&&k===seq)box.replaceChildren(crearElemento('p',e.message))}}
 function tabla(parent,heads,rows){const wrap=crearElemento('div');wrap.style.overflowX='auto';const t=crearElemento('table'),th=crearElemento('thead'),tb=crearElemento('tbody'),tr=crearElemento('tr');heads.forEach(x=>{const h=crearElemento('th',x);h.scope='col';tr.append(h)});th.append(tr);rows.forEach(row=>{const tr=crearElemento('tr');row.forEach(x=>tr.append(crearElemento('td',String(x))));tb.append(tr)});t.append(th,tb);wrap.append(t);parent.append(wrap)}
 function historial(){box.replaceChildren(crearElemento('h4',docente?'Registro y resumen de asistencia':'Mi historial de asistencia'),crearElemento('p','El porcentaje muestra presentes sobre encuentros registrados; no determina aprobación. Tardanzas y justificaciones se informan por separado.'));
  if(!datos.resumen.length){box.append(crearElemento('p','No hay alumnos habilitados.'));return}
  tabla(box,[...(docente?['Alumno']:[]),'Encuentros','Presentes','Ausentes','Tardanzas','Justificados','Presentes (%)'],datos.resumen.map(x=>[...(docente?[x.alumnoId]:[]),x.total,x.conteo.PRESENTE,x.conteo.AUSENTE,x.conteo.TARDANZA,x.conteo.JUSTIFICADO,x.porcentajePresentes??'—']));
  box.append(crearElemento('h4','Encuentros registrados'));if(!datos.encuentros.length){box.append(crearElemento('p','Todavía no hay registros de asistencia.'));return}
  for(const e of datos.encuentros){const card=crearElemento('section');card.append(crearElemento('h4',e.titulo+' · '+date(e.fecha)));tabla(card,[...(docente?['Alumno']:[]),'Estado'],e.registros.map(r=>[...(docente?[r.alumnoId]:[]),label(r.estado)]));if(docente&&datos.alumnos.length===e.registros.length&&datos.alumnos.length>0)btn(card,'Corregir asistencia',()=>formulario(e));box.append(card)}
 }
 function formulario(e){box.replaceChildren(crearElemento('h4',e?'Corregir asistencia':'Registrar encuentro'));if(!datos.alumnos.length){box.append(crearElemento('p','No hay alumnos habilitados.'));return}const f=crearElemento('form');f.className='activity-form';box.append(f);let titulo,fecha;if(e){f.append(crearElemento('p',e.titulo+' · '+date(e.fecha)))}else{titulo=campo(f,'Título del encuentro','text',120);fecha=campo(f,'Fecha','date');fecha.max=new Date(Date.now()-10800000).toISOString().slice(0,10);fecha.value=fecha.max}
  const controles=datos.alumnos.map(id=>{const card=crearElemento('label',id),s=crearElemento('select'),vac=crearElemento('option','Seleccionar estado…');vac.value='';s.required=true;s.append(vac);for(const st of estados){const o=crearElemento('option',label(st));o.value=st;s.append(o)}if(e)s.value=e.registros.find(r=>r.alumnoId===id)?.estado||'';card.append(s);f.append(card);return {id,s}});
  const submit=crearElemento('button',e?'Guardar corrección':'Guardar asistencia');submit.type='submit';f.append(submit);btn(f,'Cancelar',historial);f.onsubmit=async ev=>{ev.preventDefault();if(!f.reportValidity()||!confirm(e?'¿Confirmar corrección del registro de prueba?':'¿Registrar la asistencia de este encuentro de prueba?'))return;submit.disabled=true;try{const registros=controles.map(x=>({alumnoId:x.id,estado:x.s.value}));await call(e?'corregir':'crear',{...(e?{id:e.id,version:e.version}:{titulo:titulo.value,fecha:fecha.value}),registros,confirmacion:true});if(vigente()){status('Asistencia registrada');await cargar('historial')}}catch(err){status(err.message)}finally{submit.disabled=false}};
 }
 btn(menu,docente?'Ver registro de asistencia':'Ver mi asistencia',()=>cargar('historial'));if(docente)btn(menu,'Registrar encuentro',()=>cargar('crear'));
}

start();