const btn=(act,ic,title,txt='',cls='',extra='')=>`<button class="btn ${cls} ${txt?'':'icon'}" data-act="${act}" title="${esc(title)}" aria-label="${esc(title)}" ${extra}>${ic?I(ic):''}${txt}</button>`;
let toastTimer,side='',focusX=0,focusY=0;
function notify(msg){
 const t=$('#toast');($('#dialog').open?$('.dlgbody'):document.body).append(t);t.textContent=msg;t.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('on'),3400)
}
function modal(title,body,foot='',cls=''){
 if($('#toast'))document.body.append($('#toast'));
 let dialog=$('#dialog');dialog.className=cls;dialog.innerHTML=`<div class="dlghead"><h2>${esc(title)}</h2>${btn('close','X','Закрыть')}</div><div class="dlgbody">${body}</div>${foot?`<div class="dlgfoot">${foot}</div>`:''}`;
 if(!dialog.open)dialog.showModal();$('.dlgbody').scrollTop=0
}
function closeModal(){if($('#toast'))document.body.append($('#toast'));if($('#dialog').open)$('#dialog').close()}
function closeSide(){side='';document.body.dataset.side=side}
function drawHeader(){
 $('#header').innerHTML=`<div class="headleft"><button class="logo" data-act="datacom" title="Открыть Huawei Datacom" aria-label="К лабораторной Huawei Datacom">${logo}<span>NSCP</span></button><i class="sep"></i><button class="project" data-act="project" title="Проекты, импорт и экспорт">${I('FolderClosed',19)}<span>${esc(lab.title)}</span>${I('ChevronDown',16)}</button></div>
 <nav>${btn('datacom','FlaskConical','Вернуться в Huawei Datacom','eNSP')+btn('map','Network','Топология','Топология',mode==='map'?'on':'')+btn('physical','Server','Физический вид','Физический вид',mode==='physical'?'on':'')}</nav>
 <div class="headright">${btn('labs','GraduationCap','Лабораторные','<span>Лабораторные</span>','on labbtn')+btn('help','CircleHelp','Как работать')+btn('terminal','SquareTerminal','Консоль','<span>Консоль</span>','border')+btn('save','Save','Сохранить проект на компьютер','<span>Сохранить</span>','primary')}</div>`
}
function drawPalette(){
 const card=(kind,n,title,sub)=>`<button draggable="true" data-add="${kind},${n}" class="card" title="Добавить на схему">${art({kind,n})}<span><b>${title}</b><small>${sub}</small></span>${I('GripVertical',16)}</button>`;
 $('#palette').innerHTML=`<div class="sectionhead"><h2>Оборудование</h2>${btn('left','PanelLeft','Скрыть панель')}</div>
 <div class="paletteScroll"><div class="vendors">${['c','h'].map(v=>`<button data-vendor="${v}" class="${v===vendor?'active':''}">${brand(v)} ${vendors[v]}</button>`).join('')}</div>
 <h3>Коммутаторы</h3>${[24,48].map(n=>card('sw',n,vendor==='c'?'2960X-'+n+'TS-L':'S5735-L'+n+'T4S-A1',n+' × GE  ·  4 × SFP')).join('')}
 ${catalogCards(card)}<h3>Конечные устройства</h3>${card('pc',0,'Компьютер','PC')+card('book',0,'Ноутбук','Laptop')+card('srv',0,'Сервер','Server')}
 <h3>Кабели</h3>${Object.keys(cables).map(k=>`<button class="wire ${tool===k?'on':''}" data-act="${k}">${plug(k)}${cables[k]}<span>${{cu:'RJ-45',fo:'SFP',co:'COM'}[k]}</span></button>`).join('')}</div>
 <div class="footbtn">${btn('import','Upload','Импорт топологии','Импорт топологии','border wide')}</div>`;
}
function drawExercise(){
 const s=score(),{title,description,rules}=lab.task;
 $('#exercise').innerHTML=`<div class="sectionhead"><h2>Задание</h2><div class="spacer"></div>${btn('edit','SquarePen','Редактировать задание')+btn('right','PanelRight','Скрыть панель')}</div>
 <div class="taskScroll"><h1>${esc(title)}</h1>${description?`<p>${esc(description)}</p>`:''}
 ${rules.length?`<div class="progresshead"><b>Выполнено</b><strong>${s.percent}%</strong></div>
 <div class="progress"><div style="width:${s.percent}%"></div></div>
 <div class="meta"><span>${s.count} из ${rules.length} этапов</span><span>${s.earned} / ${s.total} баллов</span></div>
 <div class="steps">${rules.map((r,i)=>{
  const ok=success(r),active=i===expanded;
  return `<div class="step ${ok?'done':''} ${active?'expanded':''}"><button data-step="${i}" aria-expanded="${active}"><span class="tick">${ok?I('Check',14):i+1}</span><span>${esc(r.label)}<small>${r.w} ${r.w%10===1&&r.w%100!==11?'балл':r.w%10>=2&&r.w%10<=4&&!(r.w%100>=12&&r.w%100<=14)?'балла':'баллов'}</small></span>${I(active?'ChevronUp':'ChevronDown',16)}</button>${active?`<div class="checks">${r.tests.map(t=>`<div class="${passesTest(t)?'pass':''}">${I(passesTest(t)?'CircleCheck':'Circle',15)}${esc(condition(t))}</div>`).join('')}</div>`:''}</div>`}).join('')}</div>
 ${s.percent===100?`<div class="complete">${I('BadgeCheck',22)} Задание выполнено!</div>`:btn('hint','Lightbulb','Показать подсказку','Подсказка','hint')}
 `:`<div class="emptytask">${I('ListChecks',41)}<p>Добавьте устройства и укажите, какие соединения и настройки нужно проверить.</p>${btn('edit','Plus','Создать задание','Создать задание','primary')}</div>`}</div>
 <div class="footbtn">${btn('edit','SquarePen','Конструктор заданий','Конструктор заданий','border wide')}</div>`
}
function wireMap(e,index){
 const a=device(e.a),b=device(e.b),x=a.x,y=a.y,u=b.x,v=b.y,dx=u-x,dy=v-y,up=enabled(e),col=up?colors[e.k]:'#939eb1';
 const sameRow=Math.abs(dy)<45,both=chassis(a)&&chassis(b),aligned=chassis(a)!==chassis(b)&&Math.abs(dx)<65&&Math.abs(dy)>125;
 const x1=aligned&&chassis(a)?u:x,x2=aligned&&chassis(b)?x:u;
 const mid=(y+v)/2,mx=(x1+x2)/2;
 const path=sameRow||aligned?`M${x1} ${y} L${x2} ${v}`:`M${x} ${y} C${x} ${mid} ${u} ${mid} ${u} ${v}`;
 const span=Math.hypot(dx,dy),trunk=both&&pcfg(a,e.p).mode==='trunk'&&pcfg(b,e.q).mode==='trunk';
 let badges='';
 const label=(x,y,t,cls='')=>`<button data-edge="${index}" class="linklabel ${cls}" style="${at(x,y)}">${esc(t)}</button>`;
 if(sameRow&&both&&span>=310){
  badges=label(x+Math.sign(dx)*115,mid-20,port(a,e.p))+label(u-Math.sign(dx)*115,mid-20,port(b,e.q))+label(mx,mid+17,up?trunk?'Trunk':router(a)&&router(b)&&sim.adj(a).some(n=>n.peer.d===b)?'OSPF · FULL':e.k==='fo'?'SFP':'RJ-45':'Down','trunk')
 }else if(span>130){
  const d=chassis(a)?a:b,p=chassis(a)?e.p:e.q;
  badges=label(mx+(aligned?43:0),mid,up?port(d,p):'Down')
 }
 let leds='';
 if(aligned||sameRow&&both&&span>295){
  const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="5" fill="${up?'#10bc83':'#f04d4d'}" stroke="white" stroke-width="2"/>`;
  leds=aligned?dot(x1,y+Math.sign(dy)*(sw(a)?39:41))+dot(x2,v-Math.sign(dy)*(sw(b)?39:41)):dot(x1+Math.sign(dx)*88,y)+dot(x2-Math.sign(dx)*88,v)
 }
 return `<svg class="logicalwire" overflow="visible" width="1" height="1"><path d="${path}" stroke="${col}" fill="none" stroke-width="3.3" ${e.k==='co'||!up?'stroke-dasharray="9 6"':''}/><path d="${path}" data-edge="${index}" stroke="transparent" fill="none" stroke-width="15"/>${leds}</svg>${badges}`
}
function topology(){
 const zones=lab.zones.map((z,i)=>{
  const ds=z.ids.map(device).filter(Boolean);if(ds.length<2)return '';
  const xs=ds.map(d=>d.x),ys=ds.map(d=>d.y),x=Math.min(...xs)-94,y=Math.min(...ys)-70,w=Math.max(...xs)-x+203,h=Math.max(...ys)-y+70;
  if(h>285||w>1260)return '';
  return `<div class="zone z${i%2}" style="${at(x,y)}width:${w}px;height:${h}px"><span><b>${esc(z.label)}</b>${esc(z.sub)}</span></div>`
 }).join('');
 return zones+(showWires?lab.edges.map(wireMap).join('')+antennaWires():'')+lab.nodes.map(d=>{
  const note=router(d)||ctrl(d)?model(d):ap(d)?sim.air.get(d.id).config.ssid:sw(d)?(vendor==='c'?'Catalyst 2960X':model(d).replace('-A1','')):(d.ip||model(d));
  return `<button data-node="${d.id}" class="node gear-${d.kind} ${chassis(d)?'switch':ap(d)||d.wifi?'miniNode':'hostnode'} ${sel===d.id?'sel':''}" style="${at(d.x,d.y)}" title="${esc(d.name+' · '+model(d))}">${art(d)}<span><b>${esc(d.name)}</b><small>${esc(note)}</small></span></button>`
 }).join('')
}
function drawWorld(){
 const world=$('#world');world.innerHTML=mode==='map'?topology():rack();
 $('#canvas').className=`${device(termId)?'withterm ':''}${mode} ${tool==='pan'?'pan':''} ${cables[tool]?'connecting':''}`;
 if(!lab.nodes.length)world.innerHTML=`<div class="emptyarea">${I('Network',54)}<h2>Соберите свою сеть</h2><p>Перетащите устройство на поле или нажмите на него в каталоге.</p>${btn('left','Plus','Добавить устройство','Оборудование','primary openpalette')}</div>`;
 transform()
}
function canvasOffset(){
 if(!device(termId)||largeTerm||window.innerWidth>=1061)return 0;
 const h=$('#canvas').clientHeight;
 return Math.min(465,Math.max(220,h*.48))*.5+4
}
function transform(){
 const w=$('#canvas').clientWidth,h=$('#canvas').clientHeight;
 const lift=canvasOffset();const room=lift?h-lift*2-38:h-150;const base=mode==='map'?Math.min(1.25,(w-24)/720,room/594):Math.min(1.35,(w-18)/1005,(room-8)/Math.max(240,rackHeight));
 scale=clamp(base,lift?.21:.36,1.35)*zoom;
 if(!lab.nodes.length)scale=.95;
 $('#world').style.transform=`translate(${pan.x}px,${pan.y-lift}px) scale(${scale}) translate(${-focusX}px,${-focusY}px)`;
 $('#canvas').style.backgroundPosition=`${pan.x-focusX*scale}px ${pan.y-focusY*scale}px`;
 if($('#zoom'))$('#zoom').textContent=Math.round(zoom*100)+'%'
}
function fit(){
 zoom=1;pan={x:0,y:0};focusX=focusY=0;transform();
 if(mode==='map'&&lab.nodes.length){
  const l=lab.nodes,loX=Math.min(...l.map(d=>d.x-100)),hiX=Math.max(...l.map(d=>d.x+(chassis(d)||ap(d)||d.wifi?104:210))),loY=Math.min(...l.map(d=>d.y-88)),hiY=Math.max(...l.map(d=>d.y+88));
  if(loX < -365||hiX>365||loY< -300||hiY>300){
   focusX=(loX+hiX)/2;focusY=(loY+hiY)/2;
   zoom=clamp(Math.min(1,($('#canvas').clientWidth-30)/(hiX-loX)/scale,($('#canvas').clientHeight-134)/(hiY-loY)/scale),.04,1)
  }
 }
 transform()
}
function drawTools(){
 const div='<i class="sep"></i>';
 $('#tools').innerHTML=`<div class="float tools">${btn('select','MousePointer2','Выбор и перемещение','',tool==='select'?'on':'')+btn('pan','Hand','Двигать поле','',tool==='pan'?'on':'')+btn('cu','Cable','Подключить кабель','',cables[tool]?'on':'')+div+btn('undo','Undo2','Отменить (Ctrl+Z)','','',past.length?'':'disabled')+btn('redo','Redo2','Повторить (Ctrl+Y)','','',future.length?'':'disabled')+div+btn('delete','Trash2','Удалить выбранное устройство','','',device(sel)?'':'disabled')}</div>
 ${btn('left','PanelLeft','Оборудование','<span>Оборудование</span>','float sideleft')+btn('right','PanelRight','Задание','<span>Задание · '+score().percent+'%</span>','float sideright')}`;
 $('#viewbar').innerHTML=`<div class="float zoom">${btn('minus','Minus','Уменьшить')}<button id="zoom" data-act="fit" title="Вписать схему">${Math.round(zoom*100)}%</button>${btn('plus','Plus','Увеличить')+div+btn('fit','Scan','Вписать в экран')}</div>
 <div class="float visibility">${btn('ping','Activity','Проверить путь','Ping')+btn('wires',showWires?'Eye':'EyeOff','Показать или скрыть кабели',showWires?'Кабели':'Скрыты')}</div>`;
 const pick=pending?device(pending.id):null;
 $('#tip').innerHTML=cables[tool]?`<div class="float tip">${plug(tool)}<span>${pick?esc(pick.name)+' · '+port(pick,pending.p)+' — выберите второй порт':cables[tool]+' · выберите первый порт'}</span>${btn('select','X','Отмена')}</div>`:''
}
function drawFooter(){
 $('#footer').innerHTML=`<span class="autosave">${I(offlineWarning?'CircleAlert':'CloudCheck',16)}${offlineWarning?'Скачайте копию':'Сохранено в браузере'}</span>
 <div class="stats"><span>${I('Box',15)}Устройства <b>${lab.nodes.length}</b></span><span>${I('Cable',15)}Соединения <b>${lab.edges.length}</b></span></div>
 <div class="spacer"></div><span class="foothelp">${I('MousePointerClick',15)}${mode==='map'?'Двойной клик по устройству открывает консоль':'Нажмите два порта, чтобы соединить их'}</span>
 <button data-act="reset">${I('RotateCcw',15)} Начать заново</button>`
}
function render(){
 sim=simulate();persist();
 const scroll=[$('.paletteScroll')?.scrollTop||0,$('.taskScroll')?.scrollTop||0];
 drawHeader();drawPalette();drawExercise();drawWorld();drawTools();drawFooter();drawTerm();
 $('.paletteScroll').scrollTop=scroll[0];$('.taskScroll').scrollTop=scroll[1]
}
