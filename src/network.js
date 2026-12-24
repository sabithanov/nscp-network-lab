// Layer 3 device profiles. Only the training ports are exposed.
const router=d=>d?.kind==='rt'||d?.kind==='isp',ctrl=d=>d?.kind==='ac',ap=d=>d?.kind==='ap';
const chassis=d=>sw(d)||router(d)||ctrl(d),managed=d=>chassis(d)||ap(d);
const client=d=>['pc','book'].includes(d?.kind);
const profile=(d,v=vendor)=>d.kind==='isp'?['ISP Edge',4,2]:ctrl(d)?[v==='c'?'Catalyst 9800-L':'AC6508',1,0]:ap(d)?[v==='c'?'Catalyst 9115AX':'AirEngine 5761-11',1,0]:v==='c'?(d.n===2?['ISR 4321',2,0]:['ISR 4331',2,1]):(d.n===2?['AR6121E',2,1]:['AR6140E',5,4]);
const rport=()=>({ip:'',bits:24,up:true,area:null,cost:1,passive:false,relay:''});
const rports=d=>Object.keys(d.l3.ifs).map(Number);
function extendNode(d,v=vendor){
 if(router(d)){
  const [,a,b]=profile(d,v);
  d.l3={ifs:Object.fromEntries(range(a+b).map(i=>[i,rport()])),rid:'',pid:1,routes:[],pools:[],dhcp:true};
 }
 if(ap(d)||ctrl(d))d.air={ssid:'NSCP-Lab',key:'',ctrl:0,on:true,channel:6};
 return d
}
const ipText=n=>[24,16,8,0].map(b=>(n>>>b)&255).join('.');
const ipOK=x=>typeof x==='string'&&/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(x)&&x.split('.').every(s=>+s<256);
const isUnicast=x=>ipOK(x)&&+x.split('.')[0]>0&&+x.split('.')[0]<224&&!x.startsWith('127.');
const baseIP=(ip,bits)=>Math.floor(intIP(ip)/2**(32-bits))*2**(32-bits);
const sameNet=(ip,other,bits)=>baseIP(ip,bits)===baseIP(other,bits);
const maskText=bits=>ipText(2**32-2**(32-bits));
function readBits(s,wild=false){
 if(/^\d+$/.test(String(s)))return +s;
 if(!ipOK(s))return -1;
 const num=wild?4294967295-intIP(s):intIP(s);
 return range(33).map(i=>i-1).find(n=>intIP(maskText(n))===num)??-1
}
function parsePrefix(x,address=false){
 const [ip,p,...rest]=x.trim().split('/'),bits=readBits(p);
 if(rest.length||!ipOK(ip)||!Number.isInteger(bits)||bits<0||bits>32||address&&!validIP(ip,bits)||!address&&baseIP(ip,bits)!==intIP(ip))return null;
 return {ip,bits}
}
const parseArea=s=>String(s).trim()===''?null:ipOK(s)?intIP(s):/^\d+$/.test(s)&&Number(s)<=4294967295?Number(s):NaN;
const subnetStr=r=>ipText(baseIP(r.ip,r.bits))+'/'+r.bits;
const routeSpecOK=t=>t&&ipOK(t.ip)&&Number.isInteger(t.bits)&&t.bits>=0&&t.bits<=32&&intIP(t.ip)===baseIP(t.ip,t.bits)&&isUnicast(t.via);
function poolOK(t){
 if(!t||typeof t.name!=='string'||!/^[\p{L}\d_.-]{1,30}$/u.test(t.name)||!Array.isArray(t.except)||t.except.length>100||!t.except.every(x=>Array.isArray(x)&&x.length===2&&x.every(ipOK)&&intIP(x[1])>=intIP(x[0])))return false;
 if(!t.ip)return t.ip===''&&(!t.gw||isUnicast(t.gw))&&(!t.dns||isUnicast(t.dns));
 return ipOK(t.ip)&&Number.isInteger(t.bits)&&t.bits>=1&&t.bits<=30&&baseIP(t.ip,t.bits)===intIP(t.ip)&&(!t.gw||validIP(t.gw,t.bits)&&sameNet(t.ip,t.gw,t.bits))&&(!t.dns||isUnicast(t.dns))&&(!t.from||validIP(t.from,t.bits)&&sameNet(t.ip,t.from,t.bits))&&(!t.to||validIP(t.to,t.bits)&&sameNet(t.ip,t.to,t.bits))&&(!t.from||!t.to||intIP(t.from)<=intIP(t.to))
}
const newPool=name=>({name,ip:'',bits:24,gw:'',from:'',to:'',dns:'',except:[]});
function checkExtra(d,v,ok){
 const bool=x=>typeof x==='boolean',str=(x,n)=>typeof x==='string'&&x.length<=n;
 if(d.gw)ok(isUnicast(d.gw));if(d.dns)ok(isUnicast(d.dns));if(d.auto!=null)ok(bool(d.auto));
 if(router(d)){
  const r=d.l3,[,c,f]=profile(d,v);
  ok(r&&r.ifs&&Object.keys(r.ifs).length===c+f&&(!r.rid||isUnicast(r.rid))&&Number.isInteger(r.pid)&&r.pid>=1&&r.pid<=65535&&bool(r.dhcp));
  for(const p of range(c+f)){
   const t=r.ifs[p];ok(t&&bool(t.up)&&bool(t.passive)&&Number.isInteger(t.cost)&&t.cost>=1&&t.cost<=65535&&(t.area===null||Number.isInteger(t.area)&&t.area>=0&&t.area<=4294967295)&&(!t.relay||isUnicast(t.relay))&&(t.ip===''||validIP(t.ip,t.bits)))
  }
  if(r.except!==undefined)ok(poolOK({...newPool('tmp'),except:r.except}));
  ok(Array.isArray(r.routes)&&r.routes.length<=128&&r.routes.every(routeSpecOK)&&Array.isArray(r.pools)&&r.pools.length<=32&&r.pools.every(poolOK))
 }
 if(ap(d)||ctrl(d)){const a=d.air;ok(a&&str(a.ssid,32)&&str(a.key,63)&&bool(a.on)&&Number.isInteger(a.ctrl)&&Number.isInteger(a.channel)&&a.channel>=1&&a.channel<=13)}
 if(d.wifi)ok(client(d)&&Number.isInteger(d.wifi.ap)&&str(d.wifi.ssid,32)&&str(d.wifi.key,63));
}
// Compute cable broadcast domains, switch VLANs, and wireless associations.
let sim;
function simulate(){
 const parent=new Map(),media=new Map(),air=new Map(),sessions=[],interfaces=[],routes=new Map(),neighbors=new Map(),leases=new Map(),routers=lab.nodes.filter(router);
 function root(x){let y=x;while(parent.has(y))y=parent.get(y);if(y!==x)parent.set(x,y);return y}
 function join(x,y){const a=root(x),b=root(y);if(a!==b)parent.set(a,b)}
 const key=(d,p)=>d.id+'@'+p;
 const domain=(d,p=0)=>media.has(key(d,p))?root(media.get(key(d,p))):null;
 for(const e of lab.edges){
  if(e.k==='co'||!enabled(e))continue;
  const a=device(e.a),b=device(e.b),x=pcfg(a,e.p),y=pcfg(b,e.q);
  if(sw(a)&&sw(b)){
   if(x.mode!==y.mode)continue;
   for(const v of a.vlans)if(passes(a,e.p,v)&&passes(b,e.q,v))join(key(a,v),key(b,v));
  }else if(sw(a)||sw(b)){
   const [s,p,c,h,q]=sw(a)?[a,e.p,x,b,e.q]:[b,e.q,y,a,e.p];
   if(c.mode==='access'&&passes(s,p,c.vlan))media.set(key(h,q),key(s,c.vlan))
  }else{
   media.set(key(a,e.p),key(a,e.p));media.set(key(b,e.q),key(a,e.p))
  }
 }
 for(const a of lab.nodes.filter(ap)){
  const w=device(a.air.ctrl),managedMode=!!a.air.ctrl,net=domain(a);
  let reason='';
  if(!a.air.on)reason='Радиомодуль выключен';
  else if(!net)reason='Нет соединения с сетью';
  else if(managedMode&&(!ctrl(w)||!w.air.on||domain(w)!==net))reason='Контроллер недоступен в этом сегменте';
  const config=managedMode&&ctrl(w)?w.air:a.air;
  air.set(a.id,{reason,config,net})
 }
 for(const h of lab.nodes.filter(client)){
  if(!h.wifi)continue;
  media.delete(key(h,0));
  const a=device(h.wifi.ap),radio=air.get(h.wifi.ap);
  let reason=!radio?'Нет точки доступа':radio.reason;
  if(!reason&&h.wifi.ssid!==radio.config.ssid)reason='Неверный SSID';
  if(!reason&&h.wifi.key!==radio.config.key)reason='Неверный учебный ключ Wi-Fi';
  if(!reason)media.set(key(h,0),radio.net);
  sessions.push({h,a,reason})
 }
 const table=d=>routes.get(d.id),adj=d=>neighbors.get(d.id);
 for(const d of routers){
  routes.set(d.id,[]);neighbors.set(d.id,[]);
  for(const p of rports(d)){
   const cfg=d.l3.ifs[p],net=domain(d,p);if(!cfg.up||!net||!cfg.ip)continue;
   const face={...cfg,d,p,net};interfaces.push(face);
   table(d).push({type:'C',ip:ipText(baseIP(cfg.ip,cfg.bits)),bits:cfg.bits,face,cost:0,rank:0})
  }
 }
 const faces=d=>interfaces.filter(f=>f.d===d);
 const direct=(d,ip)=>faces(d).find(f=>sameNet(f.ip,ip,f.bits));
 const routerId=d=>d.l3.rid||faces(d).map(f=>f.ip).sort((a,b)=>intIP(b)-intIP(a))[0]||'';
 for(const d of routers)for(const r of d.l3.routes){
  const face=direct(d,r.via);
  if(face&&!faces(d).some(f=>f.ip===r.via))table(d).push({...r,type:'S',face,cost:0,rank:vendor==='c'?1:60})
 }
 for(const f of interfaces){
  if(f.area===null||f.passive)continue;
  for(const g of interfaces){
   if(f.d===g.d||f.net!==g.net||g.passive||f.area!==g.area||f.ip===g.ip||f.bits!==g.bits||!sameNet(f.ip,g.ip,f.bits)||routerId(f.d)===routerId(g.d))continue;
   adj(f.d).push({face:f,peer:g,area:f.area})
  }
 }
 // Intra-area SPF. Edges carry local interface costs, stubs are advertised too.
 for(const src of routers){
  for(const area of new Set(adj(src).map(a=>a.area))){
   const pending=[{d:src,cost:0,first:null}],seen=new Set();
   while(pending.length){
    pending.sort((a,b)=>a.cost-b.cost);
    const {d,cost,first}=pending.shift();if(seen.has(d.id))continue;seen.add(d.id);
    if(first)for(const f of faces(d)){
     if(f.area!==area)continue;
     table(src).push({type:'O',ip:ipText(baseIP(f.ip,f.bits)),bits:f.bits,via:first.peer.ip,face:first.face,cost:cost+f.cost,rank:vendor==='c'?110:10,area})
    }
    for(const step of adj(d))if(step.area===area&&!seen.has(step.peer.d.id))pending.push({d:step.peer.d,cost:cost+step.face.cost,first:first||step})
   }
  }
  const sorted=table(src).sort((a,b)=>b.bits-a.bits||a.rank-b.rank||a.cost-b.cost),unique=new Set();
  routes.set(src.id,sorted.filter(t=>{const s=subnetStr(t);if(unique.has(s))return false;unique.add(s);return true}))
 }
 const best=(d,ip)=>table(d).find(r=>sameNet(r.ip,ip,r.bits));
 const lookup=(net,ip)=>{const matches=interfaces.filter(f=>f.net===net&&f.ip===ip);return matches.length===1?matches[0]:null};
 function forward(start,target){
  const hops=[],seen=new Set();
  const fail=reason=>({ok:false,hops,reason});
  let d=start;
  while(d){
   if(seen.has(d.id))return fail('Петля маршрутизации');seen.add(d.id);hops.push(d.name);
   if(d===target.d)return {ok:true,hops};
   const r=best(d,target.ip);if(!r)return fail('Нет маршрута на '+d.name);
   if(r.type==='C'){
    if(target.net!==r.face.net)return fail('Узел находится в другом сегменте');
    hops.push(target.d.name);return {ok:true,hops}
   }
   const next=lookup(r.face.net,r.via);
   if(!next)return fail('Сосед '+r.via+' недоступен с '+d.name);
   d=next.d
  }
  return fail('Шлюз недоступен')
 }
 const endpoints=lab.nodes.filter(d=>!router(d)&&!sw(d));
 const present=new Set([...interfaces.map(f=>f.ip),...endpoints.filter(d=>!d.auto&&d.ip).map(d=>d.ip)]);
 for(const h of endpoints){
  if(!h.auto)continue;
  const net=domain(h),old=h.ip;h.ip='';h.gw='';h.dns='';
  if(!net||h.released)continue;
  for(const gateway of interfaces.filter(f=>f.net===net)){
   let server=gateway.d;
   if(gateway.relay){
    const peer=interfaces.find(f=>f.ip===gateway.relay);
    if(!peer||!forward(gateway.d,peer).ok||!forward(peer.d,gateway).ok)continue;
    server=peer.d
   }
   if(!server.l3.dhcp)continue;
   const pool=server.l3.pools.find(t=>t.ip&&t.bits===gateway.bits&&sameNet(t.ip,gateway.ip,t.bits));if(!pool)continue;
   const lo=pool.from?intIP(pool.from):intIP(pool.ip)+1,hi=pool.to?intIP(pool.to):intIP(pool.ip)+2**(32-pool.bits)-2;
   const free=n=>n>=lo&&n<=hi&&!present.has(ipText(n))&&pool.gw!==ipText(n)&&!pool.except.some(([a,b])=>n>=intIP(a)&&n<=intIP(b));
   let n=old&&free(intIP(old))?intIP(old):lo;
   for(let attempts=0;attempts<250&&n<=hi&&!free(n);attempts++){
    const skip=pool.except.find(([a,b])=>n>=intIP(a)&&n<=intIP(b));n=skip?intIP(skip[1])+1:n+1
   }
   if(!free(n))continue;
   h.ip=ipText(n);h.bits=pool.bits;h.gw=pool.gw||gateway.ip;h.dns=pool.dns||'';present.add(h.ip);
   leases.set(h.id,{h,server,pool,gateway});break
  }
 }
 const all=[...interfaces,...endpoints.filter(d=>d.ip).map(d=>({d,ip:d.ip,bits:d.bits,net:domain(d)}))];
 function travel(a,b){
  if(!a.net||!b.net)return {ok:false,hops:[],reason:'Нет канала связи'};
  if(router(a.d))return forward(a.d,b);
  const hops=[a.d.name];
  if(sameNet(a.ip,b.ip,a.bits)){
   if(a.net!==b.net)return {ok:false,hops,reason:'Проверьте VLAN и порты доступа'};
   return {ok:true,hops:[...hops,b.d.name]}
  }
  const gw=a.d.gw&&sameNet(a.ip,a.d.gw,a.bits)&&lookup(a.net,a.d.gw);
  if(!gw)return {ok:false,hops,reason:'Шлюз не задан или недоступен'};
  const result=forward(gw.d,b);result.hops.unshift(a.d.name);return result
 }
 function trace(src,target){
  const fail=reason=>({ok:false,hops:[],reason});
  const dest=typeof target==='string'?all.find(x=>x.ip===target||x.d.name.toLowerCase()===target.toLowerCase()):all.find(x=>x.d===target);
  if(!dest||!src)return fail('Узел не найден или нет IP-адреса');
  const start=router(src)?best(src,dest.ip)?.face||faces(src)[0]:all.find(x=>x.d===src);
  if(!start)return fail('У источника нет активного IP-адреса');
  if([start,dest].some(x=>all.some(y=>y!==x&&y.ip===x.ip&&x.net===y.net)))return fail('Конфликт IP-адресов');
  if(src===dest.d)return {ok:true,hops:[src.name],ip:dest.ip};
  const result=travel(start,dest);if(!result.ok)return result;
  const back=travel(dest,start);if(!back.ok)return {...result,ok:false,reason:'Обратный путь · '+back.reason};
  return {...result,ip:dest.ip}
 }
 return {domain,trace,interfaces,routes,table,adj,air,sessions,leases,routerId,faces}
}
function ping(a,b){return !!(a&&b&&a.id!==b.id&&sim?.trace(a,b).ok)}
function traceOutput(d,target,trace=false){
 const r=sim.trace(d,target),path=r.hops.join(' → ');
 return (trace||!r.ok?path+(path?'\n':''):'')+(r.ok?'Reply from '+r.ip+'   •   4/4   •   Потерь 0%':'Узел недоступен. '+r.reason+'.')
}
