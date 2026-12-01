import {access,cp,lstat,mkdir,mkdtemp,readFile,realpath,rename,rm,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {basename,dirname,isAbsolute,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const run=promisify(execFile);
const studio=fileURLToPath(new URL('../../',import.meta.url));
const pending=new Set();
const inside=(root,path)=>path===root||path.startsWith(root+sep);
function child(root,path){
 if(typeof path!=='string'||isAbsolute(path)||path.split(/[\\/]/).includes('..'))throw Error('实例内路径无效');
 return resolve(root,path)
}
async function copySource(source,target){
 await cp(source,target,{recursive:true,force:false,errorOnExist:true,filter:async p=>{
  const name=basename(p);
  if(['.git','node_modules','__pycache__','.DS_Store'].includes(name)||name.startsWith('.env'))return false;
  if((await lstat(p)).isSymbolicLink())throw Error('来源含符号链接，请先确认实际文件：'+name);
  return true
 }})
}
export async function prepare(config){
 const {id,name,path,template,dirs,resources,rules}=config;
 if(typeof id!=='string'||!name||!path||!Array.isArray(dirs)||!Array.isArray(resources))throw Error('实例配置不完整');
 const target=resolve(studio,path),parent=await realpath(dirname(target)).catch(()=>{throw Error('请先创建目标目录的父文件夹')});
 if(!inside(homedir(),parent)||resolve(parent,basename(target))!==target)throw Error('请选择个人目录下的真实路径');
 const hash=createHash('sha256').update(JSON.stringify(config)).digest('hex');
 const existing=await lstat(target).catch(e=>{if(e.code!=='ENOENT')throw e});
 if(existing){
  if(!existing.isDirectory()||existing.isSymbolicLink())throw Error('目标路径已被占用');
  const marker=await readFile(join(target,'.harness','studio.json'),'utf8').then(JSON.parse).catch(()=>null);
  if(marker?.id!==id)throw Error('目标目录已存在。请使用新的实例目录，以保护已有文件。');
  if(marker.hash!==hash)throw Error('配置已变更。请用新目标目录创建副本，避免覆盖实例内已有工作。');
  return {target,pendingRefs:marker.pendingRefs||0}
 }
 const source=await realpath(template).catch(()=>{throw Error('找不到模板目录，请核对模板路径')});
 if(!inside(homedir(),source)||source===homedir()||inside(source,target))throw Error('模板与实例目录范围无效');
 const stage=await mkdtemp(join(parent,'.studio-build-'));
 try{
  const tree=join(stage,'instance');await mkdir(tree);
  // 模板根文件保留；顶层文件夹按实例目录计划引入。
  const entries=await (await import('node:fs/promises')).readdir(source,{withFileTypes:true});
  const top=new Set(dirs.filter(s=>!s.startsWith(' ')).map(s=>s.trim()));
  for(const e of entries)if(!e.name.startsWith('.')&&(e.isFile()||top.has(e.name)))await copySource(join(source,e.name),join(tree,e.name));
  const stack=[];
  for(const line of dirs){stack.length=(line.length-line.trimStart().length)/2;stack.push(line.trim());await mkdir(child(tree,stack.join('/')),{recursive:true})}
  const index=[];let pendingRefs=0;
  for(const item of resources){
   const folder=child(tree,item.destination);await access(folder);
   let from;
   if(item.diskId)from=child(join(studio,'资源'),item.diskId);
   else if(item.source?.endsWith(' · '+template))from=child(source,item.source.slice(0,-(' · '+template).length));
   else if(isAbsolute(item.source||''))from=item.source;
   if(!from){pendingRefs++;index.push({name:item.name,group:item.group,status:'仅登记，待提供原件',reference:item.source});continue}
   from=await realpath(from);if(!inside(homedir(),from)||from===homedir()||inside(from,stage))throw Error('资源路径无效');
   const dest=join(folder,basename(from));
   if(dest!==resolve(tree,relative(source,from))||!(await lstat(dest).catch(()=>null)))await copySource(from,dest);
   index.push({name:item.name,group:item.group,path:relative(tree,dest)})
  }
  const meta=join(tree,'.harness');await mkdir(meta,{recursive:true});
  await writeFile(join(meta,'resources.json'),JSON.stringify(index,null,2),{flag:'wx'});
  const skill=await readFile(new URL('./instance-start.md',import.meta.url));
  for(const base of ['.agents','.qoder']){
   const dir=join(tree,base,'skills','harness-instance-start');await mkdir(dir,{recursive:true});await writeFile(join(dir,'SKILL.md'),skill,{flag:'wx'})
  }
  const instructions=join(tree,'AGENTS.md');
  if(rules)await writeFile(instructions,rules);
  await writeFile(instructions,'\n\n## Studio 实例入口\n首次接手请读取 .agents/skills/harness-instance-start/SKILL.md 和 .harness/resources.json。\n',{flag:'a'});
  await writeFile(join(meta,'studio.json'),JSON.stringify({id,name,hash,pendingRefs}),{flag:'wx'});
  if(await lstat(target).catch(()=>null))throw Error('目标目录已被占用');
  await rename(tree,target);return {target,pendingRefs}
 }finally{await rm(stage,{recursive:true,force:true})}
}
export async function launch({client,config}){
 if(!['Codex','Qoder'].includes(client))throw Error('未知客户端');
 const key=resolve(studio,config.path);
 if(pending.has(key))throw Error('正在打开此实例');pending.add(key);
 try{
  const result=await prepare(config);
  if(client==='Codex')await run('codex',['app',result.target],{timeout:30000});
  else await run('/usr/bin/open',['-a','/Applications/Qoder CN IDE.app',result.target],{timeout:30000});
  return result
 }finally{pending.delete(key)}
}
