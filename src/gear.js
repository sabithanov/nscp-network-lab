function gearArt(d){
 const id='gear'+uid++,hw=vendor==='h',isp=d.kind==='isp';
 const body=hw?'#d9e5ef':'#2d4964';
 const glyph=ctrl(d)||ap(d)?`<path d="M-25 0 Q0 -21 25 0 M-16 8Q0 -6 16 8 M-6 16Q0 10 6 16" stroke-width="6" fill="none" stroke-linecap="round"/>`:`<path d="M-8 -4h-23l8-7m-8 7 8 7M8 4h23l-8 7m8-7-8-7M-4 8v13l-7-6m7 6 7-6M4-8v-13l7 6m-7-6-7 6" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`;
 const theme=isp?'#6264b7':hw?'#759bab':'#137cb7';
 if(isp)return `<svg class="machine" viewBox="0 0 200 100"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#b9b1ff"/><stop offset="1" stop-color="#5967ca"/></linearGradient></defs><path d="M47 88C1 88 1 37 44 36C43 3 98-6 118 24C142 10 167 27 165 45C201 50 194 88 162 88Z" fill="#393c86" transform="translate(0 5)"/><path d="M47 88C1 88 1 37 44 36C43 3 98-6 118 24C142 10 167 27 165 45C201 50 194 88 162 88Z" fill="url(#${id})" stroke="#7479df" stroke-width="1.5"/><g transform="translate(102 53)" stroke="white">${glyph}</g></svg>`;
 if(ap(d))return `<svg class="machine" viewBox="0 0 150 100"><defs><linearGradient id="${id}" x2=".3" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#d8e5f1"/></linearGradient></defs><ellipse cx="75" cy="56" rx="59" ry="35" fill="#8197ad"/><ellipse cx="75" cy="50" rx="60" ry="35" fill="url(#${id})" stroke="#9eb5cb" stroke-width="2"/><g transform="translate(75 48) scale(.84 .73)" stroke="${theme}">${glyph}</g><path d="M66 79H84" stroke="#15ba8e" stroke-width="4" stroke-linecap="round"/></svg>`;
 const [,cu,fo]=profile(d);
 return `<svg class="machine" viewBox="0 0 200 90"><defs>
 <linearGradient id="${id}top" x2=".7" y2="1"><stop stop-color="${hw?'#fff':'#648eb5'}"/><stop offset="1" stop-color="${hw?'#c4d2df':'#294869'}"/></linearGradient>
 <linearGradient id="${id}front" x2="0" y2="1"><stop stop-color="${body}"/><stop offset="1" stop-color="${hw?'#9cabb9':'#182c42'}"/></linearGradient></defs>
 <path d="M6 40L41 8H193L157 40Z" fill="url(#${id}top)" stroke="#657f97"/><path d="M157 40L193 8V45L157 80Z" fill="${hw?'#768da2':'#142e49'}"/>
 <rect x="6" y="40" width="151" height="40" rx="2" fill="url(#${id}front)" stroke="#3b536a"/><path d="M7 42H156L192 10" stroke="white" opacity=".52" fill="none"/>
 <g transform="matrix(.97 0 -.62 .52 98 24)" stroke="${hw?'#447389':'#f4faff'}">${glyph}</g>
 <path d="M8 77H155" stroke="${hw?'#00a39f':'#0b9df4'}" stroke-width="3"/>
 <g fill="#1a2c42" stroke="#5c7893">${range(2).map(i=>`<rect x="12" y="${36+i*12}" width="40" height="10" rx="1" fill="#21354c"/>`).join('')}</g><circle cx="59" cy="51" r="2" fill="#48e692"/><circle cx="59" cy="60" r="2" fill="#48e692"/>
 ${range(cu+fo).map(i=>`<g transform="translate(${70+(i-1)%5*16} ${cu+fo>5&&i>5?61:46})"><rect width="13" height="12" fill="#0b121f" stroke="${i<=cu?'#92a4b6':'#eff5ff'}" stroke-width="1.7"/><path d="M2 3h9" stroke="#d2ab66" stroke-width="2"/><circle cx="10" cy="9" r="1" fill="#5bf69f"/></g>`).join('')}
 <g transform="matrix(1 0 0 -.88 161 54)">${range(8).map(i=>`<rect x="${i*3.1}" y="0" width="1.5" height="15" rx=".6" fill="#07172a" opacity=".8"/>`).join('')}</g></svg>`
}
function gearDims(d,p){
 if(p===-1)return [164,73,38,29];
 if(ctrl(d))return [466,73,47,30];
 const count=rports(d).length,step=Math.min(111,538/count);
 return [517+step*(p-1-(count-1)/2),73,43,30]
}
function faceExtra(d){
 if(sw(d))return '<span class="sfp">SFP</span>';
 const n=router(d)?rports(d).length:1;
 return `<div class="rackTitle">${esc(model(d))}</div><i class="slotbar"></i>${n<=4?'<div class="blankModule"><i></i><i></i></div>':''}${n<6?'<div class="blankModule right"><i></i><i></i></div>':''}`
}
function antennaWires(){
 return sim.sessions.filter(s=>s.a).map(({h,a,reason})=>{
  const col=reason?'#d79c9c':'#8057d9';
  return `<svg class="logicalwire" overflow="visible" width="1" height="1"><path d="M${a.x} ${a.y} L${h.x} ${h.y}" stroke="${col}" stroke-dasharray="6 6" stroke-width="3" fill="none"/></svg><span class="linklabel airlabel" style="${at((a.x+h.x)/2,(a.y+h.y)/2-15)}">${I('Wifi',14)} ${reason?'OFF':'Wi-Fi'}</span>`
 }).join('')
}
function catalogCards(card){
 return `<h3>Маршрутизаторы</h3>${[2,3].map(n=>{const [title,c,f]=profile({kind:'rt',n});return card('rt',n,title,c+' × GE'+(f?' · '+f+' × SFP':''))}).join('')}${card('isp',0,'Провайдер','ISP · 4 GE + 2 SFP')}
 <h3>Беспроводная сеть</h3>${card('ac',0,profile({kind:'ac'})[0],'Контроллер Wi-Fi')+card('ap',0,profile({kind:'ap'})[0],'Точка доступа')}`
}
