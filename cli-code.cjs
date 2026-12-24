const fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/datacom/src/engine/keywords.js','utf8').replace(/\r\n/g,'\n').replaceAll('export function ','function ');
module.exports='const {resolveCommand,completeCommand}=(()=>{\n'+code+'\nreturn {resolveCommand,completeCommand}})();\n';
