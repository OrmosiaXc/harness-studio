import {fileURLToPath} from 'node:url';
const bridge=process.env.HARNESS_MODE==='mac-bridge';
const container=process.env.HARNESS_MODE==='container';
const store=bridge?null:await import('./store.mjs');
const dataDir=store?.dataDir??process.env.HARNESS_DATA_DIR??fileURLToPath(new URL('../../数据/',import.meta.url));
import {launch} from './launch.mjs';
import {syncAssets} from './resources.mjs';
import http from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const run=promisify(execFile);
const port=Number(process.env.HARNESS_PORT || 4271);
const origin='http://127.0.0.1:'+port;
const files={'/':'index.html','/index.html':'index.html','/storage.js':'storage.js','/app.js':'app.js','/discover.js':'discover.js','/profiles.js':'profiles.js','/style.css':'style.css'};
let busy=false;
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const json=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(data))};
 if(req.headers.host!==new URL(origin).host)return json(403,{error:'仅允许本机访问'});
 const toolsRoute=['/api/launch','/api/discover'].includes(req.url);
 if(bridge){
  if(req.method==='GET'&&req.url==='/api/health')return json(200,{service:'harness-mac-bridge'});
  if(!toolsRoute)return json(404,{error:'未知请求'});
  if(req.headers.origin!==process.env.HARNESS_UI_ORIGIN)return json(403,{error:'无效工作台来源'});
  res.setHeader('Access-Control-Allow-Origin',process.env.HARNESS_UI_ORIGIN);
  res.setHeader('Vary','Origin');
  if(req.method==='OPTIONS'){
   res.writeHead(204,{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'});return res.end()
  }
 }
 if(container&&toolsRoute)return json(503,{error:'此操作需要 Mac 客户端连接服务'});
 if(req.method==='GET' && ['/api/health','/api/workspace'].includes(req.url)){
  try{return json(200,req.url==='/api/health'?{service:'harness-studio',...store.probe()}:{...store.readWorkspace(),...(container?{hostToolsPort:Number(process.env.HARNESS_BRIDGE_PORT||4273)}:{})})}
  catch{return json(500,{error:'无法读取工作区数据库'})}
 }
 if(req.method==='GET'&&Object.hasOwn(files,req.url)){
 const file=files[req.url];res.setHeader('Content-Type',({'html':'text/html','css':'text/css','js':'application/javascript'})[file.split('.').pop()]+'; charset=utf-8');
 try{res.end(await readFile(new URL('../ui/'+file,import.meta.url)))}catch{res.statusCode=404;res.end()}return
 }
 if(!['/api/drafts/read','/api/drafts/write','/api/workspace','/api/discover','/api/resources','/api/launch'].includes(req.url)||req.method!=='POST')return json(404,{error:'未知请求'});
 if((!bridge&&req.headers.origin!==origin)||req.headers['content-type']!=='application/json')return json(403,{error:'无效来源'});
 const chunks=[];let size=0,args;
 const limit=req.url==='/api/discover'?16000:16*1024*1024;
 try{
  for await(const chunk of req){size+=chunk.length;if(size>limit)return json(413,{error:'请求体超过容量限制'});chunks.push(chunk)}
  args=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 }catch{return json(400,{error:'请求格式错误'})}
 if(req.url.startsWith('/api/drafts/')){
  try{return json(200,req.url.endsWith('/read')?store.readDrafts(args):store.writeDrafts(args))}
  catch(e){return json(e.status||500,{error:e.status?e.message:'草稿读写失败'})}
 }
 if(req.url==='/api/workspace'){
  try{return json(200,store.saveWorkspace(args||{}))}
  catch(e){return json(e.status||500,{error:e.status?e.message:'工作区保存失败，请检查磁盘空间与写入权限'})}
 }
 if(req.url==='/api/launch'){try{return json(200,await launch(args))}catch(e){return json(400,{error:e.message})}}
 if(req.url==='/api/resources'){try{return json(200,{resources:await syncAssets(args.resources)})}catch{return json(400,{error:'资源同步失败，请检查登记内容与目录写入权限'})}}
 const {agent,kind,need}=args||{};
 if(!['Skill','MCP'].includes(kind)||!['Qoder','Codex'].includes(agent)||typeof need!=='string'||!need.trim())return json(400,{error:'请填写业务需求并选择工具'});
 if(busy)return json(409,{error:'已有调研正在进行，请稍后再试'});
 busy=true;let cwd;
 const abort=new AbortController();res.on('close',()=>abort.abort());
 try{
 const cacheDir=join(dataDir,'缓存');await mkdir(cacheDir,{recursive:true,mode:0o700});
 cwd=await mkdtemp(join(cacheDir,'harness-research-'));
 const prompt='根据以下业务需求检索公开的开源 '+kind+'。先理解输入、目标成果和限制，自行提炼中英文检索词，使用可用的网络搜索工具查阅真实仓库。仅做公开资料调研，不安装、不执行仓库内容。结果最多五条，给出具体来源（Skill 优先 SKILL.md）、业务匹配理由、适配条件和许可证。只输出 JSON 数组，每项字段 name,desc,url,license 均为字符串。没有可靠结果返回 []。不能联网请报告错误。业务说明：'+need;
 const isQ=agent==='Qoder';
 const {stdout}=await run(isQ?'qodercli':'codex',isQ?['--permission-mode','plan','-p','--',prompt]:['-c','web_search="live"','exec','--skip-git-repo-check','--sandbox','read-only',prompt],{cwd,timeout:180000,maxBuffer:2e6,signal:abort.signal});
 const results=JSON.parse(stdout.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''));
 if(!Array.isArray(results))throw Error();
 json(200,{results:results.filter(x=>x&&['name','desc','url','license'].every(k=>typeof x[k]==='string')&&/^https:\/\//i.test(x.url)).slice(0,5)})
 }catch(e){if(!res.destroyed)json(502,{error:e.code==='ENOENT'?'未找到所选 CLI，请检查 PATH。':'CLI 未返回可解析的调研结果，请检查本机登录、联网能力或稍后重试。'})}
 finally{busy=false;if(cwd)await rm(cwd,{recursive:true,force:true})}
}).listen(port,container?'0.0.0.0':'127.0.0.1',()=>console.log(origin));
