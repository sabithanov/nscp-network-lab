const checked=id=>!!$('#'+id)?.checked;
const checkBox=(id,label,value)=>`<label class="toggle"><input type="checkbox" id="${id}" ${value?'checked':''}>${esc(label)}</label>`;
const addressField=(id,v,hint='')=>input(id,v||'',18,`spellcheck="false" placeholder="${esc(hint)}"`);
const inlineError=msg=>{error(msg);return false};
function radioInfo(d){
 if(ap(d)){
  const a=sim.air.get(d.id);
  return [a.reason||'В эфире · '+a.config.ssid,'Канал '+d.air.channel, d.air.ctrl?'Контроллер · '+(device(d.air.ctrl)?.name||'отключён'):'Автономный режим','Клиентов · '+sim.sessions.filter(s=>s.a===d&&!s.reason).length].join('\n')
 }
 return ['SSID · '+d.air.ssid,...lab.nodes.filter(a=>ap(a)&&a.air.ctrl===d.id).map(a=>a.name+'   '+(sim.air.get(a.id).reason||'UP'))].join('\n')
}
function deviceSettings(d){
 let body=field('Имя устройства',input('devname',d.name),sw(d));
 if(sw(d))return body;
 const link=sim.sessions.find(s=>s.h===d);
 body+=field('Получение адреса',select('auto',[['manual','Вручную'],['dhcp','DHCP']],d.auto?'dhcp':'manual'));
 body+=field('IPv4 / префикс',addressField('address',d.ip?d.ip+'/'+d.bits:'','192.168.1.10/24'))+field('Шлюз',addressField('gateway',d.gw,'192.168.1.1'));
 if(client(d)){
  const opts=[['0','Ethernet · кабель'],...lab.nodes.filter(ap).map(a=>[a.id,a.name+' · '+sim.air.get(a.id).config.ssid])];
  if(d.wifi&&!device(d.wifi.ap))opts.push([d.wifi.ap,'Точка доступа удалена']);
  body+=field('Подключение',select('joinap',opts,d.wifi?.ap||0))+field('DNS',addressField('dns',d.dns));
  body+=`<div id="wificlient" class="fields full">${field('Имя сети (SSID)',input('joinssid',d.wifi?.ssid||''))+field('Учебный ключ Wi-Fi',input('joinkey',d.wifi?.key||'',63,'autocomplete="off" placeholder="Для открытой сети пусто"'))}</div>`
 }
 if(d.auto||link)body+=`<div class="full device-status">${esc(link?.reason||(link?'Wi-Fi подключён · ':'')+(d.auto?(d.ip?'DHCP · '+d.ip:'Нет аренды DHCP'):'Статический адрес'))}</div>`;
 if(ctrl(d)||ap(d)){
  const a=d.air;
  if(ap(d)){
   let list=[[0,'Автономная точка'],...lab.nodes.filter(ctrl).map(x=>[x.id,x.name+' · '+x.air.ssid])];if(a.ctrl&&!device(a.ctrl))list.push([a.ctrl,'Контроллер удалён']);
   body+=field('Управление',select('controller',list,a.ctrl))+field('Канал 2,4 ГГц',select('channel',range(13).map(n=>[n,'Канал '+n]),a.channel))
  }
  body+=`<div class="fields full" id="radioconfig">${field('Имя сети (SSID)',input('ssid',a.ssid))+field('Учебный ключ Wi-Fi',input('airkey',a.key,63,'autocomplete="off" placeholder="Пусто = открытая сеть"'))}</div>${checkBox('radioon',ctrl(d)?'Включить WLAN':'Радиомодуль включён',a.on)}
  <small class="full">Используйте вымышленный ключ. Учебные параметры сохраняются в файле проекта. Для работы под управлением AC точка и контроллер должны быть в одном сегменте L2.</small><div class="device-status full">${esc(radioInfo(d))}</div>`
 }
 return body
}
function syncSettings(){
 const auto=val('auto')==='dhcp';
 for(const id of ['address','gateway','dns'])if($('#'+id))$('#'+id).disabled=auto;
 if($('#wificlient'))$('#wificlient').hidden=!+val('joinap');
 if($('#radioconfig'))$('#radioconfig').hidden=!!+val('controller')
}
function updateHost(d,name){
 const auto=val('auto')==='dhcp',addr=val('address'),addrnorm=addr.includes('/')?addr:addr+'/24',ip=parsePrefix(addrnorm,true);
 if(!validName(name,d))return inlineError('Введите уникальное имя без пробелов.');
 if(!auto&&addr&&!ip)return inlineError('Пример IPv4 с префиксом 192.168.1.10/24.');
 if(!auto&&[val('gateway'),val('dns')].some(x=>x&&!isUnicast(x)))return inlineError('Проверьте адрес шлюза и DNS.');
 if((ctrl(d)||ap(d))&&!+val('controller')&&!val('ssid'))return inlineError('Укажите SSID.');
 if(+val('joinap')&&!val('joinssid'))return inlineError('Укажите имя сети.');
 remember();d.name=name;d.auto=auto;d.released=false;
 if(!auto){d.ip=ip?.ip||'';d.bits=ip?.bits||24;d.gw=val('gateway');d.dns=val('dns')}
 if(client(d))d.wifi=+val('joinap')?{ap:+val('joinap'),ssid:val('joinssid'),key:val('joinkey')}:null;
 if(ap(d)||ctrl(d))d.air={ssid:val('ssid')||d.air.ssid,key:val('airkey'),ctrl:+val('controller'),channel:+val('channel')||6,on:checked('radioon')};
 closeModal();render();
 const status=sim.sessions.find(s=>s.h===d)?.reason;
 if(status)notify(status);else if(auto)notify(d.ip?'DHCP · '+d.ip:'Нет аренды DHCP. Проверьте сервер и подключение.')
}
let serial=0;
function staticRow(route={}){
 const i=++serial;
 return `<div class="rstatic" data-idx="${i}">${addressField('dst'+i,route.ip?subnetStr(route):'','0.0.0.0/0')}${addressField('via'+i,route.via,'10.0.0.2')}${btn('rmrow','Trash2','Удалить маршрут','','danger')}</div>`
}
function poolRow(pool=newPool('')){
 const i=++serial;
 return `<div class="rpool fields" data-idx="${i}">${field('Имя пула',input('poolname'+i,pool.name,30,'placeholder="LAN"'))+field('Сеть / префикс',addressField('poolnet'+i,pool.ip?subnetStr(pool):'','192.168.1.0/24'))+field('Первый адрес',addressField('start'+i,pool.from,'Автоматически'))+field('Последний адрес',addressField('stop'+i,pool.to,'Автоматически'))+field('Шлюз',addressField('gw'+i,pool.gw,'Адрес порта'))+field('DNS',addressField('ns'+i,pool.dns))}${field('Исключения через запятую',input('exc'+i,pool.except.map(([a,b])=>a===b?a:a+'-'+b).join(', '),3400,'placeholder="192.168.1.2-192.168.1.9"'))}${btn('rmrow','Trash2','Удалить пул','Удалить пул','danger')}</div>`
}
function routeTabs(index){
 $$('[data-sub]').forEach(b=>b.classList.toggle('on',+b.dataset.sub===index));
 $$('.pane').forEach((p,i)=>p.hidden=index!==i);$('.dlgbody').scrollTop=0
}
function routerWindow(d,index=0){
 configuring=sel=d.id;
 const r=d.l3,ps=rports(d),code=t=>`<pre>${esc(t)}</pre>`;
 const viewPort=i=>{const f=r.ifs[i],link=edgeAt(d.id,i);
 return `<div class="rface"><button class="portid" data-jack="${d.id},${i}" title="Подключить или осмотреть порт"><i class="status ${!link?'off':!f.up?'bad':''}"></i>${port(d,i)}<small>${esc(link?other(link,d.id)[0].name:ptype(d,i)==='fo'?'SFP':'RJ-45')}</small></button>${addressField('ip'+i,f.ip?f.ip+'/'+f.bits:'','IPv4 / префикс')+addressField('relay'+i,f.relay,'Без relay')+checkBox('active'+i,'Вкл.',f.up)}</div>`};
 const tabs=['Порты','Маршруты','OSPF','DHCP'];
 modal(d.name+' · '+model(d),`<div class="nethead">${art(d)}${field('Имя устройства',input('devname',d.name))}${btn('terminal','SquareTerminal','Консоль','CLI','border')+btn('delete','Trash2','Удалить','','danger')}</div>
 <div class="rnav">${tabs.map((t,i)=>`<button class="btn" data-sub="${i}">${t}</button>`).join('')}</div>
 <div class="pane"><div class="rface rowhead"><b>Интерфейс</b><b>Адрес и префикс</b><b>Сервер DHCP relay</b><b>Порт</b></div>${ps.map(viewPort).join('')}<small class="note">Нажмите на имя порта, чтобы подключить кабель. Адрес вводится с префиксом, например 10.0.0.1/30. После изменений нажмите «Применить».</small></div>
 <div class="pane"><h3>Статическая маршрутизация</h3><div class="rstatic rowhead"><b>Сеть / префикс</b><b>Следующий узел</b></div><div id="staticlist">${r.routes.map(staticRow).join('')}</div>${btn('addr','Plus','Новый маршрут','Добавить маршрут','wide dashed')}<h3>Текущая таблица маршрутизации</h3>${code(routeListing(d))}</div>
 <div class="pane"><div class="fields">${field('Router ID',addressField('rid',r.rid,'Авто'))+field('Процесс OSPFv2',input('pid',r.pid,5))}</div>
 <div class="rface rowhead"><b>Интерфейс</b><b>Область</b><b>Стоимость</b><b>Режим</b></div>
 ${ps.map(i=>{const f=r.ifs[i];return `<div class="rface"><b>${port(d,i)}</b>${input('area'+i,f.area??'',15,'placeholder="Выкл."')+input('cost'+i,f.cost,5)+checkBox('passive'+i,'Passive',f.passive)}</div>`}).join('')}
 <small class="note">Укажите 0 для области 0. Пустое поле отключает OSPF на порту. Passive объявляет сеть без поиска соседей.</small>${code(neighborList(d))}</div>
 <div class="pane">${checkBox('dhcpserver','Служба DHCP',r.dhcp)}<div id="poollist">${r.pools.map(poolRow).join('')}</div>${btn('addpool','Plus','Новый пул','Добавить пул','wide dashed')}<h3>Текущие аренды</h3>${code([...sim.leases.values()].filter(l=>l.server===d).map(l=>l.h.name+'    '+l.h.ip+'    '+l.pool.name).join('\n')||'Аренд пока нет')}</div><div id="error"></div>`,secondary+primary('applyrouter','Применить','Check'),'routerdlg');
 routeTabs(index)
}
function applyRouter(){
 const d=device(configuring),r=cp(d.l3),name=val('devname');
 const fail=(i,msg)=>{routeTabs(i);error(msg)};
 if(!validName(name,d))return fail(0,'Проверьте имя устройства.');
 const assigned=new Set();
 for(const i of rports(d)){
  const f=r.ifs[i],txt=val('ip'+i),ip=parsePrefix(txt,true);f.up=checked('active'+i);f.relay=val('relay'+i);
  if(txt&&(!ip||assigned.has(ip.ip))||f.relay&&!isUnicast(f.relay))return fail(0,'Проверьте адрес, префикс, повторяющиеся IP и relay на '+port(d,i));
  if(ip){Object.assign(f,ip);assigned.add(ip.ip)}else f.ip='';
  f.cost=+val('cost'+i);f.area=parseArea(val('area'+i));f.passive=checked('passive'+i);
  if(Number.isNaN(f.area)||!Number.isInteger(f.cost)||f.cost<1||f.cost>65535)return fail(2,'Нужна корректная область и стоимость от 1 до 65535.')
 }
 r.rid=val('rid');r.pid=+val('pid');r.dhcp=checked('dhcpserver');
 if(r.rid&&!isUnicast(r.rid)||!Number.isInteger(r.pid)||r.pid<1||r.pid>65535)return fail(2,'Проверьте Router ID и номер процесса.');
 r.routes=[];r.pools=[];
 for(const el of $$('#staticlist .rstatic')){
  const i=el.dataset.idx,dst=val('dst'+i),via=val('via'+i);if(!dst&&!via)continue;
  const t={...parsePrefix(dst),via};
  if(!routeSpecOK(t)||r.routes.length>=128)return fail(1,'Укажите сеть, например 0.0.0.0/0, и адрес следующего узла.');
  r.routes.push(t)
 }
 for(const el of $$('#poollist .rpool')){
  const i=el.dataset.idx,prefix=parsePrefix(val('poolnet'+i)),pool={...newPool(val('poolname'+i)),...prefix,from:val('start'+i),to:val('stop'+i),gw:val('gw'+i),dns:val('ns'+i),except:val('exc'+i).split(',').map(s=>s.trim()).filter(Boolean).map(s=>s.includes('-')?s.split('-').map(x=>x.trim()):[s,s])};
  if(!prefix||!poolOK(pool)||r.pools.some(p=>p.name===pool.name)||r.pools.length>=32)return fail(3,'Проверьте уникальное имя, адрес сети, диапазон, исключения и шлюз пула DHCP.');
  r.pools.push(pool)
 }
 remember();d.name=name;d.l3=r;closeModal();render();notify('Настройки '+d.name+' применены')
}
function testConnection(){
 const options=lab.nodes.filter(d=>!sw(d)).sort((a,b)=>Number(managed(a))-Number(managed(b))).map(d=>[d.id,d.name+(d.ip?' · '+d.ip:'')]);
 if(options.length<2)return notify('Добавьте два узла с IP-адресами.');
 modal('Проверка связи',`<div class="fields">${field('Откуда',select('srcHost',options,options.some(o=>o[0]===sel)?sel:options[0][0]))+field('Куда',select('dstHost',options,options.find(o=>o[0]!==sel&&device(o[0]).kind==='srv')?.[0]||options[1][0]))}</div><div id="trace"></div>`,secondary+primary('runping','Проверить путь','Activity'),'broad');runPing()
}
function runPing(){
 const a=device(+val('srcHost')),b=device(+val('dstHost')),r=sim.trace(a,b);
 $('#trace').innerHTML=`<div class="notebox ${r.ok?'online':'failed'}">${I(r.ok?'CircleCheck':'CircleAlert')} ${r.ok?'Доступен · '+esc(r.ip):esc(r.reason)}</div><div class="hops">${r.hops.map((x,i)=>`<div><span class="num">${i+1}</span>${esc(x)}</div>`).join('')}</div><small>Показаны узлы IP-маршрута. Проверяется также обратный путь.</small>`
}
document.addEventListener('change',e=>{
 if(['auto','controller','joinap'].includes(e.target.id)){
  if(e.target.id==='joinap'&&+val('joinap'))$('#joinssid').value=sim.air.get(+val('joinap'))?.config.ssid||'';
  syncSettings()
 }
 if(['srcHost','dstHost'].includes(e.target.id))runPing()
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-sub]');if(b)routeTabs(+b.dataset.sub)
});
