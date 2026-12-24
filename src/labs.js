function labMenu(){
 const card=(key,icon,title,hint)=>`<button data-act="${key}" class="lesson"><span>${I(icon,24)}</span><div><b>${title}</b><small>${hint}</small></div></button>`;
 modal('Лабораторные · '+vendors[vendor],`<p>Откройте готовую схему, разверните условия этапов и исправьте настройки сети.</p><div class="lessons">
 ${card('demo','Network','Офисная сеть','VLAN 10 и 20 · порты доступа · транк')}
 ${card('branch','Move','Два филиала','Маршрутизаторы · OSPF · DHCP · проверка пути')}
 ${card('wifi','Wifi','Беспроводной офис','Контроллер · точка доступа · провайдер · статический маршрут')}
 ${card('new','Plus','Пустая топология','Создайте свою сеть и задание')}</div>`)
}
function openLesson(id){
 ask('Открыть лабораторную?','Текущая схема '+vendors[vendor]+' будет заменена. Вы можете скачать её перед переходом.',()=>switchProject(vendor,lesson(id)),'Открыть',true)
}
function lesson(id,v=vendor,solved=false){
 const wifi=id==='wifi',l=blank(wifi?'Беспроводной офис':'Два филиала');
 function add(kind,name,x,y,n=0,ip=''){
  const d=node(l.seq++,kind,name,x,y,n,ip,v);l.nodes.push(d);return d
 }
 const link=(a,p,b,q)=>l.edges.push({a:a.id,p,b:b.id,q,k:'cu'});
 const face=(d,p,ip,bits=24,area=null,passive=false)=>Object.assign(d.l3.ifs[p],{ip,bits,area,passive});
 const pool=(d,n)=>d.l3.pools.push({...newPool('LAN'),ip:n+'.0',gw:n+'.1',from:n+'.100',to:n+'.199',dns:n+'.1'});
 const rule=(label,w,...tests)=>({label,w,tests});
 if(!wifi){
  const a=add('rt','R1',-186,-116,2),b=add('rt','R2',186,-116,3),pc=add('pc','PC1',-237,144),srv=add('srv','Server1',135,144,0,'192.168.20.10');
  link(a,2,b,2);link(a,1,pc,0);link(b,1,srv,0);
  face(a,1,'192.168.10.1',24,0,true);face(a,2,'10.0.0.1',30,0);
  face(b,1,'192.168.20.1',24,0,true);face(b,2,'10.0.0.2',30,solved?0:null);
  a.l3.rid='1.1.1.1';b.l3.rid='2.2.2.2';pool(a,'192.168.10');pc.auto=true;srv.gw='192.168.20.1';
  l.task={title:'OSPF между офисами',description:'На R2 включите OSPF в области 0 на порту '+port(b,2,v)+'. Проверьте путь от PC1 до 192.168.20.10.',rules:[
   rule('Соедините R1 и R2',15,{kind:'link',a:1,p:2,b:2,q:2}),
   rule('Получите адрес по DHCP',20,{kind:'dhcp',a:3}),
   rule('Поднимите соседство OSPF',25,{kind:'ospf',a:1,b:2}),
   rule('Изучите сеть филиала по OSPF',20,{kind:'learned',a:1,value:'192.168.20.0/24'}),
   rule('Проверьте связь с сервером',20,{kind:'ping',a:3,b:4})
  ]}
 }else{
  const r=add('rt','R1',-181,-9,3),isp=add('isp','ISP1',-181,-215),srv=add('srv','Web',134,-215,0,'203.0.113.10'),s=add('sw','SW1',182,-9,24),ac=add('ac',v==='c'?'WLC1':'AC1',-223,194,0,'192.168.30.2'),a=add('ap','AP1',74,194,0,'192.168.30.3'),pc=add('book','WiFi1',246,194);
  link(r,2,isp,1);link(isp,2,srv,0);link(r,1,s,1);link(s,2,ac,0);link(s,3,a,0);
  face(r,1,'192.168.30.1');face(r,2,'198.51.100.2',30);face(isp,1,'198.51.100.1',30);face(isp,2,'203.0.113.1');
  isp.l3.routes.push({ip:'192.168.30.0',bits:24,via:'198.51.100.2'});
  if(solved)r.l3.routes.push({ip:'0.0.0.0',bits:0,via:'198.51.100.1'});
  pool(r,'192.168.30');ac.air.ssid='Office';a.air.ctrl=ac.id;ac.gw=a.gw='192.168.30.1';srv.gw='203.0.113.1';
  pc.auto=true;pc.wifi={ap:a.id,ssid:'Office',key:''};
  l.task={title:'Wi-Fi и провайдер',description:'Подключите офис к сети провайдера. На R1 добавьте маршрут 0.0.0.0/0 через 198.51.100.1. Проверьте путь WiFi1 до Web.',rules:[
   rule('Подключите контроллер',15,{kind:'link',a:s.id,p:2,b:ac.id,q:0}),
   rule('Подключите WiFi1 к AP1',20,{kind:'wifi',a:pc.id,b:a.id}),
   rule('Получите адрес по DHCP',15,{kind:'dhcp',a:pc.id}),
   rule('Настройте маршрут по умолчанию',25,{kind:'static',a:r.id,value:'0.0.0.0/0',via:'198.51.100.1'}),
   rule('Достигните узла провайдера',25,{kind:'ping',a:pc.id,b:srv.id})
  ]}
 }
 return l
}
const moreTypes={ospf:'Соседство OSPF',learned:'Сеть получена по OSPF',static:'Статический маршрут',ifip:'IPv4 интерфейса роутера',dhcp:'Аренда DHCP',wifi:'Подключение к точке доступа'};
Object.assign(types,moreTypes);
function extraCheck(t,a,b){
 if(!a)return false;
 switch(t.kind){
  case 'dhcp':return sim.leases.has(a.id);
  case 'wifi':return sim.sessions.some(s=>s.h===a&&s.a===b&&!s.reason);
  case 'ospf':return router(a)&&sim.adj(a).some(n=>n.peer.d===b);
  case 'learned':return router(a)&&sim.table(a).some(n=>n.type==='O'&&subnetStr(n)===t.value);
  case 'static':return router(a)&&a.l3.routes.some(n=>subnetStr(n)===t.value&&n.via===t.via);
  case 'ifip':{const f=a.l3?.ifs[t.p];return router(a)&&f&&f.ip+'/'+f.bits===t.value}
 }
 return false
}
function extraLabel(t,a,b){
 return a.name+' · '+({dhcp:'Адрес выдан по DHCP',wifi:'Wi-Fi → '+(b?.name||'AP'),ospf:'OSPF FULL ↔ '+(b?.name||'сосед'),learned:'OSPF '+t.value,static:t.value+' через '+t.via,ifip:port(a,t.p)+' '+t.value}[t.kind])
}
function extraHint(t,d){
 const c=vendor==='c';
 let text='',code='';
 if(t.kind==='ospf'||t.kind==='learned'){
  const otherRouter=device(t.b);
  if(otherRouter&&router(otherRouter)&&rports(otherRouter).some(i=>otherRouter.l3.ifs[i].area===null))d=otherRouter;
  const p=rports(d).find(i=>d.l3.ifs[i].area===null&&d.l3.ifs[i].ip);
  text='В настройках '+d.name+' откройте «OSPF». Укажите область 0 для транзитного интерфейса и локальных сетей. На портах между соседями отключите Passive. Проверьте уникальность Router ID.';
  if(p)code=(c?'enable\nconfigure terminal\n':'system-view\n')+'interface '+port(d,p)+(c?'\nip ospf 1 area 0':'\nospf enable 1 area 0')
 }else if(t.kind==='static'){
  text='Откройте «Маршруты» и добавьте сеть '+t.value+' через '+t.via+'.';
  const [net,bits]=t.value.split('/');code=(c?'enable\nconfigure terminal\nip route ':'system-view\nip route-static ')+net+' '+(c?maskText(+bits):bits)+' '+t.via
 }else if(t.kind==='wifi')text='Убедитесь, что у AP есть соединение с сетью и контроллером. На ноутбуке выберите нужную точку и укажите правильные SSID и учебный ключ.';
 else if(t.kind==='dhcp')text='Выберите DHCP в свойствах клиента. Проверьте, что в этом сегменте есть активный порт маршрутизатора с подходящим пулом или DHCP relay.';
 else text='Измените адрес в разделе «Порты» и нажмите «Применить».';
 modal('Подсказка',`<h2>${esc(condition(t))}</h2><p>${esc(text)}</p>${code?`<pre>${esc(code)}</pre>`:''}`,`<button class="btn border" data-cli="${d.id}">${I('SquareTerminal')} CLI</button><button class="btn primary" data-open="${d.id}">Настроить ${esc(d.name)}</button>`)
}
function candidate(k,d){
 if(['link','name'].includes(k))return true;
 if(['ping','dhcp','ip'].includes(k))return !sw(d)&&(k==='ping'||!router(d));
 if(k==='wifi')return client(d);
 if(['learned','static','ifip','ospf'].includes(k))return router(d);
 return sw(d)||k==='up'&&router(d)
}
function extraFields(k){
 return (['static','learned','ifip'].includes(k)?field(k==='ifip'?'Адрес / префикс':'Сеть / префикс',addressField('prefix',k==='static'?'0.0.0.0/0':k==='ifip'?'192.168.1.1/24':'192.168.1.0/24')):'')+(k==='static'?field('Следующий узел',addressField('nexthop','','10.0.0.1')):'')
}
