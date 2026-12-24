const assert=require('node:assert/strict'),fs=require('node:fs');
const code=require('./cli-code.cjs')+['model','network','router-cli','labs','cli'].map(m=>fs.readFileSync('src/'+m+'.js','utf8')).join('\n');
const suite=`
function run(d,lines){
 const s={mode:'user',lines:[]};
 for(const line of lines){const result=command(d,s,line);assert.ok(!result||result.startsWith('Enter '),line+' → '+result)}
}
function build(v){
 vendor=v;lab=lesson('branch',v);initial=cp(lab);sim=simulate();
 const [a,b,h,srv]=lab.nodes;
 a.l3.pools=[];a.l3.ifs[1].ip='';a.l3.ifs[1].area=null;h.ip='';sim=simulate();
 if(v==='c'){
  run(a,['enable','conf t','int gi0/0/0','ip address 192.168.10.1 255.255.255.0','no shutdown','exit','ip dhcp excluded-address 192.168.10.1 192.168.10.9','ip dhcp pool Office','network 192.168.10.0 255.255.255.0','default-router 192.168.10.1','dns-server 192.168.10.254','exit','router ospf 1','network 192.168.10.0 0.0.0.255 area 0']);
  run(b,['enable','configure terminal','router ospf 10','network 10.0.0.0 0.0.0.3 area 0']);
 }else{
  run(a,['system-view','dhcp enable','int GE0/0/0','ip address 192.168.10.1 24','ospf enable 1 area 0','dhcp select global','quit','ip pool Office','network 192.168.10.0 mask 24','gateway-list 192.168.10.1','excluded-ip-address 192.168.10.1 192.168.10.9','dns-list 192.168.10.254']);
  run(b,['system-view','int GE0/0/1','ospf enable 100 area 0']);
 }
 assert.equal(h.ip,'192.168.10.10');assert.equal(h.dns,'192.168.10.254');assert.ok(ping(h,srv));assert.equal(score().percent,100);
 b.l3.ifs[2].area=1;sim=simulate();assert.equal(sim.adj(a).length,0);assert.equal(ping(h,srv),false);
 b.l3.ifs[2].area=0;b.l3.ifs[2].passive=true;sim=simulate();assert.equal(ping(h,srv),false);
 b.l3.ifs[2].passive=false;b.l3.pools=a.l3.pools;a.l3.pools=[];a.l3.ifs[1].relay='10.0.0.2';sim=simulate();
 assert.equal(h.ip,'192.168.10.10');assert.equal(sim.leases.get(h.id).server.name,'R2');assert.ok(ping(h,srv));
 const h2=node(lab.seq++,'pc','PC2',20,40);h2.auto=true;
 const sw1=node(lab.seq++,'sw','SW1',0,0);lab.nodes.push(h2,sw1);lab.edges[1]={a:1,p:1,b:sw1.id,q:1,k:'cu'};
 lab.edges.push({a:sw1.id,p:2,b:h.id,q:0,k:'cu'},{a:sw1.id,p:3,b:h2.id,q:0,k:'cu'});
 sim=simulate();assert.equal(h2.ip,'192.168.10.11');assert.ok(ping(h2,srv));
 b.l3.pools[0].to='192.168.10.10';sim=simulate();assert.equal(h2.ip,'');assert.ok(!ping(h2,srv));validate(cp(lab),v);
 lab=lesson('wifi',v,true);initial=cp(lab);sim=simulate();assert.equal(score().percent,100);
 device(2).l3.routes=[];sim=simulate();assert.equal(sim.trace(device(7),device(3)).ok,false);
 assert.match(sim.trace(device(7),device(3)).reason,/Обратный/);
 device(1).l3.routes.push({ip:'203.0.113.0',bits:24,via:'198.51.100.1'});sim=simulate();
 assert.equal(sim.table(device(1)).filter(x=>x.type==='S')[0].bits,24);
 console.log(v,'DHCP CLI, exclusion, relay, depletion, OSPF mismatch, passive, reverse route, longest prefix OK');
}
build('c');build('h');
`;
new Function('assert',code+'\n'+suite)(assert);
