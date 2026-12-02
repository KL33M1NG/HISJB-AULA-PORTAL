// Generación local del PDF de prueba. No envía datos ni códigos a terceros.
function construirCertificadoPdfDemo(r,qrFactory){
 if(!r||!/^[a-f0-9]{64}$/.test(r.codigo)||!/^DEMO-[a-f0-9-]{36}$/.test(r.id)||r.estado!=='EMITIDO')throw Error('Certificado de prueba no disponible');
 const url='https://aula-hisjb.pages.dev/#certificado-demo='+r.codigo;
 const qr=qrFactory(0,'M');qr.addData(url,'Byte');qr.make();const n=qr.getModuleCount();
 const cmds=[],num=x=>Number(x.toFixed(3)).toString(),rgb=a=>a.join(' '),dark=[0.063,0.16,0.26],blue=[0.11,0.32,0.46],gold=[0.72,0.55,0.31],red=[0.55,0.075,0.15];
 const rect=(x,y,w,h,color)=>cmds.push(`${rgb(color)} rg ${[x,y,w,h].map(num).join(' ')} re f`);
 const border=(x,y,w,h,color,width=1)=>cmds.push(`${rgb(color)} RG ${width} w ${[x,y,w,h].map(num).join(' ')} re S`);
 const hex=s=>Array.from(String(s).replace(/[\r\n\t]/g,' '),ch=>{const i=ch.codePointAt(0);return (i>=32&&i<=255?i:63).toString(16).padStart(2,'0')}).join('');
 const txt=(s,x,y,size=12,bold=false,color=dark)=>cmds.push(`BT /${bold?'F2':'F1'} ${size} Tf ${rgb(color)} rg 1 0 0 1 ${num(x)} ${num(y)} Tm <${hex(s)}> Tj ET`);
 const wrap=(s,max)=>{const words=String(s).split(/\s+/),out=[];let line='';for(const w of words){if(line&&line.length+w.length+1>max){out.push(line);line=''}if(w.length>max){for(let j=0;j<w.length;j+=max){if(line){out.push(line);line=''}out.push(w.slice(j,j+max))}}else line+=(line?' ':'')+w;}if(line)out.push(line);return out};
 rect(0,0,842,595,[1,1,1]);rect(22,22,798,551,[0.96,0.97,0.98]);border(22,22,798,551,dark,2);border(31,31,780,533,gold,0.9);rect(32,478,778,85,dark);
 txt('AULA VIRTUAL HISJB',53,530,22,true,[1,1,1]);txt('Hospital Interzonal San Juan Bautista',53,507,13,false,[0.9,0.94,0.97]);txt('Comité de Docencia e Investigación',53,490,11,false,[0.9,0.94,0.97]);
 rect(50,433,742,31,[0.99,0.92,0.93]);border(50,433,742,31,red,1);txt('MODELO FICTICIO - SIN VALIDEZ ACADÉMICA',66,443,15,true,red);
 txt('CERTIFICADO DE DEMOSTRACIÓN',50,389,26,true,dark);txt('Registro de prueba del Aula Virtual HISJB',52,363,14,false,blue);
 txt('Curso académico',52,326,11,true,blue);const lines=wrap(r.curso,46).slice(0,3);lines.forEach((l,j)=>txt(l,52,302-j*21,18,true,dark));
 txt('Identificador ficticio: '+String(r.alumno_id).slice(0,55),52,220,12,false,dark);txt('Número: '+r.id,52,198,11,false,dark);txt('Fecha de emisión: '+String(r.fecha).slice(0,10),52,176,11,false,dark);
 const side=190,step=side/(n+8),qx=586,qy=173;rect(qx,qy,side,side,[1,1,1]);for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(qr.isDark(row,col))rect(qx+(col+4)*step,qy+(n-row+3)*step,step+0.015,step+0.015,[0,0,0]);
 txt('Escanear para verificar vigencia',586,154,11,true,blue);txt('Consulta pública de prueba',586,138,10,false,dark);
 txt('Código de verificación:',52,131,11,true,blue);txt(r.codigo.slice(0,32),52,113,11,false,dark);txt(r.codigo.slice(32),52,98,11,false,dark);
 rect(32,32,778,49,dark);txt('Este documento NO acredita aprobación, asistencia ni participación real.',52,58,12,true,[1,1,1]);txt('Uso exclusivo de demostración - Catamarca, Argentina.',52,42,10,false,[0.9,0.94,0.97]);
 const stream=cmds.join('\n')+'\n';const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R /Annots [7 0 R] >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',`<< /Length ${stream.length} >>\nstream\n${stream}endstream`,`<< /Type /Annot /Subtype /Link /Rect [586 132 776 363] /Border [0 0 0] /A << /S /URI /URI (${url}) >> >>`];
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`});const xref=pdf.length;pdf+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;return new TextEncoder().encode(pdf);
}
function descargarCertificadoPdfDemo(r){
 try{if(typeof qrcode!=='function')throw Error('Generador QR no disponible. Actualizá la página.');const bytes=construirCertificadoPdfDemo(r,qrcode),blob=new Blob([bytes],{type:'application/pdf'}),url=URL.createObjectURL(blob),a=crearElemento('a');a.href=url;a.download='HISJB-Certificado-DEMO.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){el('estado').textContent=e.message}
}
if(typeof module!=='undefined'&&module.exports)module.exports={construirCertificadoPdfDemo};
