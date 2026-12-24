function l3Prompt(d,s){
 const c=vendor==='c',r=d.l3;
 if(c)return d.name+({user:'>',exec:'#',conf:'(config)#',int:'(config-if)#',ospf:'(config-router)#',pool:'(dhcp-config)#'}[s.mode]||'#');
 const labels={int:'-'+port(d,s.p),ospf:'-ospf-'+r.pid,area:'-ospf-'+r.pid+'-area-'+ipText(s.area),pool:'-ip-pool-'+s.pool};
 return s.mode==='user'?'<'+d.name+'>':'['+d.name+(labels[s.mode]||'')+']'
}
function l3Help(){
 return vendor==='c'?`enable   configure terminal   hostname R1
interface Gi0/0/0   ip address 10.0.0.1 255.255.255.0
no shutdown   shutdown   exit   end
ip route 0.0.0.0 0.0.0.0 10.0.0.2   no ip route ...
router ospf 1   router-id 1.1.1.1   network 10.0.0.0 0.0.0.255 area 0
ip ospf 1 area 0   ip ospf cost 10   passive-interface Gi0/0/0
ip dhcp excluded-address 10.0.0.1 10.0.0.9
ip dhcp pool LAN   network 10.0.0.0 255.255.255.0
default-router 10.0.0.1   dns-server 10.0.0.2   ip helper-address 10.0.0.2
show ip interface brief   show ip route   show ip ospf neighbor
show ip dhcp binding   show running-config   ping   traceroute`:
`system-view   sysname R1   interface GE0/0/0
ip address 10.0.0.1 24   undo shutdown   shutdown   quit   return
ip route-static 0.0.0.0 0 10.0.0.2   undo ip route-static ...
ospf 1 router-id 1.1.1.1   area 0   network 10.0.0.0 0.0.0.255
ospf enable 1 area 0   ospf cost 10   silent-interface GE0/0/0
dhcp enable   ip pool LAN   network 10.0.0.0 mask 24
gateway-list 10.0.0.1   dns-list 10.0.0.2   excluded-ip-address 10.0.0.1 10.0.0.9
dhcp select global   dhcp select relay   dhcp relay server-ip 10.0.0.2
display ip interface brief   display ip routing-table   display ospf peer brief
display ip pool   display current-configuration   ping   tracert`
}
function routeListing(d){
 const rows=sim.table(d).map(t=>[t.type,subnetStr(t).padEnd(19),(t.via||'direct').padEnd(16),port(d,t.face.p).padEnd(12),t.cost].join('  '));
 return ['C · connected    S · static    O · OSPF','   Destination          Next hop          Interface     Cost',...rows,...(!rows.length?['Нет активных маршрутов']:[])].join('\n')
}
function neighborList(d){
 return ['Router ID        Peer             Interface     Area      State',...sim.adj(d).map(({face,peer,area})=>[sim.routerId(peer.d).padEnd(15),peer.ip.padEnd(15),port(d,face.p).padEnd(12),String(area).padEnd(8),'FULL'].join('  ')),...(!sim.adj(d).length?['Соседей нет']:[])].join('\n')
}
function l3Config(d){
 const r=d.l3,c=vendor==='c';
 const lines=[(c?'hostname ':'sysname ')+d.name];
 for(const p of rports(d)){
  const f=r.ifs[p];lines.push('interface '+port(d,p));
  if(f.ip)lines.push(' ip address '+f.ip+' '+maskText(f.bits));
  if(f.area!==null)lines.push(' '+(c?'ip ospf ':'ospf enable ')+r.pid+' area '+f.area);
  if(f.cost!==1)lines.push(' '+(c?'ip ospf':'ospf')+' cost '+f.cost);
  if(f.relay)lines.push(' '+(c?'ip helper-address ':'dhcp relay server-ip ')+f.relay);
  if(!f.up)lines.push(' shutdown');
 }
 if(r.rid||rports(d).some(p=>r.ifs[p].area!==null))lines.push((c?'router ospf ':'ospf ')+r.pid+(r.rid?(c?'\n router-id ':' router-id ')+r.rid:''));
 for(const p of rports(d))if(r.ifs[p].passive)lines.push(' '+(c?'passive-interface ':'silent-interface ')+port(d,p));
 for(const t of r.routes)lines.push((c?'ip route ':'ip route-static ')+t.ip+' '+maskText(t.bits)+' '+t.via);
 for(const t of r.pools){
  lines.push((c?'ip dhcp pool ':'ip pool ')+t.name);if(t.ip)lines.push(' network '+t.ip+(c?' ':' mask ')+maskText(t.bits));
  if(t.gw)lines.push(' '+(c?'default-router ':'gateway-list ')+t.gw);
  if(t.dns)lines.push(' '+(c?'dns-server ':'dns-list ')+t.dns)
 }
 return lines.join('\n')
}
function routeCLI(d,s,line){
 const r=d.l3,c=vendor==='c',m=s.mode,iface=r.ifs[s.p],q=line.toLowerCase();
 const bad='Проверьте команду и режим. Введите ? для справки.';
 const go=(mode)=>{s.mode=mode;return ''};
 const change=fn=>{remember();fn();sim=simulate();return ''};
 const index=text=>{const hit=text.match(c?/^(?:gi|gig|gigabitethernet)\s*0\/0\/(\d+)$/:/^(?:ge|gigabitethernet|xge)\s*0\/0\/(\d+)$/);return hit&&+hit[1]+1};
 let t;
 const sh=c?q.replace(/^do /,'').replace(/^sh /,'show '):q.replace(/^dis /,'display ');
 if(sh===(c?'show ip route':'display ip routing-table'))return routeListing(d);
 if(sh===(c?'show ip ospf neighbor':'display ospf peer brief')||!c&&sh==='display ospf peer')return neighborList(d);
 if(sh===(c?'show ip dhcp binding':'display ip pool')||(!c&&sh==='display dhcp server ip-in-use')){
  return ['Pools · '+r.pools.map(t=>t.name+' '+(t.ip?subnetStr(t):'—')).join(', '),'Address           Client          Pool',...[...sim.leases.values()].filter(l=>l.server===d).map(l=>l.h.ip.padEnd(18)+l.h.name.padEnd(16)+l.pool.name)].join('\n')
 }
 if(sh===(c?'show running-config':'display current-configuration')||c&&sh==='show run')return l3Config(d);
 if([c?'show ip interface brief':'display ip interface brief',c?'show ip int brief':'display interface brief'].includes(sh))return ['Interface     IP address          Link    OSPF area',...rports(d).map(p=>{const f=r.ifs[p];return port(d,p).padEnd(14)+(f.ip?f.ip+'/'+f.bits:'unassigned').padEnd(20)+(!f.up?'admin':enabled(edgeAt(d.id,p))?'up':'down').padEnd(8)+(f.area??'—')})].join('\n');
 if(c&&/^(en|enable)$/.test(q)&&m==='user')return go('exec');
 if(c&&m==='exec'&&/^(conf|configure) (t|terminal)$/.test(q)||!c&&m==='user'&&/^(sys|system-view)$/.test(q))return go('conf');
 if(q===(c?'exit':'quit'))return go(m==='area'?'ospf':['int','pool','ospf'].includes(m)?'conf':c&&m==='conf'?'exec':'user');
 if(q===(c?'end':'return')&&m!=='user')return go(c?'exec':'user');
 if(c&&m==='exec'&&q==='disable')return go('user');
 if(c&&m==='exec'&&['write','write memory','copy running-config startup-config'].includes(q)||!c&&q==='save')return persist()?'Сохранено в браузере.':'Скачайте проект для сохранения.';
 if(['user','exec'].includes(m))return bad;
 if(q.startsWith(c?'hostname ':'sysname ')){
  const name=line.slice(line.indexOf(' ')+1);if(!validName(name,d))return 'Имя занято или неверно.';return change(()=>d.name=name)
 }
 if(t=q.match(/^(?:int|interface) (.+)$/)){
  const p=index(t[1]);if(!r.ifs[p])return 'Интерфейс отсутствует на этой модели.';
  s.p=p;return go('int')
 }
 const undo=q.startsWith(c?'no ':'undo '),cmd=undo?q.slice(c?3:5):q;
 if(t=cmd.match(c?/^ip route (\S+) (\S+) (\S+)$/:/^ip route-static (\S+) (\S+) (\S+)$/)){
  const row={ip:t[1],bits:readBits(t[2]),via:t[3]};if(!routeSpecOK(row))return 'Неверная сеть, маска или следующий узел.';
  return change(()=>{r.routes=r.routes.filter(x=>subnetStr(x)!==subnetStr(row)||x.via!==row.via);if(!undo)r.routes.push(row)})
 }
 if(t=cmd.match(c?/^router ospf (\d+)$/:/^ospf(?: (\d+))?(?: router-id (\S+))?$/)){
  if(m==='int'&&cmd.startsWith('ospf ')&&!t[1])return bad;
  if(t[1]&&(+t[1]<1||+t[1]>65535)||t[2]&&!isUnicast(t[2]))return bad;
  return change(()=>{r.pid=+(t[1]||1);if(undo){for(const f of Object.values(r.ifs))f.area=null;r.rid='';go('conf')}else{r.rid=t[2]||r.rid;go('ospf')}})
 }
 if(c&&m==='ospf'&&(t=cmd.match(/^router-id (\S+)$/))&&isUnicast(t[1]))return change(()=>r.rid=undo?'':t[1]);
 if(!c&&['ospf','area'].includes(m)&&(t=q.match(/^area (\S+)$/))&&Number.isInteger(parseArea(t[1]))){s.area=parseArea(t[1]);return go('area')}
 if((c&&m==='ospf'||!c&&m==='area')&&(t=cmd.match(c?/^network (\S+) (\S+) area (\S+)$/:/^network (\S+) (\S+)$/))){
  const area=c?parseArea(t[3]):s.area;if(!ipOK(t[1])||!ipOK(t[2])||!Number.isInteger(area))return bad;
  const mask=~intIP(t[2]),matches=Object.values(r.ifs).filter(f=>f.ip&&(intIP(f.ip)&mask)===(intIP(t[1])&mask));
  if(!matches.length)return 'Сначала назначьте адрес подходящему интерфейсу.';
  return change(()=>matches.forEach(f=>f.area=undo?null:area))
 }
 if(m==='ospf'&&(t=cmd.match(c?/^passive-interface (.+)$/:/^silent-interface (.+)$/))){
  const f=r.ifs[index(t[1])];if(!f)return bad;
  return change(()=>f.passive=!undo)
 }
 if(cmd===(c?'service dhcp':'dhcp enable'))return change(()=>r.dhcp=!undo);
 if(t=cmd.match(c?/^ip dhcp pool (\S+)$/:/^ip pool (\S+)$/)){
  const name=line.split(' ').at(-1);if(!/^[\p{L}\d_.-]{1,30}$/u.test(name))return bad;
  return change(()=>{
   if(undo){r.pools=r.pools.filter(t=>t.name!==name);go('conf');return}
   if(!r.pools.some(t=>t.name===name)){const p=newPool(name);p.except=cp(r.except||[]);r.pools.push(p)}
   s.pool=name;go('pool')
  })
 }
 if(t=cmd.match(c?/^ip dhcp excluded-address (\S+)(?: (\S+))?$/:/^excluded-ip-address (\S+)(?: (\S+))?$/)){
  const pair=[t[1],t[2]||t[1]];if(!pair.every(ipOK)||intIP(pair[0])>intIP(pair[1]))return bad;
  const list=c?[r,...r.pools]:r.pools.filter(p=>p.name===s.pool);if(!list.length)return bad;
  return change(()=>list.forEach(obj=>{obj.except=(obj.except||[]).filter(x=>x.join()!==pair.join());if(!undo)obj.except.push(pair)}))
 }
 if(m==='pool'){
  const pool=r.pools.find(p=>p.name===s.pool);if(!pool)return bad;
  let delta;
  if(t=q.match(c?/^network (\S+) (\S+)$/:/^network (\S+) mask (\S+)$/))delta={ip:t[1],bits:readBits(t[2])};
  else if(t=q.match(c?/^default-router (\S+)$/:/^gateway-list (\S+)$/))delta={gw:t[1]};
  else if(t=q.match(c?/^dns-server (\S+)$/:/^dns-list (\S+)$/))delta={dns:t[1]};
  if(!delta||!poolOK({...pool,...delta}))return 'Проверьте сеть и параметры пула.';
  return change(()=>Object.assign(pool,delta))
 }
 if(m!=='int'||!iface)return bad;
 if(cmd==='shutdown')return change(()=>iface.up=undo);
 if(undo&&cmd.startsWith('ip address'))return change(()=>iface.ip='');
 if(t=q.match(/^ip address (\S+) (\S+)$/)){
  const prefix=parsePrefix(t[1]+'/'+t[2],true);if(!prefix)return 'Недопустимый IPv4 или маска.';
  if(Object.values(r.ifs).some(f=>f!==iface&&f.ip===prefix.ip))return 'Этот адрес уже назначен.';
  return change(()=>Object.assign(iface,prefix))
 }
 if(t=cmd.match(c?/^ip ospf (\d+) area (\S+)$/:/^ospf enable (\d+) area (\S+)$/)){
  const area=parseArea(t[2]);if(!Number.isInteger(area)||+t[1]<1||+t[1]>65535)return bad;
  return change(()=>{r.pid=+t[1];iface.area=undo?null:area})
 }
 if(t=cmd.match(c?/^ip ospf cost (\d+)$/:/^ospf cost (\d+)$/)){
  if(+t[1]<1||+t[1]>65535)return bad;return change(()=>iface.cost=undo?1:+t[1])
 }
 if(!c&&['dhcp select global','dhcp select relay','dhcp select interface'].includes(cmd)){
  if(cmd.endsWith('interface')&&!iface.ip)return 'Сначала настройте IP.';
  return change(()=>{if(!cmd.endsWith('relay')||undo)iface.relay='';if(cmd.endsWith('interface')){
   const name='IF'+s.p;r.pools=r.pools.filter(t=>t.name!==name);
   if(!undo)r.pools.push({...newPool(name),ip:ipText(baseIP(iface.ip,iface.bits)),bits:iface.bits,gw:iface.ip})
  }})
 }
 if(t=cmd.match(c?/^ip helper-address (\S+)$/:/^dhcp relay server-ip (\S+)$/)){
  if(!isUnicast(t[1]))return bad;return change(()=>iface.relay=undo?'':t[1])
 }
 return bad
}
