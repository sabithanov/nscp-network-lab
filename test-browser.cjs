const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict');
const url=process.env.NSCP_TEST_URL||require('node:url').pathToFileURL(require('node:path').resolve('docs/index.html')).href;
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1512,height:944}});
page.setDefaultTimeout(20000);
const errors=[];
page.on('pageerror',e=>{errors.push(e);console.error(e.message)});
const shot=async(name)=>{await page.mouse.move(0,0);await page.waitForTimeout(160);await page.screenshot({path:'test-results/'+name+'.png'})};
const f=page.frameLocator('#datacom'),tab=name=>f.getByRole('button',{name,exact:true}).first();
const input=f.getByRole('textbox',{name:/CLI input/});
const cmd=async str=>{await input.fill(str);await input.press('Enter')};
const paste=async (el,text)=>el.evaluate((node,block)=>{
 const clipboardData=new DataTransfer();clipboardData.setData('text/plain',block);
 node.dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}));
},text);
try{
 await page.goto(url);
 await input.waitFor();
 await shot('11-Datacom');
 await input.fill('dis cu');await input.press('Tab');
 assert.equal(await input.inputValue(),'display current-configuration ');
 await input.fill('dis ip ');await input.press('?');
 await f.getByText(/routing-table/).first().waitFor();
 assert.equal(await input.inputValue(),'dis ip ');
 await cmd('sys');await cmd('int g0/0/1');await cmd('p l t');await cmd('p t a v 111 112 50');await cmd('dis th');
 await f.getByText(/port trunk allow-pass vlan/).first().waitFor();
 await input.press('Control+z');
 await input.fill('dis ip ');await input.press('?');
 await shot('12-CLI');
 await input.fill('');
 const commands=JSON.parse(fs.readFileSync('test-results/commands.json'));
 for(const [id,lines] of Object.entries(commands)){
   await tab(id).click();
   await f.locator('input[aria-label="CLI input for '+id+'"]').waitFor();
   await paste(input,lines.join('\n'));
   await page.waitForTimeout(100);
 }
 await f.getByText(/100%/).first().waitFor();await shot('13-Datacom-complete');
 await page.reload();await input.waitFor();await f.getByText(/100%/).first().waitFor();
 console.log('Datacom in browser: Tab, ?, Ctrl+Z, paste across 8 devices, 100% after reload');
 await tab('eNSP · Песочница').click();
 await tab('Training Lab').waitFor();await shot('14-Sandbox');
 const serial=f.locator('input[placeholder*="VRP command"]');
 await serial.fill('dis ip int b');await serial.press('Tab');assert.equal(await serial.inputValue(),'display ip interface brief ');
 await serial.fill('');await paste(serial,'sy\nint ge0/0/0\nip a 10.20.30.1 24\nun sh\ndis th');
 await f.getByText(/ip address 10\.20\.30\.1/).first().waitFor();
 await tab('SW1').click();await serial.fill('sys');await serial.press('Enter');
 await paste(serial,'v b 111 112\nint g0/0/1\np l t\np t a v 111 112\ndis th');
 await f.getByText(/port trunk allow-pass vlan/).first().waitFor();
 console.log('eNSP sandbox console: AR1 and SW1 via console cable');
 await tab('Training Lab').click();
 await tab('Cisco / Huawei').click();
 await page.locator('#datacom').waitFor({state:'hidden'});
 const act=s=>page.locator('[data-act="'+s+'"]').first().click();
 await page.locator('[data-vendor="c"]').click();
 await page.locator('[data-node="2"]').first().dblclick();
 const field=page.locator('#cmd');
 const run=async lines=>{for(const line of lines){await field.fill(line);await field.press('Enter')}};
 await run(['en','conf t','int g1/0/25','sw mo tr','sw tr al vl ad 20','do sh int tr']);
 assert.equal(await page.evaluate('score().percent'),100);
 await field.fill('do sh ru');await field.press('Tab');
 assert.equal(await field.inputValue(),'do show running-config ');
 await field.press('Enter');await run(['end','wr']);
 await act('termclose');await page.locator('[data-vendor="h"]').click();
 await page.locator('[data-node="2"]').first().dblclick();
 await run(['sy','int gi0/0/25','p l t','p t a v 20','dis po v']);
 assert.equal(await page.evaluate('score().percent'),100);
 await act('datacom');await input.waitFor();await f.getByText(/100%/).first().waitFor();
 console.log('Cisco + Huawei editors with abbreviations: both at 100%. Switching preserved the Datacom project.');
 await page.setViewportSize({width:1080,height:770});await shot('layout');
 await page.setViewportSize({width:390,height:844});await shot('mobile-lab');
 assert.equal(errors.length,0);
} catch(err){
 console.log(await f.locator('body').innerText({timeout:2500}).then(t=>t.slice(-750)).catch(()=>'-'));
 await shot('browser-fail').catch(()=>{});throw err;
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
