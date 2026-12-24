let draft=null,editing=-1,tempRule=null,keepStart=false;
const secondary=btn('close','','Отмена','Отмена','border'),primary=(act,title,ic='')=>btn(act,ic,title,title,'primary');
const field=(label,inner,wide=false)=>`<label class="field ${wide?'full':''}"><span>${label}</span>${inner}</label>`;
const input=(id,value='',max=32,extra='')=>`<input id="${id}" value="${esc(value)}" maxlength="${max}" ${extra}>`;
const select=(id,arr,v)=>`<select id="${id}">${arr.map(([k,n])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
const val=id=>$('#'+id)?.value.trim()||'';
function error(msg){let n=$('#error');if(n){n.textContent=msg;n.scrollIntoView({block:'nearest'})}else notify(msg)}
function startEditor(){
 draft=cp(lab.task);keepStart=initial.nodes.length>0&&initial.task.rules.length>0&&lab.nodes.every(n=>initial.nodes.some(t=>n.id===t.id))&&initial.nodes.length===lab.nodes.length;
 editor()
}
function readDraft(){
 draft.title=val('tasktitle');draft.description=val('desc');keepStart=!!$('#keep')?.checked
}
function editor(){
 const sum=draft.rules.reduce((n,r)=>n+r.w,0);
 modal('Конструктор заданий',`
 <div class="fields">${field('Название задания',input('tasktitle',draft.title,100),true)+field('Инструкция для ученика',`<textarea rows="2" id="desc" maxlength="1500">${esc(draft.description)}</textarea>`,true)}</div>
 <div class="ruleheader"><b>Критерии проверки</b><span>Всего баллов <strong>${sum}</strong></span></div>
 <div class="rulelist">${draft.rules.map((r,i)=>`<div class="rule"><span class="num">${i+1}</span><div><b>${esc(r.label)}</b><small>Условий для проверки · ${r.tests.length}</small></div><strong>${r.w} б.</strong><button title="Изменить" data-rule="${i}">${I('SquarePen')}</button><button title="Удалить" data-remrule="${i}">${I('Trash2',17)}</button></div>`).join('')}</div>
 ${btn('newrule','Plus','Добавить этап','Добавить этап','wide dashed')}
 <div class="notebox">${I('Info')}<span>Процент равен доле набранных баллов. Для зачёта этапа должны выполняться все его условия.</span></div>
 <label class="checkline"><input type="checkbox" id="keep" ${keepStart?'checked':''}>Сохранить прежнее начальное состояние</label>
 <small>Снимите флажок, чтобы ученики начинали с текущей схемы и настроек.</small><div id="error"></div>`,secondary+primary('savetask','Сохранить задание','Check'),'broad')
}
function saveTask(){
 readDraft();if(!draft.title)return error('Укажите название задания.');
 const start=keepStart?initial:lab;
 if(draft.rules.some(r=>r.tests.some(t=>[t.a,t.b].some(id=>id&&(!device(id)||!start.nodes.some(x=>x.id===id))))))return error('Для части условий отсутствует устройство на текущей или начальной схеме. Обновите условия либо снимите флажок.');
 remember();lab.task=cp(draft);initial=cp(start);initial.title=lab.title;initial.task=cp(draft);expanded=-1;closeModal();render();notify('Задание и начальная схема сохранены.')
}
function editRule(index=-1){
 readDraft();if(!lab.nodes.length)return error('Сначала добавьте на схему хотя бы одно устройство.');
 if(index<0&&draft.rules.length>=80)return error('В одном задании можно создать до 80 этапов.');
 editing=index;tempRule=index<0?{label:'',w:10,tests:[]}:cp(draft.rules[index]);
 modal(index<0?'Новый этап':'Изменить этап',`<div class="fields titles">${field('Название этапа',input('label',tempRule.label,160))+field('Баллы',input('weight',tempRule.w,3,'type="number" min="1" max="999"'))}</div>
 <div id="testlist"></div><h3>Новое условие</h3><div class="fields" id="criteria">${field('Что проверять',select('kind',Object.entries(types),'link'),true)}<div id="testfields"></div></div><div id="error"></div>${btn('addtest','Plus','Добавить условие','Добавить условие','wide dashed')}`,btn('backtask','','Отменить изменения этапа','Отмена','border')+primary('saverule','Готово','Check'),'broad');
 drawTests();drawTestFields()
}
function drawTests(){
 $('#testlist').innerHTML=tempRule.tests.map((t,i)=>`<div class="testrow">${I('CircleCheck',16)}<span>${esc(condition(t))}</span><button data-remtest="${i}">${I('X',17)}</button></div>`).join('')
}
function drawTestFields(reset=false){
 const k=val('kind'),list=lab.nodes.filter(d=>candidate(k,d));
 const opts=ds=>ds.map(d=>[d.id,d.name]);
 const first=list.find(d=>d.id===+val('a'))||list[0],others=k==='wifi'?lab.nodes.filter(ap):list.filter(d=>d!==first),second=others.find(d=>d.id===+val('b'))||others[0];
 const portList=d=>ports(d).filter(p=>p!==-1||k==='link').map(p=>[p,port(d,p)]);
 const hasB=['link','ping','ospf','wifi'].includes(k),hasPort=['link','access','trunk','up','ifip'].includes(k);
 if(!first||hasB&&!second){$('#testfields').innerHTML='<p class="full">Для этого условия недостаточно подходящих устройств.</p>';return}
 const fld=(key,label,arr,current)=>field(label,select(key,arr,current));
 $('#testfields').innerHTML=fld('a','Устройство',opts(list),first.id)+(hasPort?fld('p','Интерфейс',portList(first),reset?undefined:val('p')||portList(first).find(([p])=>p>=0)?.[0]):'')+(hasB?fld('b','Второе устройство',opts(others),second.id):'')+(k==='link'?fld('q','Второй интерфейс',portList(second),reset?undefined:val('q')||portList(second).find(([p])=>p>=0)?.[0]):'')+(['access','trunk','vlan'].includes(k)?field('VLAN ID',input('target',reset?10:val('target')||10,4)):'')+(['ip','name'].includes(k)?field(k==='ip'?'IPv4 / префикс':'Ожидаемое имя',input('target',k==='ip'?(first.ip||'192.168.1.10')+'/'+first.bits:first.name)):'')+(k==='up'?fld('target','Состояние',[['up','Включён'],['down','Выключен']],'up'):'')+extraFields(k);
 if(reset)for(const id of ['p','q'])if(val(id)==='-1')$('#'+id).selectedIndex=1
}
function addTest(){
 const k=val('kind'),a=device(+val('a')),b=device(+val('b')),p=+val('p'),q=+val('q'),target=val('target');
 if(!a)return error('Выберите другое условие.');
 const t={kind:k,a:a.id};if(b)t.b=b.id;if($('#p'))t.p=p;if($('#q'))t.q=q;
 if(k==='link'&&(ptype(a,p)!==ptype(b,q)||p===-1&&managed(a)===managed(b)))return error('Нужны совместимые порты.');
 if(['vlan','access','trunk'].includes(k)){if(!vlanOk(+target))return error('Укажите VLAN от 1 до 4094.');t.v=+target}
 if(['name','ip','up'].includes(k)){
  if(k==='ip'){const [ip,bits,...rest]=target.split('/');if(rest.length||!validIP(ip,+bits))return error('Укажите IPv4 и префикс, например 192.168.1.10/24.');t.value=ip+'/'+Number(bits)}
  else{if(k==='name'&&!/^[\p{L}\d._-]{1,32}$/u.test(target))return error('Проверьте имя без пробелов.');t.value=target}
 }
 if(['static','learned','ifip'].includes(k)){
  const prefix=parsePrefix(val('prefix'),k==='ifip');if(!prefix)return error('Проверьте IPv4 и длину префикса.');
  t.value=prefix.ip+'/'+prefix.bits;
  if(k==='static'){t.via=val('nexthop');if(!isUnicast(t.via))return error('Неверный адрес следующего узла.')}
 }
 if(tempRule.tests.length>=100)return error('Лимит условий в этапе достигнут.');
 if(tempRule.tests.some(x=>condition(x)===condition(t)))return error('Условие уже добавлено.');
 tempRule.tests.push(t);$('#error').textContent='';drawTests();if(!val('label'))$('#label').value=types[k]+' · '+a.name
}
function saveRule(){
 if(!tempRule.tests.length)addTest();if(!tempRule.tests.length)return;
 const w=+val('weight'),label=val('label');
 if(!label||!Number.isInteger(w)||w<1||w>999)return error('Введите название и от 1 до 999 баллов.');
 draft.rules[editing<0?draft.rules.length:editing]={...cp(tempRule),w,label};editor()
}
function hint(){
 const r=lab.task.rules.find(r=>!success(r));if(!r)return;
 const t=r.tests.find(t=>!passesTest(t)),d=device(t.a);if(!d)return notify('Восстановите удалённое устройство.');
 if(Object.hasOwn(moreTypes,t.kind))return extraHint(t,d);
 const c=vendor==='c',p=port(d,t.p),k=t.kind;
 let code='',msg='Разверните этап в панели задания и проверьте каждое условие.';
 if(['trunk','vlan','access','up'].includes(k)){
  msg='Откройте консоль '+d.name+'. Пример для начального режима CLI';
  code=(c?'enable\nconfigure terminal':'system-view')+'\n';
  if(k!=='up')code+=(c?'vlan '+t.v+'\nexit':'vlan batch '+t.v)+'\n';
  if(k!=='vlan')code+='interface '+p+'\n';
  code+=k==='trunk'?(c?'switchport mode trunk\nswitchport trunk allowed vlan add ':'port link-type trunk\nport trunk allow-pass vlan ')+t.v:k==='access'?(c?'switchport mode access\nswitchport access vlan ':'port link-type access\nport default vlan ')+t.v:k==='up'?(t.value==='down'?'shutdown':c?'no shutdown':'undo shutdown'):''
 }else if(k==='link')msg='Перейдите в физический вид и нажмите нужные разъёмы по очереди. Занятый разъём можно освободить нажатием.';
 else if(k==='ping'){msg='Проверьте порты доступа, VLAN на обоих концах транка, IP-адреса и префиксы. Связь проверяется автоматически.';code='ping '+(device(t.b)?.ip||'адрес_назначения')}
 else msg='Нажмите устройство на схеме, затем измените его параметры.';
 modal('Подсказка',`<h2>${esc(r.label)}</h2><p>${esc(condition(t))}</p><p>${esc(msg)}</p>${code?`<pre>${esc(code)}</pre>`:''}`,secondary+(code?`<button class="btn primary" data-cli="${d.id}">${I('SquareTerminal')} Консоль ${esc(d.name)}</button>`:primary('physical','К портам','Server')))
}
