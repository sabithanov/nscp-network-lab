// Each word belongs to a command in a specific view. Parameters are never
// completed as keywords (a pool called "dis" remains "dis").
const cache = new Map();
export function commandForms({vendor,view,sw,router,extended,radio}) {
  const key=[vendor,view,sw,router,extended,radio].join('/');
  if(cache.has(key))return cache.get(key);
  const c=vendor==='c', h=!c, x=extended, forms=new Set();
  const add=(...items)=>items.forEach(item=>forms.add(item));
  const both=(...items)=>items.forEach(item=>add(item,(c?'no ':'undo ')+item));
  const show=(...items)=>items.forEach(item=>{
    add((c?'show ':'display ')+item);
    if(c&&!['user','exec'].includes(view))add('do show '+item);
  });
  const config=!['exec','user'].includes(view), physical=['interface','int','port-group'].includes(view);
  const system=['conf','system','vlan'].includes(view), int=physical||view==='vlanif';
  add('clear','cls','help');
  if(!sw&&!router&&!x){
    add('ipconfig','ipconfig /renew','ipconfig /release','ping <IP>','traceroute <IP>','tracert <IP>');
    if(radio)add('show wlan','display wlan');
  }else{
    if(!sw||x)add('ping <host>');
    if(!sw&&!x)add('traceroute <IP>','tracert <IP>');
    add(c?'exit':'quit');
    if(config||view==='exec'||x)add(c?'end':'return');
    if(view==='user')add(c?'enable':'system-view');
    if(c&&view==='exec')add('configure terminal','disable','write','write memory','copy running-config startup-config');
    if(h&&(!x||view==='user'))add('save');
    show(c?'running-config':'current-configuration','version');
    if(h)show('this','interface brief');
    if(sw){
      show('vlan');
      if(c)show('vlan brief','interfaces trunk','interfaces status');
      else show('port vlan');
    }
    if(router||x){
      show('ip interface brief',c?'ip route':'ip routing-table');
      if(c)show('ip ospf neighbor','ip dhcp binding');
      else show('ospf peer','ospf peer brief','ip pool','dhcp server ip-in-use');
    }
    if(x){
      show('saved-configuration','current-configuration interface <port>','interface','interface <port>','ip interface','ip pool name <name>','ip routing-table protocol ospf','ip routing-table protocol static','ospf','vrrp','vrrp brief','lldp neighbor','lldp neighbor brief','acl all','acl <id>','nat outbound','nat static','arp','mac-address','dhcp server statistics','ssh server status','telnet server status','rsa local-key-pair public');
      if(sw)show('vlan <id>','eth-trunk','eth-trunk <id>','stp','stp brief','stp instance <id>','stp instance <id> brief','stp region-configuration');
      if(view==='user')both('terminal monitor');
      if(view==='user')add('dir','ftp <IP>','tftp <IP> get <file>','tftp <IP> put <file>','reboot');
      if(view==='user'||system)add('stelnet <IP>','telnet <IP>');
    }
    if(config)add('interface <port>');
    if(system||config&&!x){
      add(c?'hostname <name>':'sysname <name>');
      if(sw){
        both('vlan <id>');
        if(h)both('vlan batch <vlans>');
      }
      if(router||x){
        if(c)both('ip route <IP> <mask> <IP>','router ospf <id>','service dhcp','ip dhcp pool <name>','ip dhcp excluded-address <IP>','ip dhcp excluded-address <IP> <IP>');
        else {
          both('ip route-static <IP> <mask> <IP>','ospf','ospf <id>','dhcp enable','ip pool <name>');
          add('ospf router-id <IP>','ospf <id> router-id <IP>');
        }
      }
    }
    if(physical||view==='eth-trunk'||view==='vlanif')both('shutdown');
    if(sw&&(physical||view==='eth-trunk')){
      if(c)add('switchport mode access','switchport mode trunk','switchport access vlan <id>','switchport trunk allowed vlan <vlans>','switchport trunk allowed vlan add <vlans>','switchport trunk allowed vlan remove <vlans>');
      else{
        add('port link-type access','port link-type trunk');
        if(physical)add('port default vlan <id>');
        both('port trunk allow-pass vlan <vlans>');
      }
    }
    if(int&&(router||x&&view!=='port-group')){
      add('ip address <IP> <mask>',(c?'no':'undo')+' ip address',(c?'no':'undo')+' ip address <IP> <mask>');
      if(c)both('ip helper-address <IP>','ip ospf <id> area <area>','ip ospf cost <id>');
      else{
        if(!x)both('ospf enable <id> area <area>','ospf cost <id>');
        both('dhcp select relay','dhcp select interface','dhcp select global','dhcp relay server-ip <IP>');
      }
    }
    if(view==='ospf'){
      if(c)both('network <IP> <wildcard> area <area>','passive-interface <port>','router-id <IP>');
      else{
        add('area <area>');
        if(x)add('default-route-advertise');
        else both('silent-interface <port>');
      }
    }
    if(view==='area'||view==='ospf-area'){
      both('network <IP> <wildcard>');
      if(!x)add('area <area>');
    }
    if(view==='pool'||view==='ip-pool'){
      if(c)add('network <IP> <mask>','default-router <IP>','dns-server <IP>');
      else {
        add('network <IP> mask <mask>','gateway-list <IP>','dns-list <addresses>');
        both('excluded-ip-address <IP>','excluded-ip-address <IP> <IP>');
        if(x)add('network <IP> <mask>','lease day <id>','lease unlimited','static-bind ip-address <IP> mac-address <MAC>');
      }
    }
    if(x){
      if(system){
        both('info-center enable','lldp enable','rip','rip <id>','acl number <id>','acl <id>');
        add('ip route-static <IP> <mask> <IP> preference <id>','nat static global <IP> inside <IP>','aaa','stelnet server enable','telnet server enable','rsa local-key-pair create','ssh user <name> authentication-type password','ssh user <name> service-type stelnet','ssh client first-time enable','user-interface vty <id>','user-interface vty <id> <id>','user-interface console <id>');
        if(sw){
          add('port-group group-member <ports>','port-group <ports>','stp disable','stp mode mstp','stp mode stp','stp mode rstp','stp region-configuration','stp bpdu-protection','stp edged-port default');
          both('stp enable');
          for(const p of ['stp ','stp instance <id> '])add(p+'root primary',p+'root secondary',p+'priority <id>');
          add('undo stp instance <id> root','undo stp instance <id> priority');
        }
      }
      if(view==='vlan')add('description <text>');
      if(view==='mst-region')add('region-name <name>','revision-level <id>','instance <id> vlan <vlans>','active region-configuration','check region-configuration');
      if(view==='rip')add('version <id>','undo summary','network <IP>');
      if(view==='acl'){
        add('undo rule <id>');
        for(const id of ['','<id> '])for(const action of ['permit','deny'])add('rule '+id+action,'rule '+id+action+' <filter>');
      }
      if(view==='aaa'){
        for(const alg of ['cipher','irreversible-cipher','simple'])add('local-user <name> password '+alg+' <password>');
        add('local-user <name> privilege level <id>','local-user <name> service-type <services>');
      }
      if(view==='user-interface')add('authentication-mode aaa','authentication-mode password','protocol inbound ssh','protocol inbound telnet','protocol inbound all','user privilege level <id>','idle-timeout <id> <id>','set authentication password cipher <password>');
      if(physical){
        add('description <text>','undo description','dot1q termination vid <id>','arp broadcast enable','nat outbound <id>','dhcp server excluded-ip-address <IP>','dhcp server excluded-ip-address <IP> <IP>');
        if(sw)add('eth-trunk <id>','undo eth-trunk','undo eth-trunk <id>','stp edged-port enable','stp edged-port disable','stp root-protection','stp loop-protection','port link-type hybrid','port trunk pvid vlan <id>','port hybrid pvid vlan <id>','port hybrid tagged vlan <vlans>','port hybrid untagged vlan <vlans>');
      }
      if(int){
        add('dhcp server dns-list <addresses>','vrrp vrid <id> virtual-ip <IP>','vrrp vrid <id> priority <id>','traffic-filter inbound acl <id>','traffic-filter outbound acl <id>','undo traffic-filter inbound','undo traffic-filter outbound','undo dhcp select');
        if(view==='vlanif')add('vrrp vrid <id> preempt-mode timer delay <id>');
      }
      if(view==='eth-trunk')add('mode lacp-static','mode manual','max active-linknumber <id>','lacp preempt enable','trunkport <ports>');
    }
  }
  const out=[...forms].map(row=>row.split(' '));cache.set(key,out);return out;
}
const unique=items=>[...new Set(items)];
function keyword(word,words){
  const w=word.toLowerCase(),choices=words.filter(s=>s.startsWith(w));
  if(choices.includes(w))return [w];
  return choices;
}
const portTypes=['GigabitEthernet','Ethernet','Eth-Trunk','LoopBack','Vlanif'];
function portName(raw){
  const m=raw.match(/^([a-z-]*)(\d[\d/.]*)$/i);
  if(!m)return raw;
  const k=m[1].toLowerCase(),n=m[2];
  if(!k)return raw;
  if(k==='ge'||'gigabitethernet'.startsWith(k))return 'GigabitEthernet'+n;
  if(k==='ethtrunk'||'eth-trunk'.startsWith(k)&&!n.includes('/'))return 'Eth-Trunk'+n;
  const type=portTypes.slice(1).find(s=>s.toLowerCase().startsWith(k));
  return type?type+n:raw;
}
function parameter(type,value){
  if(type==='<port>'||type==='<ports>'){
    const ports=value.join(' ').replace(/([A-Za-z-]+)\s+(?=\d)/g,(a,t)=>/^to?$/i.test(t)?a:t).split(' ');
    return ports.map(p=>/^to?$/i.test(p)?'to':portName(p)).join(' ');
  }
  if(type==='<vlans>')return value.map(t=>/^a(l(l)?)?$/i.test(t)?'all':/^to?$/i.test(t)?'to':t).join(' ');
  if(type==='<filter>'||type==='<services>'){
    const dict=type==='<filter>'?['source','destination','any','ip','icmp','tcp','udp']:['ssh','telnet','ftp','terminal','http'];
    return value.map(t=>{const found=keyword(t,dict);return found.length===1?found[0]:t}).join(' ');
  }
  return value.join(' ');
}
const variable=s=>s?.startsWith('<');
const tail=s=>['<port>','<vlans>','<ports>','<addresses>','<text>','<filter>','<services>'].includes(s);
function scan(words,ctx){
  let rows=commandForms(ctx), output=[];
  for(let i=0;i<words.length;i++){
    const token=words[i],w=token.toLowerCase(),keys=unique(rows.map(r=>r[i]).filter(k=>k&&!variable(k)));
    const choices=keyword(w,keys);
    // Preserve the familiar short forms where another command shares a prefix.
    const preferred={sh:'show',dis:'display',di:'display',int:'interface',sy:'system-view',sys:'system-view',un:'undo',p:'port',v:'vlan',sw:'switchport',en:'enable',conf:'configure',shut:'shutdown',st:'stp',wr:'write'};
    const selected=i===0&&choices.includes(preferred[w])?preferred[w]:choices.length===1?choices[0]:null;
    if(selected){
      rows=rows.filter(r=>r[i]===selected);output.push(selected);continue;
    }
    if(choices.length>1)return {error:'Неоднозначная команда · '+choices.join('  '),choices};
    const params=unique(rows.map(r=>r[i]).filter(variable));
    const param=params.find(p=>p!=='<id>'||/^\d+$/.test(w));
    if(!param)return {error:'Неизвестная команда или аргумент «'+token+'». Нажмите ? для справки.'};
    if(tail(param)){
      output.push(parameter(param,words.slice(i)));
      return {output,rows:[],complete:true};
    }
    output.push(token);rows=rows.filter(r=>r[i]===param);
  }
  return {output,rows,complete:rows.some(r=>r.length===words.length)};
}
export function resolveCommand(raw,ctx){
  const input=raw.trim().replace(/\s+/g,' ');
  if(!input)return {line:''};
  const parts=/^(?:d|di\w*|s\w*|do sh\w*) /i.test(input)?input.split(/\s*\|\s*/):[input];
  if(ctx.vendor==='c'&&ctx.view==='int'&&/^(sh|shu|shut)$/i.test(input))return {line:'shutdown'};
  const result=scan(parts[0].trim().split(' '),ctx);
  if(result.error)return result;
  if(!result.complete)return {error:'Неполная команда. Нажмите ? для продолжения.'};
  let line=result.output.join(' ');
  if(parts.length>1){
    if(!/^(?:display|(?:do )?show) /.test(line))return {error:'Фильтр доступен только для вывода команд.'};
    const [op,...args]=parts.slice(1).join('|').split(' ');
    const found=keyword(op,['include','begin','exclude']);
    if(found.length!==1||!args.length)return {error:'Используйте | include, | exclude или | begin и текст поиска.'};
    line+=' | '+found[0]+' '+args.join(' ');
  }
  return {line};
}
export function completeCommand(raw,ctx){
  const pipe=raw.match(/^((?:di\w*|sh\w*|do sh\w*) .+?\s*\|\s*)(\w*)$/i);
  if(pipe){
    const choices=keyword(pipe[2],['include','exclude','begin']);
    return {value:choices.length===1?pipe[1]+choices[0]+' ':raw,hint:choices.join('   ')||'include   exclude   begin',unique:choices.length===1};
  }
  const input=raw.trimStart(),words=input.split(/\s+/),last=words.pop()||'',w=last.toLowerCase();
  const found=scan(words,ctx);
  if(found.error)return {value:raw,hint:found.error};
  const possible=unique(found.rows.map(r=>r[words.length]).filter(Boolean));
  let literals=possible.filter(k=>!variable(k)&&k.startsWith(w)),params=possible.filter(variable);
  if(params.includes('<port>')||params.includes('<ports>')){
    const names=ctx.extended?portTypes:['GigabitEthernet'];
    literals.push(...names.filter(v=>v.toLowerCase().startsWith(w)||w==='ge'&&v===names[0]));
  }
  if(params.includes('<vlans>')&&'all'.startsWith(w)&&!words.some(word=>'batch'.startsWith(word)))literals.push('all');
  const items=[...literals,...(!w||!literals.length?params:[]),...(!w&&found.complete?['<Enter>']:[])];
  const hint=items.join('   ')||'Нет продолжения. Проверьте режим и написание команды.';
  if(!literals.length)return {value:raw,hint};
  const full=literals.find(k=>k===w)|| (literals.length===1?literals[0]:'');
  let common=literals[0];
  while(common&&!literals.every(k=>k.startsWith(common)))common=common.slice(0,-1);
  const value=[...found.output,full||common||last].join(' ')+(full?' ':'');
  return {value,hint,unique:Boolean(full)};
}
