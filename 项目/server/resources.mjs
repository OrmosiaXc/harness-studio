import {scanResources} from './scan.mjs';
import {mkdir,readFile,readdir,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const base=fileURLToPath(new URL('../../资源/',import.meta.url));
const categories=['知识库','Skill','MCP'];
export async function syncAssets(records, root=base){
 if(!Array.isArray(records)||!records.every(r=>Array.isArray(r)&&r.slice(0,3).length===3&&r.slice(0,3).every(v=>typeof v==='string')))throw Error('无效记录');
 for(const group of categories)await mkdir(join(root,group),{recursive:true});
 const all=[];
 for(const row of records){
 if(row[3]?.diskId)continue;
 const [name,type,source,details={}]=row,group=categories.includes(type)?type:'知识库';
 const hash=createHash('sha256').update(JSON.stringify(row)).digest('hex').slice(0,20);
 const dir=join(root,group,name.replace(/[^\p{L}\p{N}_-]/gu,'_').slice(0,48)+'-'+hash);
 await mkdir(dir,{recursive:true});
 const path=join(dir,'登记.json');
 try{await readFile(path);continue}catch(e){if(e.code!=='ENOENT')throw e}
 const temp=path+'.'+randomUUID();await writeFile(temp,JSON.stringify({name,type,source,...(row.length>3?{details}:{} )},null,2));await rename(temp,path)
 }
 for(const group of categories)for(const e of await readdir(join(root,group),{withFileTypes:true})){
 if(!e.isDirectory())continue;
 try{const r=JSON.parse(await readFile(join(root,group,e.name,'登记.json'),'utf8'));if([r.name,r.type,r.source].every(v=>typeof v==='string'))all.push([r.name,r.type,r.source,...(r.details?[r.details]:[])])}catch(e){if(e.code!=='ENOENT')throw e}
 }
 return all.concat(await scanResources(root))
}
