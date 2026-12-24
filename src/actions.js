function switchProject(v,l,start){
 $('#toast').classList.remove('on');if(lab)persist();vendor=v;lab=l;initial=start||cp(lab);past=[];future=[];sessions={};termId=sel=pending=null;mode='map';tool='select';expanded=-1;showWires=true;closeModal();closeSide();render();fit()
}
function projectMenu(){
 const line=(id,ic,title,sub)=>`<button data-act="${id}" class="menuitem">${I(ic,22)}<span><b>${title}</b><small>${sub}</small></span></button>`;
 modal('Проект · '+vendors[vendor],`<div class="rename">${field('Название топологии',input('projname',lab.title,90))+btn('rename','Check','Переименовать','','primary')}</div>
 ${line('new','FilePlus2','Новая топология','Начать с пустого поля')+line('labs','BookOpen','Лабораторные','Маршрутизация, DHCP, Wi-Fi и провайдер')+line('demo','GraduationCap','Офисная сеть','Открыть учебный пример с двумя VLAN')+line('import','Upload','Импорт топологии','NSCP, XML Packet Tracer или .topo eNSP')+line('save','Download','Скачать проект','Текущая попытка и стартовое состояние')+line('student','ClipboardCheck','Скачать задание','Только стартовое состояние с критериями')}<div id="error"></div>`)
}
let confirmAction=null;
function ask(title,txt,fn,ok='Продолжить',backup=false){
 confirmAction=fn;
 modal(title,'<p>'+esc(txt)+'</p>',(backup?btn('backupcurrent','Download','Скачать проект','Скачать','border'):'')+secondary+primary('confirm',ok))
}
function addDevice(kind,n,x,y){
 if(lab.nodes.length>=100)return notify('В этой версии до 100 устройств на схеме.');
 remember();let prefix={pc:'PC',book:'Laptop',srv:'Server',sw:'SW',rt:'R',isp:'ISP',ac:vendor==='c'?'WLC':'AC',ap:'AP'}[kind],i=1;
 while(lab.nodes.some(d=>d.name===prefix+i))i++;
 if(!Number.isFinite(x)){
  x=focusX-pan.x/scale;y=focusY-pan.y/scale;
  for(let i=0;i<100;i++){
   const dx=x+[0,-222,222][i%3],dy=y+(Math.floor(i/3)%2?-1:1)*Math.ceil(Math.floor(i/3)/2)*146;
   if(!lab.nodes.some(d=>Math.abs(d.x-dx)<195&&Math.abs(d.y-dy)<113)){x=dx;y=dy;break}
  }
 }
 const d=node(lab.seq++,kind,prefix+i,Math.round(x),Math.round(y),n);
 lab.nodes.push(d);sel=d.id;closeSide();pending=null;tool='select';render();fit();notify(d.name+' добавлен')
}
let configuring;
function showDevice(d,portsOnly=false){
 if(!d)return;
 sel=configuring=d.id;
 if(router(d)&&!portsOnly)return routerWindow(d);
 const options=ports(d).filter(p=>!portsOnly||ptype(d,p)===tool);
 const jackList=options.map(p=>{
  const edge=edgeAt(d.id,p),c=pcfg(d,p);
  const info=edge?'↔ '+other(edge,d.id)[0].name+' '+port(...other(edge,d.id)):p===-1?'COM':p===0?'RJ-45':router(d)?(ptype(d,p)==='fo'?'SFP':'RJ-45')+' · '+(c.ip||'Без IP'):(p>d.n?'SFP':'RJ-45')+' · '+(!c.up?'Down':c.mode==='access'?'VLAN '+c.vlan:'Trunk');
  return `<button data-jack="${d.id},${p}" class="portchoice"><i class="status ${!edge?'off':!enabled(edge)?'bad':''}"></i><b>${port(d,p)}</b><small>${esc(info)}</small></button>`
 }).join('');
 modal(d.name+' · '+model(d),`${portsOnly?'<p>Выберите порт для кабеля «'+cables[tool]+'».</p>':`<div class="devicehero">${art(d)}<div>${btn('terminal','SquareTerminal','Открыть консоль','Консоль','border')} ${btn('delete','Trash2','Удалить устройство','','danger')}</div></div><div class="fields">${deviceSettings(d)}</div><div id="error"></div><h3>Интерфейсы</h3>`}
 <div class="portgrid">${jackList||'<p>Нет подходящих портов.</p>'}</div>`,portsOnly?secondary:secondary+primary('applydev','Применить','Check'),'broad');syncSettings()
}
function applyDevice(){
 const d=device(configuring),name=val('devname'),addr=val('address'),[ip,prefix='24',...extra]=addr.split('/'),bits=+prefix;
 if(!sw(d))return updateHost(d,name);
 if(!validName(name,d))return error('Укажите уникальное имя без пробелов.');
 if(addr&&(!validIP(ip,bits)||extra.length))return error('Проверьте адрес и длину префикса от 1 до 30.');
 remember();d.name=name;if(!sw(d)){d.ip=ip;d.bits=bits}
 closeModal();render()
}
function removeDevice(){
 const d=device(sel);if(!d)return notify('Выберите устройство на схеме.');
 ask('Удалить '+d.name+'?', 'Все подключённые к нему кабели будут удалены. Зависимые условия останутся невыполненными.',()=>{
  remember();lab.nodes=lab.nodes.filter(t=>t!==d);lab.edges=lab.edges.filter(e=>e.a!==d.id&&e.b!==d.id);if(termId===d.id)termId=null;
  pending=sel=null;render()
 },'Удалить')
}
let inspectedEdge;
function inspectEdge(i){
 const e=lab.edges[i];if(!e)return;
 inspectedEdge=i;
 const a=device(e.a),b=device(e.b),cli=e.k==='co'?(managed(a)?a:b):null;
 modal(cables[e.k],`<div class="wireinfo">${plug(e.k)} <b>${esc(a.name)} · ${port(a,e.p)}</b> ↔ <b>${esc(b.name)} · ${port(b,e.q)}</b></div><p>${enabled(e)?'Физическое соединение активно.':'Проверьте, включены ли оба порта.'}</p>`,btn('cut','Unplug','Отсоединить кабель','Отсоединить','danger')+(cli?`<button class="btn primary" data-cli="${cli.id}">${I('SquareTerminal')} Консоль</button>`:secondary))
}
function pickPort(id,p){
 const d=device(id);if(!d)return;const k=ptype(d,p),existing=edgeAt(id,p);
 if(existing){if(pending)return notify('Порт занят. Выберите свободный разъём.');return inspectEdge(lab.edges.indexOf(existing))}
 if(!pending&&p===-1&&managed(d)&&tool!=='co'){
  modal('Консоль '+d.name,'<p>Откройте встроенный терминал или выберите консольный кабель и подключите его к порту RS-232 компьютера.</p>',btn('startco','Cable','Подключить кабель','Кабель','border',`data-id="${id}"`)+`<button class="btn primary" data-cli="${id}">${I('SquareTerminal')} Открыть CLI</button>`);return
 }
 if(cables[tool]&&tool!==k)return notify('Кабель несовместим. Нужен другой тип порта.');
 if(!pending){pending={id,p};tool=k;sel=id;closeModal();showWires=true;closeSide();render();return}
 if(pending.id===id&&pending.p===p){cancelWire();return}
 if(pending.id===id||k==='co'&&managed(device(pending.id))===managed(d))return notify('Выберите совместимый порт другого устройства.');
 if(edgeAt(pending.id,pending.p))return cancelWire();
 remember();const e={a:pending.id,p:pending.p,b:id,q:p,k};lab.edges.push(e);cancelWire();
 if(k==='co')openTerm(managed(d)?id:e.a);else notify('Соединено · '+device(e.a).name+' ↔ '+d.name)
}
function cancelWire(){
 pending=null;tool='select';sel=null;closeModal();render()
}
function helpModal(){
 modal('Как работать в NSCP',`<div class="guide"><b>1. Соберите схему</b><p>В меню папки выберите «Новая топология». Нажмите на модель или перетащите её. У Cisco и Huawei отдельные автосохранения.</p>
 <b>2. Подключите порты</b><p>Выберите кабель и два устройства или нажмите два разъёма в физическом виде. Синий кабель соединяет RJ-45, оранжевый — SFP. Для консоли соедините RS-232 компьютера с Console. Esc отменяет подключение.</p>
 <b>3. Настройте сеть</b><p>Клик по узлу открывает параметры, двойной клик — CLI. Введите ? для справки. На ПК доступен ping. Колесо меняет масштаб, свободное поле можно перетаскивать.</p>
 <b>4. Создайте лабораторную</b><p>Добавьте этапы в конструкторе, назначьте баллы и сохраните старт. В меню папки скачайте задание. Ученик откроет его через импорт.</p>
 <b>Границы симуляции</b><p>В «Лабораторных» доступны маршрутизация, OSPFv2 внутри одной области, DHCP и Wi-Fi. Нажмите маршрутизатор для настройки портов, маршрутов и пулов. Радиосеть работает в сегменте точки доступа, без расчёта покрытия. Провайдер моделируется локально. Поддерживается часть команд IOS и VRP. Панели учебные, без эмуляции ОС. Автосохранение хранит по одной работе на производителя в этом браузере.</p></div>`,primary('close','Понятно'))
}
let drag=null,clickTimer;
const position=e=>{
 const r=$('#canvas').getBoundingClientRect();return [focusX+(e.clientX-r.left-r.width/2-pan.x)/scale,focusY+(e.clientY-r.top-r.height/2-pan.y+canvasOffset())/scale]
};
function changeZoom(factor){
 const next=clamp(zoom*factor,.04,3.4);pan.x*=next/zoom;pan.y*=next/zoom;zoom=next;transform()
}
function switchMode(next){closeModal();closeSide();mode=next;termId=null;sel=null;render();fit()}
function panel(which){
 if(window.innerWidth<1061){side=side===which?'':which;document.body.dataset.side=side}
 else{document.body.classList.toggle('no'+which);transform()}
}
const act={
 datacom:()=>{persist();location.hash='datacom'},
 applyrouter:applyRouter,addr:()=>$('#staticlist').insertAdjacentHTML('beforeend',staticRow()),addpool:()=>$('#poollist').insertAdjacentHTML('beforeend',poolRow()),rmrow:el=>el.closest('.rstatic,.rpool').remove(),
 ping:testConnection,runping:runPing,labs:labMenu,branch:()=>openLesson('branch'),wifi:()=>openLesson('wifi'),
 map:()=>switchMode('map'),physical:()=>switchMode('physical'),project:projectMenu,help:helpModal,close:closeModal,
 left:()=>panel('left'),right:()=>panel('right'),
 save:()=>{download();closeModal()},backupcurrent:()=>download(),backup:()=>download(false,incoming?.vendor),
 student:()=>{if(!initial.task.rules.length)return notify('Сначала создайте и сохраните задание.');download(true);closeModal()},
 rename:()=>{if(!val('projname'))return error('Введите название');remember();initial.title=lab.title=val('projname');closeModal();render()},
 new:()=>ask('Новая топология','Текущая работа '+vendors[vendor]+' будет заменена. Скачайте её, если хотите сохранить.',()=>switchProject(vendor,blank()),'Создать',true),
 demo:()=>ask('Загрузить пример?','Текущая схема будет заменена учебной лабораторной.',()=>switchProject(vendor,demo(vendor)),'Открыть',true),
 confirm:()=>{closeModal();confirmAction?.()},
 import:importMenu,choose:()=>$('#upload').click(),accept:()=>{if(incoming){switchProject(incoming.vendor,incoming.lab,incoming.initial);incoming=null;notify('Топология импортирована')}},
 reset:()=>ask('Начать заново?','Вернём устройства и настройки на момент старта задания. При необходимости действие можно отменить.',()=>{remember();lab=cp(initial);pending=termId=sel=null;sessions={};tool='select';expanded=-1;render();fit()},'Начать заново'),
 select:cancelWire,pan:()=>{tool='pan';pending=null;render()},delete:removeDevice,undo:()=>undo(true),redo:()=>undo(false),
 minus:()=>changeZoom(1/1.17),plus:()=>changeZoom(1.17),fit,wires:()=>{showWires=!showWires;drawWorld();drawTools()},
 terminal:()=>openTerm(sel),termclose:()=>{termId=null;render()},termexpand:()=>{largeTerm=!largeTerm;transform();drawTerm();$('#cmd').focus()},
 termhelp:()=>{let d=device(termId);session(d).lines.push({msg:help(d)});drawTerm();$('#cmd').focus()},
 edit:startEditor,newrule:()=>editRule(),savetask:saveTask,saverule:saveRule,backtask:editor,addtest:addTest,hint,applydev:applyDevice,
 cut:()=>{remember();lab.edges.splice(inspectedEdge,1);cancelWire()},startco:e=>{tool='co';pending=null;pickPort(+e.dataset.id,-1)}
};
for(const k in cables)act[k]=()=>{pending=null;tool=tool===k?'select':k;termId=null;showWires=true;closeSide();render()};
$('#upload').onchange=e=>{importFile(e.target.files[0]);e.target.value=''};
document.addEventListener('change',e=>{if(['kind','a','b'].includes(e.target.id))drawTestFields(e.target.id==='kind')});
document.addEventListener('click',e=>{
 const el=e.target.closest('button,[data-edge]');if(!el){if(e.target===$('#dialog')&&e.target.getBoundingClientRect().left>e.clientX)closeModal();return}
 const a=el.dataset;clearTimeout(clickTimer);
 if(a.act){act[a.act]?.(el);return}
 if(a.vendor){const v=a.vendor;if(v!==vendor)switchProject(v,projects[v]?.lab||demo(v),projects[v]?.initial);return}
 if(a.add){const [kind,n]=a.add.split(',');addDevice(kind,+n)}
 if(a.cli)openTerm(+a.cli);
 if(a.open)showDevice(device(+a.open));
 if(a.jack)pickPort(...a.jack.split(',').map(Number));
 if(a.edge!==undefined)inspectEdge(+a.edge);
 if(a.step!==undefined){const top=$('.taskScroll').scrollTop;expanded=expanded===+a.step?-1:+a.step;drawExercise();$('.taskScroll').scrollTop=top;$('.expanded')?.scrollIntoView({block:'nearest'})}
 if(a.rule!==undefined)editRule(+a.rule);
 if(a.remrule!==undefined){readDraft();draft.rules.splice(+a.remrule,1);editor()}
 if(a.remtest!==undefined){tempRule.tests.splice(+a.remtest,1);drawTests()}
 if(a.node&&e.detail===0){sel=+a.node;showDevice(device(sel),!!cables[tool])}
});
$('#palette').addEventListener('dragstart',e=>{const item=e.target.closest('[data-add]');if(item)e.dataTransfer.setData('application/x-nscp',item.dataset.add)});
$('#canvas').ondragover=e=>e.preventDefault();
$('#canvas').ondrop=e=>{e.preventDefault();const str=e.dataTransfer.getData('application/x-nscp');if(!/^(sw,(24|48)|rt,[23]|(pc|srv|book|isp|ac|ap),0)$/.test(str))return;const [k,n]=str.split(',');addDevice(k,+n,...(mode==='map'?position(e):[]))};
$('#canvas').addEventListener('wheel',e=>{if(e.target.closest('#term'))return;e.preventDefault();changeZoom(e.deltaY>0?.92:1.087)},{passive:false});
let lastClick={};
$('#canvas').addEventListener('pointerdown',e=>{
 if(e.target.closest('#term,#tools,#viewbar,#tip,[data-edge],[data-jack],[data-open],[data-cli]')||e.button>1)return;
 const el=e.target.closest('[data-node]'),d=el&&tool!=='pan'&&e.button===0?device(+el.dataset.node):null;
 if(side){closeSide();return}
 if(d&&cables[tool]){showDevice(d,true);return}
 clearTimeout(clickTimer);drag={id:e.pointerId,x:e.clientX,y:e.clientY,d,ox:d?d.x:pan.x,oy:d?d.y:pan.y,moved:false};
 $('#canvas').setPointerCapture(e.pointerId)
});
$('#canvas').addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<5)return;
 if(!drag.moved&&drag.d){remember();sel=drag.d.id}drag.moved=true;
 if(drag.d){drag.d.x=clamp(Math.round(drag.ox+dx/scale),-49999,49999);drag.d.y=clamp(Math.round(drag.oy+dy/scale),-49999,49999);drawWorld()}
 else{pan={x:drag.ox+dx,y:drag.oy+dy};transform()}
});
function endDrag(e){
 if(!drag||e.pointerId!==drag.id)return;
 const {d,moved}=drag;drag=null;
 if(moved){persist();drawTools();return}
 if(e.type==='pointercancel')return;
 if(!d){sel=null;drawWorld();drawTools();return}
 if(device(termId)&&window.innerWidth>=1061){openTerm(d.id);return}
 sel=d.id;drawWorld();drawTools();
 if(lastClick.id===d.id&&performance.now()-lastClick.time<350){lastClick={};openTerm(d.id)}
 else{lastClick={id:d.id,time:performance.now()};clickTimer=setTimeout(()=>showDevice(d),345)}
}
$('#canvas').addEventListener('pointerup',endDrag);$('#canvas').addEventListener('pointercancel',endDrag);
window.addEventListener('keydown',e=>{
 if($('#dialog').open||$('#workspace').inert)return;
 if(e.key==='Escape'){if(termId){act.termclose();return}closeSide();cancelWire();return}
 if(e.target.matches('input,textarea,select'))return;
 if(e.key==='Delete'&&sel)removeDevice();
 if((e.ctrlKey||e.metaKey)&&['z','y','s'].includes(e.key.toLowerCase())){e.preventDefault();if(e.key.toLowerCase()==='s')download();else undo(e.key.toLowerCase()==='z'&&!e.shiftKey)}
});
new ResizeObserver(()=>transform()).observe($('#canvas'));
load();render();fit();
