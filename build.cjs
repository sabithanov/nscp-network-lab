const fs=require('node:fs'), L=require('lucide');
const read=p=>fs.readFileSync(p,'utf-8').replace(/\r\n/g,'\n'), base=p=>fs.readFileSync(p).toString('base64');
const names='Network Server Cable SquareTerminal Save FileDown Download Upload Undo2 Redo2 MousePointer2 Hand Trash2 PanelsTopLeft Plus Minus Maximize Scan Eye EyeOff PencilLine Copy ClipboardCheck ListChecks Lightbulb RotateCcw BookOpen CircleHelp CircleCheck Check X ChevronDown ChevronRight ChevronUp FolderOpen FolderClosed PanelLeft PanelRight Settings2 CircleAlert Circle Play Unplug Zap Wifi Activity MousePointerClick ArrowUpDown Search GripVertical Ellipsis EthernetPort FilePlus2 Monitor Layers Box ListFilter CheckCheck Move Menu Laptop ExternalLink Wrench Info SendHorizontal HardDrive Plug Lock Power RefreshCcw Trash ShieldCheck SlidersHorizontal SquarePen FileText PanelBottomClose Target MoveVertical CloudCheck CircleDot CornerDownLeft ListRestart Expand SquareDashedMousePointer Link2 FlaskConical BookOpenText NotepadText Shrink BadgeCheck CirclePlus GraduationCap SaveAll Loader Music Captions'.split(' ');
let icons={};for(const n of names){if(!L[n])throw new Error(n); icons[n]=L[n].map(([tag,atts])=>'<'+tag+' '+Object.entries(atts).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}
let fonts='',licenses=read('node_modules/lucide/LICENSE');
for(const [dir,family,weight,file] of [['@fontsource-variable/manrope','Manrope','200 800','manrope-#-wght-normal'],['@fontsource/ibm-plex-mono','Plex','400','ibm-plex-mono-#-400-normal']]){
 const root='node_modules/'+dir+'/';licenses+='\n\n'+read(root+'LICENSE');
 for(const lang of ['latin','cyrillic'])fonts+=`@font-face{font-family:${family};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${base(root+'files/'+file.replace('#',lang)+'.woff2')}) format("woff2");unicode-range:${lang==='latin'?'U+0000-024F,U+2000-206F,U+20AC,U+2116,U+2190-21FF':'U+0400-052F'}}\n`
}
const datacom=require('./datacom/build-inline.cjs')();
const scripts=require('./cli-code.cjs')+['model','network','router-cli','art','gear','cli','ui','tasks','network-ui','labs','import','actions','bridge'].map(p=>read('src/'+p+'.js')).join('\n');
new Function(scripts);
let result=read('src/index.html').replace('/*STYLE*/',()=>fonts+['base','detail','responsive','network','split'].map(n=>read('src/'+n+'.css')).join('\n')).replace('/*SCRIPT*/',()=>`'use strict';\nconst icons=${JSON.stringify(icons)};\n${scripts.replace("/*DATACOM*/''",()=>datacom)}\n`).replace('<!--LICENSE-->',()=>'<!--\n'+licenses.replaceAll('--','—')+'\n-->');
fs.mkdirSync('docs',{recursive:true});
fs.writeFileSync('docs/index.html',result);
fs.writeFileSync('docs/.nojekyll','');
fs.writeFileSync('NSCP.html',result);
console.log('Built docs/index.html and NSCP.html');



