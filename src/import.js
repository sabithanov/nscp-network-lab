let incoming=null;
function importMenu(){
 modal('Импорт топологии',`<div class="importlist">
 <div>${logo}<span><b>Проект NSCP</b><small>JSON · схема, настройки и задание</small></span></div>
 <div>${brand('c')}<span><b>Cisco Packet Tracer</b><small>Открытый XML с разделом NETWORK · узлы и линии</small></span></div>
 <div>${brand('h')}<span><b>Huawei eNSP</b><small>XML-файл .topo · узлы, линии и адреса ПК</small></span></div></div>
 <p>Внешние схемы переносятся частично. Перед загрузкой появится отчёт. Двоичные .pkt, .pka и архивы в этой версии не читаются.</p><div id="error"></div>`,secondary+primary('choose','Выбрать файл','Upload'))
}
function parseScheme(xml,title){
 if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('XML с внешними определениями не поддерживается.');
 const doc=new DOMParser().parseFromString(xml,'application/xml'),root=doc.documentElement;
 if(doc.querySelector('parsererror'))throw Error('Проверьте структуру XML.');
 const hw=root.localName==='topo',net=hw?root:root.nodeName==='NETWORK'?root:root.querySelector(':scope > NETWORK');
 if(!net)throw Error('Не найдена открытая схема eNSP или Packet Tracer.');
 const l=blank(title.slice(0,90)),warnings=[],by=new Map(),names=new Set(),v=hw?'h':'c';
 const list=[...net.querySelectorAll(hw?'devices > dev':':scope > DEVICES > DEVICE')];
 if(!list.length||list.length>100)throw Error('Требуется от 1 до 100 устройств.');
 const get=(el,q)=>el.querySelector(q)?.textContent.trim()||'';
 const readMask=m=>{if(!/^\d+(\.\d+){3}$/.test(m)||m.split('.').some(b=>+b>255))return 0;const b=m.split('.').map(n=>(+n).toString(2).padStart(8,'0')).join('');return /^1+0+$/.test(b)?b.indexOf('0'):0};
 for(const [i,el] of list.entries()){
  const att=k=>el.getAttribute(k)||'',type=hw?att('model'):get(el,'ENGINE > TYPE')+' '+(el.querySelector('TYPE')?.getAttribute('model')||'');
  const kind=/^(AC\d|WLC)|wireless.?controller|9800/i.test(type)?'ac':/^(fit.?ap|ap\d|access.?point)|airengine|9115/i.test(type)?'ap':/router|^ar\d|^isr/i.test(type)?'rt':/switch|^s\d{3}|2960|3560/i.test(type)?'sw':/laptop/i.test(type)?'book':/server/i.test(type)?'srv':/\bpc|^pc/i.test(type)?'pc':'';
  const raw=hw?att('name'):get(el,'ENGINE > NAME')||get(el,'LOGICAL > DEVICENAME');
  if(!kind){warnings.push('Пропущено устройство '+raw+' ('+type+')');continue}
  let name=(raw||kind+i).replace(/[^\p{L}\d._-]/gu,'_').slice(0,26);let suffix=0;while(names.has(name))name=name.slice(0,22)+'_'+l.seq+'_'+(++suffix);
  if(name!==raw)warnings.push('Имя '+raw+' заменено на '+name);
  names.add(name);
  const x=+(hw?att('cx'):get(el,'LOGICAL > X')),y=+(hw?att('cy'):get(el,'LOGICAL > Y'));
  const d=node(l.seq++,kind,name,Number.isFinite(x)?x:0,Number.isFinite(y)?y:0,kind==='rt'?(/4321|6121/.test(type)?2:3):/48|52/.test(type)?48:24,'',v);
  if(managed(d))warnings.push(name+' · '+type+' → '+model(d,v));
  else{
   const settings=att('settings'),ip=hw?settings.match(/-simpc_ip\s+([\d.]+)/)?.[1]:get(el,'PORT > IP'),mask=hw?settings.match(/-simpc_mask\s+([\d.]+)/)?.[1]:get(el,'PORT > SUBNET');
   if(ip&&validIP(ip,readMask(mask))){d.ip=ip;d.bits=readMask(mask);const gw=hw?settings.match(/-simpc_gateway\s+([\d.]+)/)?.[1]:get(el,'GATEWAY');if(isUnicast(gw))d.gw=gw}else warnings.push(name+' · адрес или маска пропущены')
  }
  l.nodes.push(d);
  for(const key of (hw?[att('id')]:[get(el,'SAVE_REF_ID'),get(el,'LOGICAL > MEM_ADDR'),get(el,'LOGICAL > DEV_ADDR'),raw]).filter(Boolean))by.set(key,d)
 }
 if(!l.nodes.length)throw Error('В файле нет поддерживаемых устройств.');
 const layout=axis=>[...new Set(l.nodes.map(d=>d[axis]))].sort((a,b)=>a-b);
 let xs=layout('x'),ys=layout('y');
 for(const [i,d] of l.nodes.entries()){
  if(xs.length===1&&ys.length===1){d.x=i%3*300-300;d.y=Math.floor(i/3)*200-100}
  else{d.x=(d.x-(xs[0]+xs.at(-1))/2)*1.45;d.y=(d.y-(ys[0]+ys.at(-1))/2)*1.45}
 }
 const links=[...net.querySelectorAll(hw?'lines > line':':scope > LINKS > LINK')];
 if(links.length>1500)throw Error('Слишком много линий.');
 for(const [i,link] of links.entries()){
  const pair=link.querySelector('interfacePair'),a=by.get(hw?link.getAttribute('srcDeviceID'):get(link,'FROM')),b=by.get(hw?link.getAttribute('destDeviceID'):get(link,'TO'));
  const pp=[...link.querySelectorAll('PORT')].map(x=>x.textContent.trim());
  const kind=hw?pair?.getAttribute('lineName')||'':get(link,'TYPE')||link.querySelector('CABLE')?.getAttribute('type')||'';
  const socket=(d,j)=>{
   if(!d)return NaN;
   const text=hw?pair?.getAttribute(j?'tarIndex':'srcIndex'):pp[j];
   if(!text)return NaN;
   if(/console|rs.?232/i.test(kind+text))return -1;
   if(router(d))return hw?Number(text)+1:Number(text.match(/(\d+)$/)?.[1])+1;
   if(!sw(d))return 0;
   if(hw)return Number(text)+1;
   const n=Number(text.match(/(\d+)$/)?.[1]);return /fiber|fibre/i.test(kind)&&n<=4?d.n+n:n
  };
  const p=socket(a,0),q=socket(b,1);
  if(!a||!b||a===b||!ports(a).includes(p)||!ports(b).includes(q)||ptype(a,p,v)!==ptype(b,q,v)||p===-1&&managed(a)===managed(b)||l.edges.some(e=>hit(e,a.id,p)||hit(e,b.id,q))){warnings.push('Линия '+(i+1)+' пропущена. Проверьте узлы и порты.');continue}
  l.edges.push({a:a.id,p,b:b.id,q,k:ptype(a,p,v)})
 }
 warnings.unshift('Сверьте номера и типы портов. '+(hw?'Использована нумерация интерфейсов по индексу с нуля.':'Номер Ethernet взят из конца имени интерфейса.')+' Конфигурации сетевых устройств, VLAN, графика и задания не переносились.');
 return {lab:validate(l,v),initial:cp(l),vendor:v,warnings}
}
async function importFile(file){
 if(!file)return;
 incoming=null;
 try{
  if(file.size>5000000)throw Error('Размер файла превышает 5 МБ.');
  const bytes=new Uint8Array(await file.arrayBuffer()),str=new TextDecoder(bytes[0]===255||bytes[1]===0?'utf-16le':bytes[0]===254?'utf-16be':'utf-8').decode(bytes).trim();
  if(str.startsWith('{')){
   const s=JSON.parse(str);if(s.format!=='NSCP-1'||!['c','h'].includes(s.vendor))throw Error('Неизвестный формат проекта NSCP.');
   incoming={lab:validate(s.lab,s.vendor),initial:validate(s.initial,s.vendor),vendor:s.vendor,warnings:[]}
  }else if(str.startsWith('<'))incoming=parseScheme(str,file.name.replace(/\.[^.]+$/,'')||'Импорт');
  else throw Error('Это двоичный или неизвестный формат. Для Cisco нужен доступный XML со схемой NETWORK, для eNSP — текстовый .topo.');
  const {lab:l,vendor:v,warnings}=incoming;
  modal('Предпросмотр импорта',`<h2>${esc(l.title)}</h2><p>${vendors[v]} · Устройств — ${l.nodes.length} · Кабелей — ${l.edges.length} · Этапов — ${l.task.rules.length}</p>${warnings.length?`<h3>Частичный перенос</h3><div class="warnings">${warnings.map(s=>`<div>${esc(s)}</div>`).join('')}</div>`:''}<p>Текущий проект ${vendors[v]} будет заменён. Скачайте его перед импортом, если хотите сохранить.</p>`,btn('backup','Download','Скачать текущий проект','Скачать текущий','border')+secondary+primary('accept','Импортировать'))
 }catch(e){incoming=null;error(e instanceof SyntaxError?'Не удалось разобрать JSON.':e.message)}
}
function download(taskOnly=false,v=vendor){
 const data=v===vendor?{lab,initial}:projects[v]||{lab:demo(v),initial:demo(v)};
 const current=taskOnly?data.initial:data.lab;
 const blob=new Blob([JSON.stringify({format:'NSCP-1',vendor:v,lab:current,initial:data.initial},null,2)],{type:'application/json'});
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='NSCP-'+current.title.replace(/[^\p{L}\d_-]/gu,'_')+(taskOnly?'-задание':'')+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
}

