const session=d=>sessions[d.id]??={mode:'user',history:[],lines:[],pos:0};
function promptFor(d,s){
 if(router(d))return l3Prompt(d,s);
 if(!sw(d))return d.name+'>';
 if(vendor==='h')return s.mode==='user'?'<'+d.name+'>':'['+d.name+({int:'-GigabitEthernet0/0/'+s.p,vlan:'-vlan'+s.v}[s.mode]||'')+']';
 return d.name+({user:'>',exec:'#',conf:'(config)#',int:'(config-if)#',vlan:'(config-vlan)#'}[s.mode])
}
function help(d){
 if(router(d))return l3Help();
 if(ctrl(d)||ap(d))return 'show wlan   display wlan   ipconfig   ping <IPv4>   traceroute <IPv4>';
 return !sw(d)?'ipconfig   ipconfig /renew   ipconfig /release   ping <IPv4>   tracert <IPv4>   clear':vendor==='c'?`enable   configure terminal   hostname <имя>   vlan <ID>
interface Gi1/0/1   switchport mode access|trunk
switchport access vlan 10   switchport trunk allowed vlan add 10,20
shutdown   no shutdown   exit   end   show vlan brief
show interfaces trunk   show interfaces status   show running-config`:
`system-view   sysname <имя>   vlan batch 10 20   interface GE0/0/1
port link-type access|trunk   port default vlan 10
port trunk allow-pass vlan 10 20   undo port trunk allow-pass vlan 20
shutdown   undo shutdown   quit   return   display vlan
display port vlan   display interface brief   display current-configuration`
}
function parseVlans(value){
 const parts=value.replace(/\s+to\s+/g,'-').split(/[\s,]+/),nums=new Set();
 if(parts.length>128)return null;
 for(const item of parts){
  if(!/^\d+(-\d+)?$/.test(item))return null;
  const [a,b=a]=item.split('-').map(Number);
  if(!vlanOk(a)||!vlanOk(b)||a>b)return null;
  for(let i=a;i<=b;i++)nums.add(i)
 }
 return [...nums]
}
function command(d,s,raw){
 const c=vendor==='c',line=raw.trim().replace(/\s+/g,' '),q=line.toLowerCase(),m=s.mode;
 const fail='Команда недоступна в этом режиме. Наберите ? для справки.';
 if(q==='?'||q==='help')return help(d);
 if(q==='clear'||q==='cls'){s.lines=[];return ''}
 if(/^(ping|traceroute|tracert) \S+$/.test(q)&&!sw(d))return traceOutput(d,q.split(' ')[1],!q.startsWith('ping'));
 if(router(d))return routeCLI(d,s,line);
 if(!sw(d)){
  if((ap(d)||ctrl(d))&&['show wlan','display wlan'].includes(q))return radioInfo(d);
  if(q==='ipconfig /renew'||q==='ipconfig /release'){
   remember();d.auto=true;d.released=q.endsWith('release');sim=simulate();return d.released?'Адрес освобождён':d.ip?'DHCP · '+d.ip+'/'+d.bits+'   GW '+d.gw:'Сервер DHCP не ответил'
  }
  if(q==='ipconfig')return (d.wifi?'Wi-Fi  '+d.wifi.ssid:'Ethernet 0')+'   '+(d.ip?d.ip+'/'+d.bits:'адрес не задан')+'   '+(sim.domain(d)?'UP':'DOWN')+'\nGateway   '+(d.gw||'—')+'    DNS   '+(d.dns||'—')+'    DHCP   '+(d.auto?'ON':'OFF');
  return fail
 }
 function change(fn){remember();fn();return ''}
 if(c&&q.match(/^en(able)?$/)&&m==='user'){s.mode='exec';return ''}
 if((c&&m==='exec'&&/^(conf|configure) (t|terminal)$/.test(q))||(!c&&m==='user'&&/^(sys|system-view)$/.test(q))){s.mode='conf';return c?'Enter configuration commands, one per line. End with CNTL/Z.':'Enter system view, return user view with Ctrl+Z.'}
 if(q===(c?'exit':'quit')){s.mode=['vlan','int'].includes(m)?'conf':m==='conf'&&c?'exec':'user';return ''}
 if(q===(c?'end':'return')&&m!=='user'){s.mode=c?'exec':'user';return ''}
 if(c&&q==='disable'&&m==='exec'){s.mode='user';return ''}
 const sh=c?q.replace(/^do /,'').replace(/^sh /,'show '):q.replace(/^dis /,'display ');
 const ifaces=range(d.n+4);
 const allow=p=>p.allow==='*'?'all':p.allow.join(',')||'none';
 if(sh===(c?'show vlan brief':'display vlan')||c&&sh==='show vlan'){
  return ['VLAN     Access ports',...d.vlans.slice().sort((a,b)=>a-b).map(v=>String(v).padEnd(9)+ifaces.filter(i=>pcfg(d,i).mode==='access'&&pcfg(d,i).vlan===v).map(i=>port(d,i)).join('  '))].join('\n')
 }
 if((c?['show interfaces trunk','show int trunk','show interfaces status','show int status']:['display port vlan','display interface brief']).includes(sh)){
  return ['Port          Link    Mode       VLAN / Allowed',...ifaces.filter(p=>!sh.endsWith('trunk')||pcfg(d,p).mode==='trunk').map(p=>{
   const t=pcfg(d,p);return port(d,p).padEnd(14)+(enabled(edgeAt(d.id,p))?'up':t.up?'down':'admin').padEnd(8)+t.mode.padEnd(11)+(t.mode==='access'?t.vlan:allow(t))
  })].join('\n')
 }
 if((c?['show running-config','show run']:['display current-configuration','display current']).includes(sh)){
  return [(c?'hostname ':'sysname ')+d.name,...d.vlans.map(v=>'vlan '+v),...Object.entries(d.cfg).map(([p,t])=>'interface '+port(d,+p)+'\n '+(c?'switchport mode ':'port link-type ')+t.mode+'\n '+(t.mode==='access'?(c?'switchport access vlan ':'port default vlan ')+t.vlan:(c?'switchport trunk allowed vlan ':'port trunk allow-pass vlan ')+(c?allow(t):allow(t).replaceAll(',',' ')))+(t.up?'':'\n shutdown'))].join('\n')
 }
 if(!['conf','int','vlan'].includes(m))return fail;
 if(m==='conf'&&q.startsWith(c?'hostname ':'sysname ')){
  const name=line.split(' ').slice(1).join(' ');if(!validName(name,d))return 'Введите уникальное имя без пробелов (до 32 символов).';
  return change(()=>d.name=name)
 }
 let match=q.match(c?/^(?:int|interface) (?:gi|gig|gigabitethernet)\s*1\/0\/(\d+)$/:/^(?:int|interface) (?:ge|gigabitethernet)\s*0\/0\/(\d+)$/);
 if(match){let p=+match[1];if(!ifaces.includes(p))return 'Интерфейс отсутствует.';s.p=p;s.mode='int';return ''}
 if(q.startsWith('vlan ')||q.startsWith(c?'no vlan ':'undo vlan ')){
  const batch=!c&&q.includes('batch '),remove=!q.startsWith('vlan'),list=q.replace(/^(no |undo )?vlan /,'').replace(batch?/^batch /:/^$/,'');
  const vs=parseVlans(list);if(!vs||(!batch&&vs.length!==1)||remove&&vs.includes(1))return 'Проверьте ID VLAN (1–4094).';
  if(!batch&&!remove){s.mode='vlan';s.v=vs[0]}
  return change(()=>d.vlans=remove?d.vlans.filter(v=>!vs.includes(v)):[...new Set(d.vlans.concat(vs))])
 }
 if(m!=='int')return fail;
 const update=o=>change(()=>conf(d,s.p,o)),cfg=pcfg(d,s.p);
 if(q==='shutdown'||q===(c?'no shutdown':'undo shutdown'))return update({up:q!=='shutdown'});
 match=q.match(c?/^switchport mode (access|trunk)$/:/^port link-type (access|trunk)$/);
 if(match)return update({mode:match[1]});
 match=q.match(c?/^switchport access vlan (\d+)$/:/^port default vlan (\d+)$/);
 if(match){
  const v=+match[1];if(!vlanOk(v))return 'Допустимый диапазон VLAN от 1 до 4094.';
  if(cfg.mode!=='access')return 'Сначала выберите режим access.';
  if(!c&&!d.vlans.includes(v))return 'Создайте VLAN на коммутаторе.';
  return change(()=>{if(!d.vlans.includes(v))d.vlans.push(v);conf(d,s.p,{vlan:v})})
 }
 match=q.match(c?/^switchport trunk allowed vlan (?:(add|remove) )?(.+)$/:/^(undo )?port trunk allow-pass vlan (.+)$/);
 if(match){
  if(cfg.mode!=='trunk')return 'Сначала выберите режим trunk.';
  let [_,op,list]=match;if(list==='all')return update({allow:op==='undo '||op==='remove'?[]:'*'});
  const vs=parseVlans(list);if(!vs)return 'Проверьте список VLAN.';
  let current=cfg.allow==='*'?range(4094):cfg.allow;
  const next=op==='remove'||op==='undo '?current.filter(v=>!vs.includes(v)):c&&!op?vs:[...new Set([...current,...vs])];
  return update({allow:next.length===4094?'*':next.sort((a,b)=>a-b)})
 }
 return fail
}
const validName=(name,d)=>/^[\p{L}\d._-]{1,32}$/u.test(name)&&!lab.nodes.some(t=>t!==d&&t.name.toLowerCase()===name.toLowerCase());
function openTerm(id){
 const d=device(id)||lab.nodes.find(router)||lab.nodes.find(sw)||lab.nodes[0];if(!d)return notify('Сначала добавьте устройство.');
 termId=d.id;sel=d.id;tool='select';pending=null;closeModal();closeSide();render();$('#cmd')?.focus()
}
let largeTerm=false;
function drawTerm(){
 const t=$('#term'),d=device(termId);t.hidden=!d;if(!d){t.innerHTML='';return}
 const s=session(d);
 t.classList.toggle('big',largeTerm);
 t.innerHTML=`<div class="termhead">${I('SquareTerminal',20)}<b>Консоль</b><select id="termSelect" aria-label="Устройство">${lab.nodes.map(n=>`<option value="${n.id}" ${n===d?'selected':''}>${esc(n.name)}</option>`).join('')}</select><span class="termtype">${managed(d)?vendor==='c'?'Cisco IOS':'Huawei VRP':'Терминал ПК'} · учебный режим</span><div class="spacer"></div>${btn('termhelp','CircleHelp','Справка')+btn('termexpand',largeTerm?'Shrink':'Expand','Изменить высоту')+btn('termclose','X','Закрыть')}</div>
 <div id="screen"><div class="welcome">${esc(d.name)}   •   ${esc(model(d))}   ·   ? для списка команд</div>${s.lines.map(line=>`<div class="${line.echo?'echo':'response'}">${esc(line.msg)}</div>`).join('')}<div class="cmdline"><span>${esc(promptFor(d,s))}</span><input spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="500" id="cmd" aria-label="Команда"></div></div>`;
 const field=$('#cmd');$('#screen').scrollTop=$('#screen').scrollHeight;
 $('#termSelect').onchange=e=>openTerm(+e.target.value);
 $('#screen').onclick=()=>{if(!getSelection().toString())field.focus()};
 const run=lines=>{
  for(const line of lines.slice(0,80)){
   const q=line.trim().slice(0,500);if(!q)continue;
   s.history.push(q);s.history=s.history.slice(-100);s.pos=s.history.length;
   s.lines.push({echo:true,msg:promptFor(d,s)+' '+q});
   const result=command(d,s,q);if(result)s.lines.push({msg:result});
   s.lines=s.lines.slice(-150)
  }
  render();$('#cmd')?.focus()
 };
 field.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();run([field.value])}
  else if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();s.pos=clamp(s.pos+(e.key==='ArrowUp'?-1:1),0,s.history.length);field.value=s.history[s.pos]||''}
  else if(e.ctrlKey&&e.key==='z'){e.preventDefault();run([vendor==='c'?'end':'return'])}
 };
 field.onpaste=e=>{const str=e.clipboardData.getData('text');if(/\r|\n/.test(str)){e.preventDefault();run(str.split(/\r?\n/))}};
}
