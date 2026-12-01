import {readdir,open} from 'node:fs/promises';
import {join,basename,extname,relative} from 'node:path';
async function prefix(path){
 const file=await open(path,'r');try{const buffer=Buffer.alloc(16384);const {bytesRead}=await file.read(buffer);return buffer.toString('utf8',0,bytesRead)}finally{await file.close()}
}
export async function scanResources(root){
 const rows=[];
 for(const type of ['知识库','Skill','MCP']){
  async function walk(dir){
   let entries;try{entries=await readdir(dir,{withFileTypes:true})}catch(e){if(['ENOENT','EACCES'].includes(e.code))return;throw e}
   if(entries.some(e=>e.name==='登记.json'&&e.isFile()))return;
   function add(path,name,purpose){rows.push([name,type,path,{diskId:relative(root,path),purpose}])}
   if(type==='Skill'&&entries.some(e=>e.isFile()&&e.name==='SKILL.md')){
    const md=await prefix(join(dir,'SKILL.md')).catch(()=>''),meta=md.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1]||'';
    const field=k=>(meta.match(new RegExp('^'+k+':[ \\t]*(.*)$','m'))?.[1]||'').trim().replace(/^["']|["']$/g,'');
    const desc=field('description');
    add(dir,field('name')||basename(dir),(/^[>|][-+]?$/.test(desc)?meta.match(/^description:.*\n((?:[ \t]+[^\n]+\n?)*)/m)?.[1]?.trim():desc)||'本地 Skill 目录，详见 SKILL.md');return
   }
   for(const e of entries){
    if((e.name.startsWith('.')&&!(type==='MCP'&&e.name==='.mcp.json'))||['node_modules','__pycache__'].includes(e.name))continue;
    const path=join(dir,e.name);
    if(e.isDirectory()){await walk(path);continue}
    if(!e.isFile())continue;
    if(type==='MCP'&&/\.(jsonc?|ya?ml|toml)(\.(example|template|sample))?$/i.test(e.name))add(path,e.name,'本地 MCP 配置模板，连接待验证。');
    if(type==='知识库')add(path,e.name,(extname(e.name).slice(1).toUpperCase()||'本地')+' 资料 · '+relative(join(root,type),path))
   }
  }
  await walk(join(root,type))
 }
 return rows
}
