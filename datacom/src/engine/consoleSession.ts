import type { SandboxDevice, SandboxLink, SandboxTerminalLine } from '../types/sandbox';
import { executeSandboxVrpCommand, getSandboxCliPrompt, suggest } from './sandboxVrp';

// Both workspaces apply a paste to the latest state in order, including view changes.
export function runBlock(text:string, id:string, devices:SandboxDevice[], links:SandboxLink[], log:SandboxTerminalLine[], hints=true) {
  const timestamp=Date.now();
  const lines=log.slice();
  const commands=text.split(/\r\n?|\n/);
  let saved=false;
  if(commands.length>512||commands.some(c=>c.length>1000)){
    lines.push({id:String(timestamp),type:'error',text:'За раз можно вставить до 512 строк по 1000 символов. Блок не выполнен.'});
    return {devices,lines,saved};
  }
  for(const [i,raw] of commands.entries()){
    const dev=devices.find(d=>d.id===id)!;
    let cmd=raw.trim().replace(/^(?:<[^>]+>|\[[^\]]+\])\s*/,'');
    if(!cmd||cmd.startsWith('//')||cmd.startsWith('!'))continue;
    if(cmd==='#'){
      if(['user','system'].includes(dev.cliContext.view))continue;
      cmd='quit';
    }
    const key=timestamp+'-'+i;
    const prompt=getSandboxCliPrompt(dev);
    const masked=dev.cliContext.view==='aaa'&&/^\S+\s+\S+\s+p\w*\s+\S+\s+\S+$/i.test(cmd)||dev.cliContext.view==='user-interface'&&/^se/i.test(cmd);
    const echo=masked?cmd.replace(/\S+$/,'******'):cmd;
    lines.push({id:'c-'+key,type:'command',text:prompt+echo});
    if(cmd.endsWith('?')||cmd==='help'){
      lines.push({id:'h-'+key,type:'info',text:hints?suggest(dev,cmd==='help'?'':raw.slice(0,raw.lastIndexOf('?'))).hint:'Подсказки выключены.'});
      continue;
    }
    const res=executeSandboxVrpCommand(cmd,id,devices,links);
    const next=res.nextDevice;
    if(!masked&&next.cliHistory.at(-1)!==cmd)next.cliHistory=[...next.cliHistory.slice(-79),cmd];
    devices=devices.map(d=>d.id===id?next:d);
    saved ||= Boolean(res.triggerSave);
    if(res.clearScreen)lines.length=0;
    for(const [idx,out] of res.outputLines.entries())lines.push({...out,id:'o-'+key+'-'+idx});
  }
  return {devices,lines:lines.slice(-500),saved};
}
