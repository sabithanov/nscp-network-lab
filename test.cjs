const {chromium}=require('playwright-core'), fs=require('fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),path=require('path');
const out='test-results/';fs.mkdirSync(out,{recursive:true});const url=pathToFileURL(path.resolve('docs/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 let page;
 try{
 const errors=[];
 page=await browser.newPage({viewport:{width:1610,height:1024},acceptDownloads:true});
 page.on('pageerror',e=>{errors.push(e);console.log('Page error',e)});page.setDefaultTimeout(8000);
 const L=s=>page.locator(s).first(),click=s=>L(s).click(),act=id=>click('[data-act="'+id+'"]'),ev=s=>page.evaluate(s);
 const shot=async(name)=>{await page.mouse.move(1,1);await page.waitForTimeout(240);await page.screenshot({path:out+name+'.png'})};
 const cmd=async(...args)=>{for(const q of args){await L('#cmd').fill(q);await L('#cmd').press('Enter')}};
 const score=async(n)=>assert.equal(await L('.progresshead strong').innerText(),n+'%');
 const sel=(s,k)=>page.selectOption('#'+s,String(k)),jack=(n,p)=>click('[data-jack="'+n+','+p+'"]'),node=n=>L('[data-node="'+n+'"]'),cli=n=>click('[data-cli="'+n+'"]');
 const download=async(a,f)=>{const p=page.waitForEvent('download');await act(a);const dl=await p;await dl.saveAs(f);return JSON.parse(fs.readFileSync(f,'utf8'))};
 const upload=async f=>{await act('import');await L('#upload').setInputFiles(f);await page.waitForTimeout(205)};
 await page.goto(url+'#editor');await ev('document.fonts.ready');
 await score(60);await shot('01-Cisco');await act('import');await shot('05-Import');await act('close');
 assert.equal(await ev('ping(device(3),device(4))'),true);assert.equal(await ev('ping(device(5),device(6))'),false);
 await node(2).dblclick();await cmd('enable','show interfaces trunk','configure terminal','interface Gi1/0/25','switchport trunk allowed vlan add 20','end','show interfaces trunk');await score(100);
 await shot('03-Console');await sel('termSelect',5);await cmd('ping 192.168.20.12');assert.ok((await L('#screen').textContent()).includes('4/4'));
 console.log('Cisco 60 -> 100 and PC3 ping OK');
 await act('termclose');await act('physical');await jack(1,25);await act('cut');await score(70);
 await jack(1,25);await jack(2,25);await score(100);await act('undo');await score(70);await act('redo');await score(100);
 await act('map');await page.waitForTimeout(3500);await act('edit');await shot('04-Task');await act('close');
 await page.reload();await score(100);await act('reset');await act('confirm');await score(60);
 console.log('Physical reconnect, scoring, undo, redo, reload, reset OK');
 await click('[data-vendor=h]');await act('physical');await shot('02-Huawei');
 await cli(2);await cmd('system-view','interface GE0/0/25','port trunk allow-pass vlan 20','return');await score(100);
 await cmd('system-view','interface GigabitEthernet 0/0/25','shutdown');await score(60);await cmd('undo shutdown');await score(100);
 console.log('Huawei VRP 60->100->60->100 OK');
 await act('termclose');await jack(3,-1);await jack(1,-1);assert.equal(await ev('termId'),1);assert.equal(await ev("lab.edges.at(-1).k"),'co');await act('termclose');
 await click('[data-vendor=c]');await score(60);
 console.log('Console wire and separate vendor projects OK');
 await act('project');await act('new');await act('confirm');
 await click('[data-add="sw,48"]');await click('[data-add="pc,0"]');assert.equal(await ev('lab.nodes.length'),2);await act('physical');
 assert.equal(await page.locator('.jack').count(),55);
 await act('edit');await L('#tasktitle').fill('Лабораторная с нуля');await act('newrule');await L('#label').fill('Соедините ПК и коммутатор');await L('#weight').fill('40');await sel('p',3);await act('addtest');await act('saverule');
 await act('newrule');await sel('kind','vlan');await L('#label').fill('Создайте VLAN 30');await L('#weight').fill('60');await L('#target').fill('30');await act('addtest');await act('saverule');await act('savetask');await score(0);
 await jack(1,3);await jack(2,0);await score(40);
 await cli(1);await cmd('en','conf t','vlan 30','end');await score(100);await act('termclose');
 const full=await download('save',out+'full.json');assert.equal(full.lab.edges.length,1);await act('project');const student=await download('student',out+'student.json');assert.equal(student.lab.edges.length,0);assert.equal(student.lab.task.rules.length,2);
 await upload(out+'student.json');await act('accept');await score(0);
 console.log('48p, new lab 0->40->100, files, student import clean OK');
 await act('cu');await node(1).click();await jack(1,3);await node(2).click();await jack(2,0);await score(40);await act('map');
 const r=await node(1).boundingBox();await page.mouse.move(r.x+10,r.y+20);await page.mouse.down();await page.mouse.move(r.x+98,r.y+30,{steps:8});await page.mouse.up();
 assert.notEqual(await ev('device(1).x'),0);
 await node(2).click();await L('#address').fill('10.0.0.1/24');await act('applydev');assert.equal(await ev('device(2).ip'),'10.0.0.1');
 console.log('Logical wiring, drag, IP OK');
 await upload('examples/Huawei-lab.topo');
 console.log('eNSP sample',await ev('incoming?[incoming.lab.nodes.length,incoming.lab.edges.length,incoming.lab.nodes[2].ip]:document.querySelector("#error").innerText'));
 assert.deepEqual(await ev('[incoming.lab.nodes.length,incoming.lab.edges.length,incoming.lab.nodes[2].ip]'),[4,3,'192.168.0.1']);await act('accept');
 
 await upload('examples/Cisco-network.xml');
 assert.deepEqual(await ev('[incoming.lab.nodes.length,incoming.lab.edges.length,incoming.lab.edges[0].p]'),[2,1,4]);await act('accept');
 await upload({name:'test.pkt',mimeType:'application/octet-stream',buffer:Buffer.from([3,2,1,0])});assert.ok((await L('#error').innerText()).includes('двоичный'));await act('close');assert.equal(await ev('lab.nodes.length'),2);
 console.log('Cisco XML test fixture + invalid binary, project preserved OK');
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(500);
 assert.equal(await ev('lab.nodes.length'),6);await page.screenshot({path:out+'mobile.png'});await click('.sideright');await score(60);await click('#exercise [data-act="right"]');await click('.sideleft');await click('[data-vendor=h]');assert.equal(await ev('vendor'), 'h');await act('physical');await page.screenshot({path:out+'mobile2.png'});
 console.log('Offline, mobile drawer OK');assert.equal(errors.length,0);console.log('ALL PASS')
 }catch(e){console.error(e);await page?.screenshot({path:out+'error.png'});process.exitCode=1}finally{await browser.close()}
})();




