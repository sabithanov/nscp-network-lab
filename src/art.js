const logo=`<svg width="35" height="35" viewBox="0 0 36 36" fill="none"><rect width="36" height="36" rx="11" fill="#265bfa"/><path d="M9 24V11L27 25V12" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="9" cy="25" r="3.1" fill="#77f5fc"/><circle cx="27" cy="11" r="3.1" fill="#77f5fc"/></svg>`;
const brand=v=>v==='c'?`<svg width="31" height="20" viewBox="0 0 40 24" stroke="#008abd" stroke-width="2.5" stroke-linecap="round">${[3,9,17,9,3,9,17,9,3].map((h,i)=>`<path d="M${2+i*4.5} ${13-h*.6}v${h}"/>`).join('')}</svg>`:`<svg width="23" height="20" viewBox="0 0 30 24" fill="#df2438">${range(8).map(i=>`<path transform="rotate(${(i-4.5)*21},15,21)" d="M15 19Q10 7 15 3Q20 8 15 19Z"/>`).join('')}</svg>`;
let uid=0;
function art(d){
 if(router(d)||ap(d)||ctrl(d))return gearArt(d);
 const id='a'+uid++,hw=vendor==='h',deep=hw?'#6d8191':'#172e55';
 const grad=(n,arr,dir='0%')=>`<linearGradient id="${id+n}" x2="${dir}" y2="100%">${arr.map((x,i)=>`<stop offset="${i*100/(arr.length-1)}%" stop-color="${x}"/>`).join('')}</linearGradient>`;
 const defs=grad('top',hw?['#f8fdff','#bccadd','#e6eff8']:['#7896bc','#395581','#637fa8'],'95%')+grad('front',hw?['#fafcff','#c3d1dc','#a7b8c8']:['#425e80','#293f61','#1b304f'])+grad('pc',['#687c98','#294461','#10223c'],'80%')+grad('screen',['#63d9ff','#137bfd','#423adf'],'65%')+grad('silver',['#bccfe6','#8399b7','#e4eaf4'],'90%');
 let art='';
 if(sw(d)){
 let many=d.n===48;
 art=`<path d="M4 40L44 10H193L154 40Z" fill="url(#${id}top)" stroke="${hw?'#8a9cb0':'#456486'}" stroke-linejoin="round"/>
 <path d="M154 40L193 10V42L154 72Z" fill="${deep}"/><path d="M5 40H154V72H5Q4 72 4 70V41Z" fill="url(#${id}front)" stroke="${deep}"/>
 <path d="M4 41H154L193 11" stroke="white" opacity=".44" fill="none"/><path d="M6 70H153" stroke="#000" opacity=".32"/>
 <g transform="matrix(1 0 -1.3 1 68 15)" fill="#fff" opacity=".94"><path d="M0 5h25V1l9 6-9 6V9H0z M59 17H34v-4l-9 6 9 6v-4h25z" transform="translate(0 -1) scale(1 .79)"/></g>
 <g transform="matrix(1 0 0 -.76 160 46)">${range(8).map(i=>`<rect x="${i*3.4}" y="0" width="1.6" height="15" rx=".6" fill="#07172a" opacity=".8"/>`).join('')}</g>
 <rect x="8" y="46" width="15" height="2.4" rx="1" fill="${hw?'#13a09c':'#9ac4f8'}"/><circle cx="10" cy="56" r="1.7" fill="#70ed9d"/><circle cx="16" cy="56" r="1.7" fill="#70ed9d"/>
 <rect x="27" y="46" width="99" height="19" rx="1" fill="#7f95ad"/>
 ${range(d.n).map(i=>{let w=many?4:8;return `<g transform="translate(${28+Math.floor((i-1)/2)*w+(i>d.n/2?1.6:0)} ${i%2?47:56})"><rect width="${w-.65}" height="8" fill="#081728"/><path d="M1 2h${w-2}" stroke="#cdad62"/><rect x="1" y="6" width="1.5" height="1" fill="${i%3?'#64ffaa':'#e7a438'}"/></g>`}).join('')}
 ${range(4).map(i=>`<rect x="${131+Math.floor((i-1)/2)*9}" y="${i%2?47:56}" width="7.5" height="8" fill="#0b192b" stroke="#c2d2df"/>`).join('')}`
 }else if(d.kind==='srv'){
 art=range(3).map(i=>`<g transform="translate(2 ${i*25-17})"><path d="M28 30L58 10H141L111 30Z" fill="url(#${id}silver)"/><path d="M111 30L141 10V32L111 52Z" fill="#1f334b"/><rect x="28" y="30" width="83" height="22" rx="2" fill="url(#${id}pc)"/><circle cx="99" cy="40" r="3" fill="#49f2bf"/>${range(10).map(j=>`<path d="M${30+5*j} 36v11" stroke="#94abc9" stroke-width="2"/>`).join('')}</g>`).join('')
 }else{
 const book=d.kind==='book';
 art=`<g transform="translate(${book?14:0} 0)">
 ${book?'':`<path d="M38 94L52 85H93L78 96H38Z" fill="url(#${id}silver)" stroke="#657b96" stroke-width="2"/><path d="M54 71v18q4 4 19 0V71Z" fill="url(#${id}pc)"/>`}
 <rect x="6" y="9" width="114" height="69" rx="5" fill="#101d35" stroke="#546884" stroke-width="2"/>
 <rect x="11" y="14" width="104" height="56" rx="1" fill="url(#${id}screen)"/>
 <path d="M11 54Q43 59 59 38T115 21V70H11Z" fill="#9aedff" opacity=".43"/>
 <path d="M11 67Q33 45 64 52T115 33V70H11Z" fill="#1945d7" opacity=".75"/>
 <path d="M11 59Q43 40 65 58T115 43V70H11Z" fill="#2427a8" opacity=".56"/>
 <path d="M11 65Q32 51 50 62T115 51V70H11Z" fill="#5387ff" opacity=".7"/>
 <circle cx="63" cy="74" r="1.4" fill="#9cbbd8"/>
 ${book?`<path d="M6 78H120L132 91V95H-5V91Z" fill="#445b76"/><path d="M6 78H120L132 91H-5Z" fill="url(#${id}silver)"/><path d="M17 80H110L115 86H12Z" fill="#45617b"/>`:`<path d="M122 26L134 18H156L147 26Z" fill="#899cb5"/><path d="M147 26L156 18V83L147 91Z" fill="#142842"/><rect x="122" y="26" width="25" height="65" rx="2" fill="url(#${id}pc)"/><circle cx="135" cy="36" r="2.5" fill="#5eefb2"/>${range(6).map(i=>`<path d="M127 ${61+3*i}h15" stroke="#0e2135" stroke-width="1.6"/>`).join('')}`}</g>`
 }
 return `<svg class="machine" viewBox="0 0 ${sw(d)?'200 85':'162 106'}" aria-hidden="true"><defs>${defs}</defs>${art}</svg>`
}
function plug(k){
 return `<svg width="46" height="29" viewBox="0 0 52 32" aria-hidden="true"><path d="M2 26C17 26 11 16 24 16" fill="none" stroke="${colors[k]}" stroke-width="5" stroke-linecap="round"/><path d="M1 25C16 25 10 15 24 15" fill="none" stroke="#fff" opacity=".45"/><rect x="31" y="8" width="16" height="16" rx="2" fill="#dce5ef" stroke="#97a8bd"/><path d="M33 8l-7-5" stroke="#899cb0" stroke-width="1.7"/><rect x="20" y="10" width="16" height="12" rx="3" fill="${colors[k]}"/><path d="M23 11v10m3-10v10m3-10v10" stroke="#21366e" opacity=".3"/><path d="M42 11h5m-5 3h5m-5 3h5m-5 3h5" stroke="#d6a044" stroke-width="1.8"/></svg>`
}
const at=(x,y)=>`left:${x}px;top:${y}px;`;
const dims=(d,p)=>{
 if(router(d)||ctrl(d))return gearDims(d,p);
 if(!sw(d))return [p<0?143:55,71,39,29];
 if(p<0)return [140,70,35,27];
 const fo=p>d.n,j=fo?p-d.n-1:p-1,step=d.n===24?39:20;
 return [fo?725+47*Math.floor(j/2):204+step*Math.floor(j/2)+Math.floor(j/12)*9,j%2?93:54,fo?39:step-3,27]
};
let rackHeight=0;
function rack(){
 let data={},y=0,rows='',paths='',pins={},nodes=lab.nodes;
 const panels=[...nodes.filter(chassis),...nodes.filter(d=>!chassis(d))];
 function socket(d,p,left,top){
  const [x,y,w,h]=dims(d,p),k=ptype(d,p),e=edgeAt(d.id,p),lit=enabled(e),name=port(d,p);
  pins[d.id+'-'+p]=[x+left,y+top,w,h];const active=pending&&pending.id===d.id&&pending.p===p;
  const hint=d.name+' · '+name+(e?' ↔ '+other(e,d.id)[0].name+' '+port(...other(e,d.id)):' · '+(k==='co'?'Консоль':k==='fo'?'SFP':'RJ-45'));
  return `<button title="${esc(hint)}" aria-label="${esc(hint)}" data-jack="${d.id},${p}" class="jack ${k} ${!chassis(d)||sw(d)?p%2===0?'below':'':'networkport'} ${e?'busy':''} ${active?'chosen':''} ${tool===k?'ready':''}" style="${at(x,y)}width:${w}px;height:${h}px;--wire:${colors[k]}"><small>${router(d)||ctrl(d)?name:p===-1?name:p===0?'ETH 0':p}</small><i></i><b class="led ${e?lit?'lit':'dead':''}"></b>${e?'<span></span>':''}</button>`
 }
 let pc=0;
 panels.forEach((d,i)=>{
  const isSw=chassis(d),x=isSw?0:pc%4*220,top=y,w=isSw?858:198;
  const label=`<button class="rackname" data-open="${d.id}"><i class="status"></i>${esc(d.name)} <span>${esc(isSw?model(d):d.ip||model(d))}</span></button>`;
  const face=isSw?`<div class="face ${vendor}"><i class="bolt"></i><i class="bolt"></i><i class="bolt"></i><i class="bolt"></i><div class="maker">${d.kind==='isp'?I('Network',22):brand(vendor)}<b>${d.kind==='isp'?'ISP':vendors[vendor]}</b></div><div class="lights">SYS <b></b><br>STAT <b></b></div>${faceExtra(d)}<span class="vents"></span></div>`:`<div class="face host ${ap(d)?'aphost':''}"><span class="vents"></span><span class="vents"></span></div>`;
  rows+=`<div class="rackrow ${isSw?'rackdevice':'rackhost'}" style="${at(x,top)}width:${w}px">${label}${face}${ports(d).map(p=>socket(d,p,x,top)).join('')}<button class="rackcli" data-cli="${d.id}" title="Открыть консоль">${I('SquareTerminal',17)}</button></div>`;
  data[d.id]=top;
  if(isSw)y+=208;else if(++pc%4===0||i===panels.length-1)y+=183
 });
 rackHeight=y-22;
 if(showWires)lab.edges.forEach((e,i)=>{
  let a=pins[e.a+'-'+e.p],b=pins[e.b+'-'+e.q];if(!a||!b)return;
  if(a[1]>b[1])[a,b]=[b,a];
  let [x1,y1]=a,[x2,y2]=b;
  
  const avoidTop=y1%208===54&&data[e.a]!==data[e.b];
  let path=`M${x1},${y1}`;
  if(avoidTop){const side=x1>600?x1+23:x1-22;path+=` C${x1} ${y1+17} ${side} ${y1+11} ${side} ${y1+34}`;x1=side;y1+=34}
  let drop=y1+Math.max(60,140-y1%208)+i%3*13;
  if(data[e.a]===data[e.b])path+=` C${x1} ${y1+111} ${x2} ${y2+111} ${x2} ${y2}`;
  else if(y2-y1>255){
    let side=x2>430?895+i%3*10:-33-i%3*11,lower=y2-101-i%3*9;
    path+=` C${x1} ${drop+60} ${side} ${drop-40} ${side} ${drop+56} L${side} ${Math.max(drop+56,lower-55)} C${side} ${lower+57} ${x2} ${lower-44} ${x2} ${y2}`;
  }else path+=` C${x1} ${y1+111} ${x2} ${y2-122} ${x2} ${y2}`;
  const col=enabled(e)?colors[e.k]:'#96a3b5';
  paths+=`<g fill="none" stroke-linecap="round"><path d="${path}" stroke="#101d36" stroke-width="13" opacity=".13" transform="translate(1 3)"/><path d="${path}" stroke="${col}" stroke-width="11"/><path d="${path}" stroke="#fff" stroke-width="3" opacity=".46" transform="translate(-1 -2)"/><path data-edge="${i}" d="${path}" stroke="transparent" pathLength="100" stroke-dasharray="84 100" stroke-dashoffset="-8" stroke-linecap="butt" stroke-width="14"/></g>`;
 });
 return `<div id="rack" style="${at(-429,-rackHeight/2)}">${rows}<svg class="patches" width="858" height="${Math.max(y,0)}">${paths}</svg></div>`
}
