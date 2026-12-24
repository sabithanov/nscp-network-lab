const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
module.exports=function(){
 const node=process.execPath,options={cwd:__dirname,stdio:'inherit'};
 execFileSync(node,['node_modules/typescript/bin/tsc','--noEmit'],options);
 execFileSync(node,['node_modules/vite/bin/vite.js','build'],options);
 const read=name=>fs.readFileSync(path.join(__dirname,'dist',name),'utf8').replace(/\r\n/g,'\n');
 let html=read('index.html');
 html=html.replace(/<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/,(_,file)=>'<style>'+read(file)+'</style>');
 html=html.replace(/<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/,(_,file)=>'<script type="module">'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>');
 if(/\.\/assets\/index-/.test(html))throw new Error('Unbundled assets');
 return JSON.stringify(html).replaceAll('<','\\u003c');
};
