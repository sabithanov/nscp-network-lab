// Keep the two editors mounted independently. Switching workspaces must not
// reset the console mode, the open file, or the user's current topology.
let datacomFrame;
function openWorkspace(){
 const route=location.hash, editor=route==='#editor'||route==='#cisco'||route==='#huawei';
 if(editor){
  if(datacomFrame)datacomFrame.hidden=true;
  for(const id of ['header','workspace','footer'])$('#'+id).inert=false;
  if(route==='#cisco'||route==='#huawei'){
   const v=route[1];if(v!==vendor)switchProject(v,projects[v]?.lab||demo(v),projects[v]?.initial)
  }
  return
 }
 closeModal();
 for(const id of ['header','workspace','footer'])$('#'+id).inert=true;
 if(!datacomFrame){
  const f=document.createElement('iframe');f.id='datacom';f.title='NSCP · Huawei Datacom';
  f.allow='fullscreen; clipboard-write';f.allowFullscreen=true;
  f.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#edf6ff;z-index:9000';
  f.srcdoc=/*DATACOM*/'';
  datacomFrame=f;document.body.appendChild(f);
 }else{
  datacomFrame.hidden=false;
  if(route.startsWith('#exam='))datacomFrame.contentWindow.location.reload();
 }
}
window.addEventListener('hashchange',openWorkspace);
openWorkspace();
