const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], cp=x=>structuredClone(x);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I=(n,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]}</svg>`;
const range=n=>Array.from({length:n},(_,i)=>i+1),clamp=(a,min,max)=>Math.min(max,Math.max(min,a));
const vendors={c:'Cisco',h:'Huawei'}, hosts={pc:'Компьютер',book:'Ноутбук',srv:'Сервер'};
const cables={cu:'Витая пара',fo:'Оптоволокно',co:'Консольный'}, colors={cu:'#2874f5',fo:'#ef9516',co:'#00b7b1'};
const sw=d=>d?.kind==='sw',model=(d,v=vendor)=>sw(d)?(v==='c'?'Catalyst 2960X-'+d.n+'TS-L':'S5735-L'+d.n+'T4S-A1'):managed(d)?profile(d,v)[0]:hosts[d.kind];
const port=(d,p,v=vendor)=>p===-1?(managed(d)?'Console':'RS-232'):router(d)?(v==='c'?'Gi0/0/':'GE0/0/')+(p-1):ap(d)||ctrl(d)?'GE0/0/0':sw(d)?(v==='c'?'Gi1/0/':'GE0/0/')+p:'Eth0';
const ptype=(d,p,v=vendor)=>p===-1?'co':(sw(d)&&p>d.n||router(d)&&p>profile(d,v)[1])?'fo':'cu';
const ports=d=>router(d)?[-1,...rports(d)]:sw(d)?[-1,...range(d.n+4)]:[0,-1];
const pcfg=(d,p)=>router(d)&&p>0?d.l3.ifs[p]:d?.cfg?.[p]||{mode:'access',vlan:1,up:true,allow:vendor==='c'?'*':[1]};
const conf=(d,p,values)=>d.cfg[p]={...pcfg(d,p),...values};
const node=(id,kind,name,x,y,n=24,ip='',v=vendor)=>extendNode({id,kind,n:kind==='sw'||kind==='rt'?n:0,name,x,y,ip,bits:24,vlans:[1],cfg:{}},v);
const vlanOk=n=>Number.isInteger(n)&&n>=1&&n<=4094;
function validIP(ip,bits=24){
 if(typeof ip!=='string'||!Number.isInteger(bits)||bits<1||bits>30)return false;
 const b=ip.split('.');if(b.length!==4||!b.every(t=>/^(0|[1-9]\d{0,2})$/.test(t)&&+t<=255)||+b[0]===0||+b[0]===127||+b[0]>=224)return false;
 const size=2**(32-bits),host=intIP(ip)%size;
 return host!==0&&host!==size-1
}
const intIP=ip=>ip.split('.').reduce((n,b)=>n*256+Number(b),0);
const net=(a,b)=>Math.floor(intIP(b.ip)/2**(32-a.bits));
const hit=(e,id,p)=>e.a===id&&e.p===p||e.b===id&&e.q===p;
const device=id=>lab.nodes.find(d=>d.id===id);
const edgeAt=(id,p)=>lab.edges.find(e=>hit(e,id,p));
const other=(e,id)=>id===e.a?[device(e.b),e.q]:[device(e.a),e.p];
const enabled=e=>e&&pcfg(device(e.a),e.p).up&&pcfg(device(e.b),e.q).up;
const passes=(d,p,v)=>{const c=pcfg(d,p);return c.up&&d.vlans.includes(v)&&(c.mode==='access'?c.vlan===v:c.allow==='*'||c.allow.includes(v))};
const types={link:'Соединение портов',vlan:'Создана VLAN',access:'Порт доступа в VLAN',trunk:'VLAN разрешена на транке',ip:'Адрес и префикс',ping:'Связь между узлами',name:'Имя устройства',up:'Состояние порта'};
function passesTest(t){
 const a=device(t.a),b=device(t.b);if(!a)return false;
 const c=pcfg(a,t.p);
 if(Object.hasOwn(moreTypes,t.kind))return extraCheck(t,a,b);
 switch(t.kind){
 case 'link':{let e=edgeAt(a.id,t.p);return !!e&&hit(e,t.b,t.q)}
 case 'vlan':return a.vlans.includes(t.v);
 case 'access':case 'trunk':return c.mode===t.kind&&passes(a,t.p,t.v);
 case 'ip':return a.ip+'/'+a.bits===t.value;
 case 'ping':return ping(a,b);
 case 'name':return a.name===t.value;
 case 'up':return c.up===(t.value==='up');
 default:return false
 }
}
const success=r=>r.tests.length>0&&r.tests.every(passesTest);
function score(){
 const rules=lab.task.rules,total=rules.reduce((m,r)=>m+r.w,0),done=rules.filter(success),earned=done.reduce((m,r)=>m+r.w,0);
 return {percent:total?earned===total?100:Math.min(99,Math.round(earned*100/total)):0,total,earned,count:done.length}
}
function condition(t){
 const a=device(t.a),b=device(t.b);if(!a||(['link','ping'].includes(t.kind)&&!b))return 'Устройство удалено';
 if(Object.hasOwn(moreTypes,t.kind))return extraLabel(t,a,b);
 const label=a.name+' '+port(a,t.p),v='VLAN '+t.v;
 return {link:label+' ↔ '+b?.name+' '+(b?port(b,t.q):''),vlan:a.name+' · '+v,access:label+' · access '+v,trunk:label+' · trunk '+v,ip:a.name+' · '+t.value,ping:a.name+' ↔ '+b?.name+' · ping',name:a.name+' → '+t.value,up:label+' · '+t.value}[t.kind]
}
function blank(title='Новая топология'){
 return {title,nodes:[],edges:[],zones:[],seq:1,task:{title:'Моё задание',description:'',rules:[]}}
}
function demo(v){
 const l=blank('Офисная сеть');
 const a=node(1,'sw','SW1',-186,0),b=node(2,'sw','SW2',186,0);
 const clients=[[-237,-206],[135,-206],[-237,206],[135,206]].map(([x,y],i)=>node(i+3,'pc','PC'+(i+1),x,y,0,'192.168.'+(i<2?10:20)+'.'+(i%2+11)));
 l.nodes=[a,b,...clients];l.seq=7;
 l.edges=[{a:1,p:25,b:2,q:25,k:'fo'},...clients.map((d,i)=>({a:i%2+1,p:i<2?1:2,b:d.id,q:0,k:'cu'}))];
 for(const d of [a,b]){
  d.vlans.push(10,20);
  for(const p of [1,2,25])d.cfg[p]={mode:p===25?'trunk':'access',vlan:p===1?10:p===2?20:1,up:true,allow:p===25?(d===a?[10,20]:[10]):v==='c'?'*':[1]};
 }
 l.zones=[{ids:[3,4],label:'VLAN 10',sub:'Продажи'},{ids:[5,6],label:'VLAN 20',sub:'Бухгалтерия'}];
 const test=(kind,a,p,v)=>({kind,a,p,v});
 l.task={title:'Настройка VLAN',description:'Объедините два коммутатора транком. Настройте связь между компьютерами каждого отдела.',rules:[
 {label:'Соедините SW1 и SW2',w:15,tests:[{kind:'link',a:1,p:25,b:2,q:25}]},
 {label:'Создайте VLAN 10 и 20',w:20,tests:[1,2].flatMap(i=>[test('vlan',i,0,10),test('vlan',i,0,20)])},
 {label:'Настройте порты доступа',w:25,tests:[1,2].flatMap(i=>[test('access',i,1,10),test('access',i,2,20)])},
 {label:'Разрешите обе VLAN на транке',w:25,tests:[1,2].flatMap(i=>[test('trunk',i,25,10),test('trunk',i,25,20)])},
 {label:'Проверьте связь внутри отделов',w:15,tests:[{kind:'ping',a:3,b:4},{kind:'ping',a:5,b:6}]}
 ]};return l
}
let vendor='c',lab,initial,mode='map',tool='select',pending=null,sel=null,termId=null,zoom=1,pan={x:0,y:0},scale=1,showWires=true,expanded=-1;
let past=[],future=[],sessions={},projects={},offlineWarning=false;
const STORAGE='nscp.labs.v3';
function persist(){
 projects[vendor]={lab,initial};
 try{localStorage.setItem(STORAGE,JSON.stringify({vendor,projects}));return true}catch{offlineWarning=true;return false}
}
function load(){
 try{const s=JSON.parse(localStorage.getItem(STORAGE));if(s&&['c','h'].includes(s.vendor)){vendor=s.vendor;for(const v of ['c','h'])if(s.projects[v]){validate(s.projects[v].lab,v);validate(s.projects[v].initial,v);projects[v]=s.projects[v]}}}catch{projects={}}
 lab=projects[vendor]?.lab||demo(vendor);initial=projects[vendor]?.initial||cp(lab);
}
function remember(){past.push(cp({lab,initial}));if(past.length>60)past.shift();future=[]}
function undo(back){
 const from=back?past:future,to=back?future:past;
 if(!from.length)return;
 to.push(cp({lab,initial}));({lab,initial}=from.pop());sessions={};termId=null;sel=null;pending=null;expanded=-1;render()
}
function validate(l,v=vendor){
 const ok=b=>{if(!b)throw Error('Файл содержит неверные данные')},str=(s,n)=>typeof s==='string'&&s.length<=n;
 ok(str(l.title,90)&&Array.isArray(l.nodes)&&l.nodes.length<=100&&Array.isArray(l.edges)&&l.edges.length<=1500&&Number.isSafeInteger(l.seq)&&l.seq>0&&l.seq<1e8);
 let by=new Map(),taken=new Set();
 for(const d of l.nodes){
  ok(d&&Number.isInteger(d.id)&&d.id>0&&d.id<l.seq&&!by.has(d.id)&&['sw','book','pc','srv','rt','isp','ac','ap'].includes(d.kind)&&str(d.name,32)&&/^[\p{L}\d._-]+$/u.test(d.name)&&[d.x,d.y].every(x=>Number.isFinite(x)&&Math.abs(x)<50000));
  checkExtra(d,v,ok);ok((sw(d)?[24,48]:d.kind==='rt'?[2,3]:[0]).includes(d.n)&&Array.isArray(d.vlans)&&d.vlans.every(vlanOk)&&d.vlans.includes(1)&&Number.isInteger(d.bits)&&d.bits>0&&d.bits<=30&&(d.ip===''||validIP(d.ip,d.bits)));
  ok(d.cfg&&typeof d.cfg==='object'&&!Array.isArray(d.cfg));
  for(const [p,c] of Object.entries(d.cfg))ok(sw(d)&&ports(d).includes(+p)&&+p>0&&vlanOk(c.vlan)&&['access','trunk'].includes(c.mode)&&typeof c.up==='boolean'&&(c.allow==='*'||Array.isArray(c.allow)&&c.allow.every(vlanOk)));
  by.set(d.id,d)
 }
 for(const e of l.edges){
  const a=by.get(e.a),b=by.get(e.b);ok(a&&b&&a!==b&&ports(a).includes(e.p)&&ports(b).includes(e.q)&&ptype(a,e.p,v)===e.k&&ptype(b,e.q,v)===e.k&&(e.k!=='co'||managed(a)!==managed(b)));
  for(const k of [e.a+'-'+e.p,e.b+'-'+e.q]){ok(!taken.has(k));taken.add(k)}
 }
 ok(Array.isArray(l.zones)&&l.zones.length<12&&l.zones.every(z=>str(z.label,32)&&str(z.sub,32)&&Array.isArray(z.ids)&&z.ids.every(Number.isInteger)));
 ok(str(l.task.title,100)&&str(l.task.description,1500)&&Array.isArray(l.task.rules)&&l.task.rules.length<=80);
 for(const r of l.task.rules){
  ok(str(r.label,160)&&Number.isInteger(r.w)&&r.w>0&&r.w<=999&&Array.isArray(r.tests)&&r.tests.length>0&&r.tests.length<=100);
  for(const t of r.tests){
   ok(Object.hasOwn(types,t.kind)&&Number.isInteger(t.a)&&[t.p,t.b,t.q,t.v].every(x=>x===undefined||Number.isInteger(x))&&(t.value===undefined||str(t.value,64)));
   const a=by.get(t.a),b=by.get(t.b);
   if(['static','learned','ifip'].includes(t.kind))ok(typeof t.value==='string'&&parsePrefix(t.value,t.kind==='ifip')&&(!a||router(a))&&(t.kind!=='static'||isUnicast(t.via)));
   if(t.kind==='ospf')ok((!a||router(a))&&(!b||router(b)));
   if(['vlan','access','trunk'].includes(t.kind))ok(vlanOk(t.v)&&(!a||sw(a)));
   if(['access','trunk','up'].includes(t.kind)&&a)ok(t.p>0&&(sw(a)||t.kind==='up'&&router(a))&&ports(a).includes(t.p));
   if(t.kind==='link'&&a&&b)ok(a!==b&&ports(a).includes(t.p)&&ports(b).includes(t.q)&&ptype(a,t.p,v)===ptype(b,t.q,v));
  }
 }
 return l
}
