const assert=require('node:assert/strict'), fs=require('node:fs');
const {buildSync}=require('./datacom/node_modules/esbuild');
const engine=buildSync({stdin:{contents:"export * from './data/finalLabSpec';export * from './engine/consoleSession';export * from './engine/sandboxVrp';export * from './engine/keywords.js';",resolveDir:process.cwd()+'/datacom/src'},write:false,bundle:true,platform:'node',format:'cjs'}).outputFiles[0];
const api={};new Function('module',engine.text)(api);
const {createFinalLabTopology,evaluateFinalLab,runBlock,resolveCommand,commandForms,suggest}=api.exports;
let {devices,links}=createFinalLabTopology();
const get=id=>devices.find(d=>d.id===id);
const run=(id,...lines)=>{
 const result=runBlock(lines.join('\n'),id,devices,links,[]);
 let cmd;
 for(const line of result.lines){
   if(line.type==='command')cmd=line.text;
   if(line.type==='error')throw Error(cmd+' => '+line.text);
 }
 devices=result.devices;
 return result.lines.at(-1).text;
};
assert.equal(evaluateFinalLab(devices,links).percent,0);
assert.equal(suggest(get('D1'),'dis cu').value,'display current-configuration ');
assert.match(suggest(get('D1'),'dis ip ').hint,/routing-table/);
assert.match(run('D1','DIS IP INT B'),/Protocol/);
assert.match(run('D1','dis vL'),/VLAN/);
assert.match(run('D1','sy','v b 10 20','int ge 0/0/1','p l t','p t a v a','un p t a v 20','des To_HQ','dis th'),/To_HQ/);
assert.equal(get('D1').interfaces['G0/0/1'].trunkAllowedVlans.length,4093);
assert.ok(!get('D1').interfaces['G0/0/1'].trunkAllowedVlans.includes(20));
assert.equal(runBlock('dis i','D1',devices,links,[]).lines.at(-1).type,'error');
assert.equal(runBlock('p t a v','D1',devices,links,[]).lines.at(-1).type,'error');
assert.match(run('D1','ret','dis cu | i To_HQ'),/description To_HQ/);
run('D1','sa','sy','sysn Temp','ret');
assert.equal(get('D1').name,'Temp');
assert.match(run('D1','dis sa'),/sysname D1/);
run('D1','reb');assert.equal(get('D1').name,'D1');
assert.match(run('D1','dis cu int ge0/0/1'),/To_HQ/);
({devices,links}=createFinalLabTopology());
const blocks={};
const block=(id,...rows)=>{(blocks[id]??=[]).push(...rows);run(id,...rows)};
for(const id of ['A1','A2','D1','D2']){
 const d=id.startsWith('D'),j=Number(id[1]);
 block(id,'sys','un info e','v b 111 112 50','port-g g g0/0/1 t g0/0/2','p l t','p t a v 111 112 50','q',
   'stp en','stp m m','stp reg','reg HQ1','inst 1 v 111','inst 2 v 112','inst 3 v 50','act reg','q');
 if(!d){
  for(const [p,v] of [[1,111],[2,112],[3,111]])block(id,'int e0/0/'+p,'p l a','p d v '+v,'q');
  block(id,'int vl 50','ip ad 10.1.50.10'+j+' 24','q','ip rou 0.0.0.0 0 10.1.50.254','stel ser en','aaa','loc LabUser pri lev 15','loc LabUser ser ssh','q','ret');
  continue;
 }
 block(id,'int eth-tr 1','mo lac','trunkp g 0/0/3 to g 0/0/4','p l t','p t a v 111 112 50','q');
 for(const i of [1,2,3])block(id,'stp i '+i+' ro '+((i===2)===(j===2)?'pri':'sec'));
 block(id,'dh en');
 for(const v of [111,112,50]){
   const net=v===50?'10.1.50.':'172.16.'+v+'.';
   block(id,'int vlanif'+v,'ip a '+net+j+' 24','vr vr '+v+' v '+net+'254');
   if((v===112)===(j===2))block(id,'vr vr '+v+' pri 105');
   if(v!==50)block(id,'dh sel r','dh r ser 172.16.128.67');
   block(id,'q');
 }
 block(id,'v b '+(j*4)+' 43 100 200','int g0/0/5','p l a','p d v '+j*4,'int v'+j*4,'ip ad 10.1.1.'+(102+j*4)+' 30','int g0/0/24','p l t','p t a v 43 100 200','q');
}
for(const [id,ips] of Object.entries({C1:['10.1.1.102 30','10.1.1.105 30','10.1.1.109 30'],EdgeR1:['10.1.1.101 30','192.168.137.254 24','172.16.128.1 24'],DHCP:['172.16.128.67 24']})){
 block(id,'sy');
 ips.forEach((ip,i)=>block(id,'int g0/0/'+i,'ip a '+ip,'un sh','q'));
}
for(const [i,id] of ['EdgeR1','C1','D1','D2','DHCP'].entries()){
 const lo='50.'+[i+1,i+1,i+1].join('.');
 block(id,'int lo 50','ip add '+lo+' 32','q','os 1 ro '+lo,'ar 0','net 0.0.0.0 255.255.255.255','q');
 if(!i)block(id,'def');
 block(id,'q');
}
block('EdgeR1','ip rou 0.0.0.0 0 192.168.137.1','acl n 2000','ru 5 per so 172.16.111.0 0.0.0.255','ru 10 per so 172.16.112.0 0.0.0.255','q','int g0/0/1','nat o 2000','ret');
block('DHCP','dh en','int g0/0/0','dh sel g','q');
for(const v of [111,112])block('DHCP','ip p LAN'+v,'net 172.16.'+v+'.0 m 24','ga 172.16.'+v+'.254','dns 172.16.128.53','q');
block('AC1','sy','v b 43 100 200','int v43','ip ad 10.1.43.254 24','int lo50','ip ad 50.6.6.6 32','int g0/0/1','p l t','p t a v 43 100 200','int g0/0/2','p l t','p t a v 43 100 200','ret');
const summary=evaluateFinalLab(devices,links);
for(const t of summary.tasks)if(!t.completed)console.log(t.id,t.detail);
assert.equal(summary.percent,100);
console.log('Huawei Datacom',summary.completedCount,'/10 by CLI,',Object.values(blocks).flat().length,'lines');
fs.mkdirSync('test-results',{recursive:true});
fs.writeFileSync('test-results/commands.json',JSON.stringify(blocks));
let count=0;
const cases=['user','system','vlan','interface','eth-trunk','mst-region','vlanif','ip-pool','ospf','ospf-area','rip','aaa','user-interface','acl','port-group'].map(view=>({vendor:'h',view,extended:true,sw:true}));
for(const vendor of ['h','c'])for(const view of ['user','exec','conf','int','pool','ospf','area','vlan'])for(const sw of [true,false])cases.push({vendor,view,sw,router:!sw});
for(const ctx of cases){
 const forms=commandForms(ctx);
 for(const row of forms){
   const words=row.map(w=>w.startsWith('<')?w==='<port>'||w==='<ports>'?'GigabitEthernet0/0/1':w==='<vlans>'?'10':'1':w);
   const full=resolveCommand(words.join(' '),ctx);
   assert.ok(full.line,JSON.stringify([ctx,words,full]));
   for(let i=0;i<row.length;i++){
     if(row[i].startsWith('<'))continue;
     const siblings=new Set(forms.filter(r=>r[i]&&r.slice(0,i).join(' ')===row.slice(0,i).join(' ')).map(r=>r[i]));
     for(let k=1;k<row[i].length;k++){
       const pre=row[i].slice(0,k);
       if([...siblings].some(s=>s!==row[i]&&s.startsWith(pre)))continue;
       const short=words.slice();short[i]=pre;
       assert.equal(resolveCommand(short.join(' '),ctx).line,full.line,short.join(' '));
       count++;
     }
   }
 }
}
console.log(count,'unambiguous keyword prefixes checked across views');
