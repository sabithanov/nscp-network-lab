const {chromium}=require('playwright-core'), fs=require('node:fs'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const out='test-results/';fs.mkdirSync(out,{recursive:true});
const url=process.env.NSCP_TEST_URL||pathToFileURL(path.resolve('docs/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:1610,height:1024}});
 const errors=[];page.on('pageerror',e=>{errors.push(e);console.error(e.message)});page.setDefaultTimeout(5000);
 const ev=s=>page.evaluate(s),L=s=>page.locator(s).first(),click=s=>L(s).click(),act=a=>click('[data-act="'+a+'"]'),fill=(id,value)=>L('#'+id).fill(value),node=n=>click('[data-node="'+n+'"]');
 const shot=async(name)=>{await page.mouse.move(1,1);await page.waitForTimeout(200);await page.screenshot({path:out+name+'.png'})};
 const key=async(...commands)=>{for(const q of commands){await fill('cmd',q);await L('#cmd').press('Enter');if((await L('#screen').textContent()).includes('Проверьте команду'))throw Error('CLI failed '+q)}};
 const score=async value=>assert.equal(await ev('score().percent'),value);
 const lab=async name=>{await act('labs');await act(name);await act('confirm')};
 const validate=async()=>assert.equal(await ev('!!validate(JSON.parse(JSON.stringify(lab)))'),true);
 try{
  await page.goto(url+'#editor');await ev('document.fonts.ready');
  await shot('01-Cisco');await act('labs');await shot('06-Labs');await act('close');
  await lab('branch');await score(35);await validate();await shot('07-Branch');
  assert.equal(await ev('device(3).ip'),'192.168.10.100');assert.equal(await ev('sim.trace(device(3),device(4)).ok'),false);
  await node(2);await click('[data-sub="2"]');await shot('08-OSPF');await fill('area2','0');await act('applyrouter');await score(100);
  assert.deepEqual(await ev('sim.trace(device(3),device(4)).hops'),['PC1','R1','R2','Server1']);
  await page.reload();await score(100);
  await act('physical');await shot('09-Routers');await click('[data-cli="2"]');await key('enable','show ip route','show ip ospf neighbor','conf t','int gi0/0/1','shutdown');await score(35);
  await key('no shutdown','end','show ip ospf neighbor');await score(100);
  await act('termclose');await click('[data-jack="1,2"]');await act('cut');await score(20);
  await click('[data-jack="1,2"]');await click('[data-jack="2,2"]');await score(100);
  await act('map');await act('ping');await page.selectOption('#srcHost','3');await page.selectOption('#dstHost','4');await act('runping');assert.ok((await L('#trace').textContent()).includes('Доступен'));await act('close');
  await validate();console.log('Cisco OSPF, DHCP, round trip, outage, physical reconnect OK');
  await lab('wifi');await validate();await score(50);await shot('10-Wireless');
  await node(1);await click('[data-sub="1"]');await act('addr');await L('#staticlist input[id^=dst]').fill('0.0.0.0/0');await L('#staticlist input[id^=via]').fill('198.51.100.1');await act('applyrouter');await score(100);
  assert.deepEqual(await ev('sim.trace(device(7),device(3)).hops'),['WiFi1','R1','ISP1','Web']);
  await node(5);await fill('airkey','LearnOnly');await act('applydev');await score(40);
  await node(7);await fill('joinkey','LearnOnly');await act('applydev');await score(100);
  await node(6);await L('#radioon').uncheck();await act('applydev');await score(40);
  await act('undo');await score(100);await validate();await page.reload();await score(100);
  console.log('ISP static route, access controller, AP key failure, DHCP, radio off/undo OK');
  await click('[data-vendor="h"]');await lab('branch');await act('physical');await click('[data-cli="2"]');
  await key('system-view','ospf 1 router-id 2.2.2.2','area 0','network 10.0.0.0 0.0.0.3','return','display ip routing-table','display ospf peer brief');await score(100);await validate();
  await act('termclose');await act('map');await lab('wifi');await act('physical');await click('[data-cli="1"]');
  await key('system-view','ip route-static 0.0.0.0 0 198.51.100.1','return','display ip routing-table');await score(100);
  await act('termclose');await validate();await page.reload();await score(100);
  console.log('Huawei OSPF, Wi-Fi, provider and static default via CLI OK');
  await page.setViewportSize({width:390,height:844});await shot('phone-network');await act('labs');await shot('phone-labs');await act('close');
  assert.equal(errors.length,0);console.log('NETWORK PASS')
 }catch(e){console.error(e);console.log(await ev('document.querySelector("#error")?.innerText'));await shot('net-error');process.exitCode=1}
 finally{await browser.close()}
})();
