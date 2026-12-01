const names=['工作台','模板库','个人资源库','实例目录'],icons=['◫','▤','◇','▦'],root='/Users/xiaochen/Work/idea/self-harness/';
const seed={resources:[['材料核验','Skill','验收文档 · 来源与版本检查'],['文档库查询','MCP','参考配置 · 当前授权待核验'],['技术文档章节规范','项目规范','设计文档 · 五类核心章节']],templates:[['编码开发','研发任务、方案、测试与成果索引',root+'编码-开发执行-harness',[2]],['文档 PPT','从资料识别到逐页规划与交付',root+'文档-PPT-Agent',[0,1]],['验收文档','管理材料依据、在编文档与成果',root+'验收-文档编写-harness',[0,2]]],instances:[{name:'能源专题培训备课',t:1,path:'workspaces/能源专题培训备课',refs:[0,1]}]};
const key='harness-studio-demo-v1';let db=workspaceStore.initial||seed,page=0,active=null;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(s,act,cl='')=>'<button class="'+cl+'" onclick="'+act+'">'+s+'</button>';
const dlg=document.querySelector('dialog'),form=document.querySelector('#form'),fields=document.querySelector('#fields');
function modal(title,body,submit,label='保存'){form.querySelector('.actions .primary').textContent=label;fields.innerHTML='<h2>'+title+'</h2>'+body;form.onsubmit=async e=>{e.preventDefault();if(form.dataset.saving)return;form.dataset.saving='1';try{submit(new FormData(form));await workspaceStore.save(db);dlg.close();render()}finally{delete form.dataset.saving}};dlg.showModal()}
const input=(title,n,v='')=>'<label>'+title+'<input required name="'+n+'" value="'+esc(v)+'"></label>';
const checks=ids=>db.resources.map(([n,k],i)=>'<label><input type="checkbox" name="ref" value="'+i+'" '+(ids.includes(i)?'checked':'')+'> '+esc(n)+'　<span class="tag">'+esc(k)+'</span></label>').join('');
const refs=f=>f.getAll('ref').map(Number);
function template(){go(4)}
function resource(){modal('登记个人资源',input('资源名称','name')+'<label>类型<select name="type"><option>Skill</option><option>MCP</option><option>项目规范</option><option>资料模板</option><option>知识库</option><option>资料</option></select></label>'+input('来源、使用场景或历史验证记录','source'),f=>db.resources.push([f.get('name'),f.get('type'),f.get('source')]))}
function instantiate(t){draft={t,refs:[...db.templates[t][3]]};workspaceStore.drafts.setItem('assembly-draft',JSON.stringify(draft));tab=1;go(0)}
function addReference(){
 modal('登记并加入本次实例',input('名称','name')+'<label>类型<select name="type"><option>Skill</option><option>MCP</option><option>知识库</option><option>资料</option></select></label>'+input('来源或使用说明','source'),f=>{
 const type=f.get('type');const id=db.resources.push([f.get('name'),type,f.get('source')])-1;
 draft.refs.push(id);tab=category(db.resources[id]);workspaceStore.drafts.setItem('assembly-draft',JSON.stringify(draft))
 })
}
function go(p,a=null){
 if(document.querySelector('#instanceEditor')?.dataset.dirty==='true' && !confirm('放弃本次未保存的修改？'))return;
 page=p;active=a;render()
}
function cards(){return '<div class="grid">'+db.templates.map(([n,d,path,rs],i)=>'<div class="card"><div class="art" style="--t:'+['#dbe9d5','#ebe1cf','#d9e4ed'][i%3]+'">'+['〈 / 〉','▱ ▱','≡ ✓'][i%3]+'</div><h3>'+esc(n)+'</h3><p>'+esc(d)+'</p><details><summary>模板信息 · '+rs.length+' 项参考</summary><code>'+esc(path)+'</code><p>'+rs.map(j=>esc(db.resources[j][0])).join(' · ')+'</p></details><hr style="border:0;border-top:1px solid #e1e6df">'+button('创建实例　↗','instantiate('+i+')')+'</div>').join('')+'</div>'}
const tabs=['模板','能力','知识库','资料'];
if(!workspaceStore.initialized && !localStorage.getItem('assembly-seeds-v1')){
 db.resources.push(['项目规范库','知识库','项目术语、设计约束和文档规范'],['个人经验笔记','知识库','已归档的工作方法与经验'],['课程任务说明','资料','课程范围、受众及交付要求']);
 /* 首次打开时随工作区一起保存默认资源。 */
}
let draft=JSON.parse(workspaceStore.drafts.getItem('assembly-draft')||'{"t":null,"refs":[]}'),tab=0;
function category(r){return ['Skill','MCP'].includes(r[1])?1:r[1]==='知识库'?2:3}
function choose(i,isTemplate){if(isTemplate)draft.t=draft.t===i?null:i;else draft.refs=draft.refs.includes(i)?draft.refs.filter(j=>j!==i):[...draft.refs,i];workspaceStore.drafts.setItem('assembly-draft',JSON.stringify(draft));render()}
function finish(){if(draft.t===null)return;modal('创建工作实例',input('实例名称','name')+input('工作目录（样例记录）','path')+'<p>模板：'+esc(db.templates[draft.t][0])+' · '+draft.refs.length+' 项候选参考</p>',f=>{db.instances.push({name:f.get('name'),path:f.get('path'),t:draft.t,directories:directoryPlan(draft.t),refs:[...draft.refs]});draft={t:null,refs:[]};workspaceStore.drafts.removeItem('assembly-draft');page=3;active=db.instances.length-1})}
function assetCard(i,n,d,label,selected){return '<button class="asset hue'+(i%3)+'" aria-pressed="'+selected+'" onclick="choose('+i+','+(tab===0)+')"><span class="drawing"><span class="sheet"></span><span class="glyph">'+(tab===0?['〈/〉','▥','☷'][i%3]:['','⌘','▤','≡'][tab])+'</span></span><span class="type">'+esc(label)+'</span><b>'+esc(n)+'</b><span class="desc">'+esc(d)+'</span><span class="pick">'+(selected?'✓ 已选取':'＋ 选取')+'</span></button>'}
function render(){
 if(page===0&&draft.t===null){go(1);return} const nav=document.querySelector('nav');nav.innerHTML=button('组装工作台','go(0)',page===0?'sel':'')+button('实例目录　'+db.instances.length,'go(3)',page===3?'sel':'');
 if(page===3){instancePage();return}
 crumb.textContent='实例组装';const refs=db.resources.map((r,i)=>({r,i})).filter(({r})=>category(r)===tab);
 const gallery=tab===0?db.templates.map(([n,d],i)=>assetCard(i,n,d,'HARNESS',draft.t===i)):refs.map(({r,i})=>assetCard(i,r[0],r[2],r[1],draft.refs.includes(i)));
 const group=(k,items)=>'<section class="group"><small>'+k+'</small>'+ (items.join('')||'<span class="empty">尚未选取</span>')+'</section>';
 const item=(name,i,t)=>'<div class="entry">'+esc(name)+(t?'':button('×','choose('+i+',false)','remove'))+'</div>';
 app.innerHTML='<div class="bar"><div><h1>实例组装工作台</h1><p>选定工作模板，将所需能力与资料加入本次实例。</p></div></div><div class="workspace"><div><div class="tabs">'+tabs.slice(1).map((n,i)=>button(n,'tab='+(i+1)+';render()',i+1===tab?'on':'')).join('')+'</div><div class="bar sub"><h2>'+['工作模板','Skill 与 MCP','参考知识库','工作资料'][tab]+'</h2>'+button(tab===0?'＋ 构建模板':'＋ 登记资源',tab===0?'template()':'addReference()','link')+'</div><div class="gallery">'+gallery.join('')+'</div></div><div class="tray"><div class="trayhead"><b>当前组合</b><span>组装草稿</span></div>'+group('工作模板 · 单选',draft.t===null?[]:[item(db.templates[draft.t][0],draft.t,true)])+[1,2,3].map(k=>group(tabs[k],draft.refs.filter(i=>category(db.resources[i])===k).map(i=>item(db.resources[i][0],i,false)))).join('')+'<p>候选资源可在实例创建后适配。</p><button class="primary" onclick="finish()" '+(draft.t===null?'disabled':'')+'>创建实例　→</button></div></div>'
}

const draftKey='template-builder-draft-v1';
const fresh=()=>({name:'',path:'',refs:[]});
let build=JSON.parse(workspaceStore.drafts.getItem(draftKey)||'null')||fresh();
const previousRender=render;
function persistBuild(){workspaceStore.drafts.setItem(draftKey,JSON.stringify(build))}
function pickRef(id){build.refs=build.refs.includes(id)?build.refs.filter(v=>v!==id):[...build.refs,id];persistBuild();drawBuilder();document.querySelector('[data-ref="'+id+'"]')?.focus()}
function setValue(k,value){build[k]=value;persistBuild();document.querySelector('#previewName').textContent=build.name||'未命名模板'}
function editTemplate(){
 const t=db.templates[boardId];
 build={edit:boardId,name:t[0],path:t[2],refs:defaults(boardId),outline:directoryPlan(boardId).join('\n'),rules:t[5]??profiles[t[2]]?.rules??''};
 persistBuild();go(4)
}
async function saveTemplate(){
 const f=document.querySelector('#builderForm');if(!f.reportValidity())return;
 const path=build.path.trim().replace(/\/+$/,'');
 if(!build.name.trim()||!path){alert('请填写名称和目录');return}
 if(build.edit==null && db.templates.some(t=>t[2]===path)){alert('这个目录已登记，请使用新的模板目录');return}
 const previous=db.templates[build.edit];
 const value=[build.name.trim(),previous?.[1]||'个人构建的工作模板',path,[...build.refs],parsePlan(build.outline||''),build.rules||''];
 if(build.edit!=null){db.templates[build.edit]=value}else{boardId=db.templates.push(value)-1}
 workspaceStore.drafts.setItem('current-template',boardId);
 delete choices[boardId];delete instanceTrees[boardId];persistInstance();
 await workspaceStore.save(db);build=fresh();persistBuild();go(1)
}
function refGroup(kind,title){
 const items=db.resources.flatMap(([name,type,desc],id)=>{
 if(kind==='other'?['Skill','MCP'].includes(type):type!==kind)return [];
 const picked=build.refs.includes(id);
 return '<button type="button" data-ref="'+id+'" class="refCard" aria-pressed="'+picked+'" onclick="pickRef('+id+')"><span class="symbol">'+(kind==='Skill'?'✦':kind==='MCP'?'⌘':'▤')+'</span><span><b>'+esc(name)+'</b><small>'+esc(desc)+'</small></span><em>'+ (picked?'✓':'＋')+'</em></button>'
 });
 return '<section class="block"><h2>'+title+'</h2>'+(kind==='other'?'':discoverButton(kind))+'<div class="refGrid">'+items.join('')+'</div></section>'
}
function drawBuilder(){
 app.innerHTML=button('← 模板库','go(1)','link')+'<h1>'+ (build.edit!=null?'编辑模板默认配置':'构建工作模板')+'</h1><p>定义目录，点选本模板推荐的能力与资料。</p><div class="workspace"><div><form class="block" id="builderForm" onsubmit="event.preventDefault();saveTemplate()"><h2>模板定义</h2><label>模板名称<input required placeholder="例如：专题培训备课" value="'+esc(build.name)+'" oninput="setValue(&quot;name&quot;,this.value)"></label><label>模板目录<input required placeholder="/工作目录/专题培训备课-harness" value="'+esc(build.path)+'" oninput="setValue(&quot;path&quot;,this.value)"></label><label>默认目录树<textarea rows="5" name="outline" oninput="validateOutline(this);setValue(&quot;outline&quot;,this.value)">'+esc(build.outline||'')+'</textarea></label><label>AGENTS.md 入口规则<textarea rows="6" oninput="setValue(&quot;rules&quot;,this.value)">'+esc(build.rules||'')+'</textarea></label></form>'+refGroup('Skill','Skill 能力')+refGroup('MCP','MCP 连接方案')+refGroup('other','知识库与资料')+'</div><div class="tray"><div class="trayhead"><b>模板清单</b><span>本地草稿</span></div><h3 id="previewName">'+esc(build.name||'未命名模板')+'</h3><section class="group"><small>候选参考 · '+build.refs.length+'</small>'+ (build.refs.map(id=>'<div class="entry">'+esc(db.resources[id][0])+button('×','pickRef('+id+')','remove')+'</div>').join('')||'点选左侧资源卡片')+'</section><p>创建实例后，可为具体项目调整所选资源。</p>'+button('保存模板','saveTemplate()','primary')+'</div></div>'
}
render=function(){
 if(page===4)drawBuilder();
 else if(page===1){app.innerHTML='<div class="bar"><h1>模板库</h1>'+button('＋ 构建模板','go(4)','primary')+'</div><p>选择模板，开始一次具体工作。</p>'+cards()}
 else if(page===2)drawResources();else previousRender();
 document.querySelector('nav').innerHTML=[[1,'模板库'],[2,'个人资源库'],[3,'实例目录']].map(([p,n])=>button(n,'go('+p+')',(page===p||p===1&&[0,4].includes(page))?'sel':'')).join('')
};
let boardId=Number(workspaceStore.drafts.getItem('current-template')||0);
if(!db.templates[boardId])boardId=0;
let choices=JSON.parse(workspaceStore.drafts.getItem('board-selections')||'{}');
function defaults(id){
 const t=db.templates[id],profile=profiles[t[2]],ids=[...t[3]];
 for(const path of (t.length>=6?[]:profile?.skills||[])){
 let index=db.resources.findIndex(r=>r[2]===path+' · '+t[2]);
 if(index<0)index=db.resources.push([path.split('/').pop(),'Skill',path+' · '+t[2]])-1;
 if(!ids.includes(index))ids.push(index)
 }
 workspaceStore.save(db);return ids
}
const instanceTrees=JSON.parse(workspaceStore.drafts.getItem('instance-tree-drafts')||'{}');
function persistInstance(){
 workspaceStore.drafts.setItem('instance-tree-drafts',JSON.stringify(instanceTrees));
 workspaceStore.drafts.setItem('board-selections',JSON.stringify(choices))
}
function validateOutline(el){try{parsePlan(el.value);el.setCustomValidity('')}catch(e){el.setCustomValidity(e.message)}}
function boardPick(id){boardId=id;workspaceStore.drafts.setItem('current-template',id);render()}
function toggleBoard(id){const list=choices[boardId];choices[boardId]=list.includes(id)?list.filter(i=>i!==id):[...list,id];workspaceStore.drafts.setItem('board-selections',JSON.stringify(choices));render()}
function boardFinish(){
 const t=db.templates[boardId],directories=[...(instanceTrees[boardId]??directoryPlan(boardId))],ids=[...choices[boardId]];
 modal('创建实例',input('实例名称','name',t[0])+input('目标目录（父目录须已存在，如 /Users/xiaochen/Desktop/我的实例）','path'),f=>{
 db.instances.push({name:f.get('name'),path:f.get('path'),t:boardId,refs:ids,directories,rules:t[5]??profiles[t[2]]?.rules??''});
 delete choices[boardId];delete instanceTrees[boardId];persistInstance();page=3;active=db.instances.length-1
 },'创建并编辑')
}
function resourcePane(title,filter){
 const list=choices[boardId],all=db.resources.map((r,i)=>({r,i})).filter(({r})=>filter(r[1]));
 const line=({r,i})=>'<button class="unit" aria-pressed="'+list.includes(i)+'" onclick="toggleBoard('+i+')" title="'+esc(r[2])+'"><span>'+esc(r[0])+'</span><b>'+(list.includes(i)?'✓':'＋')+'</b></button>';
 return '<section class="bin"><h3>'+title+' <small>'+all.filter(a=>list.includes(a.i)).length+'</small></h3>'+ (all.filter(a=>list.includes(a.i)).map(line).join('')||'<p>暂无已选参考</p>')+(title.startsWith('Skill')?discoverButton('Skill'):title.startsWith('MCP')?discoverButton('MCP'):'')+'<details><summary>选择更多参考</summary>'+all.filter(a=>!list.includes(a.i)).map(line).join('')+'</details></section>'
}
const summaries=[
 ['登记工程与需求范围','按任务动作加载规则，关联 IDEA、PLAN 与开发任务。','执行、测试后归档成果，保留验证边界。'],
 ['读取本次 PPT 的任务说明与当前状态','识别材料和证据，规划逐页内容并记录确认。','构建章节，完成视觉检查后交付可编辑 PPT。'],
 ['读取项目事实、共用材料与工作台账','为选定文档创建任务，确认大纲后逐章编写。','依据原始材料复核，登记成果及进度。']
];
function board(){
 const t=db.templates[boardId],p=profiles[t[2]];
 if(!choices[boardId])choices[boardId]=defaults(boardId);
 const known=[root+'编码-开发执行-harness',root+'文档-PPT-Agent',root+'验收-文档编写-harness'].indexOf(t[2]);
 app.innerHTML='<div class="bar"><div><h1>模板工作台</h1><p>选择模板，调整本次实例的目录与资源，再进入实例详情。</p></div>'+button('＋ 新建模板','build=fresh();persistBuild();go(4)')+'</div><div class="bench"><section class="rail"><h2>模板候选区</h2>'+db.templates.map((v,i)=>'<button class="tpl" aria-pressed="'+(boardId===i)+'" onclick="boardPick('+i+')"><b>'+esc(v[0])+'</b><small>'+esc(v[1])+'</small></button>').join('')+'</section><section class="blueprint"><div class="bar"><h2>'+esc(t[0])+'</h2>'+button('编辑模板','editTemplate()','link')+'</div><code>'+esc(t[2])+'</code><div class="bar"><h3>目录划分</h3>'+button('调整本次目录','editTree()','link')+'</div>'+treeView(instanceTrees[boardId]??directoryPlan(boardId))+'<h3>AGENTS.md 工作逻辑</h3>'+(t.length>=6?'':known<0?'尚未导入规则': '<ol>'+summaries[known].map(s=>'<li>'+s+'</li>').join('')+'</ol>')+((t[5]??p?.rules)?'<details><summary>查看规则原文</summary><pre>'+esc(t[5]??p?.rules)+'</pre></details>':'')+'</section><section class="resources"><div class="bar"><h2>实例参考</h2>'+button('创建实例 →','boardFinish()','primary')+'</div>'+resourcePane('Skill 能力',k=>k==='Skill')+resourcePane('资料库与规范',k=>!['Skill','MCP'].includes(k))+resourcePane('MCP 连接',k=>k==='MCP')+'</section></div>'
}
const libraryRender=render;
function instanceResourceGroup(instance, kind, title){
 const selected=new Set(instance.refs||[]);
 const items=db.resources.flatMap((resource,id)=>{
  const type=['Skill','MCP'].includes(resource[1])?resource[1]:'doc';
  if(type!==kind || (resource[3]?.missing && !selected.has(id)))return [];
  const checked=selected.has(id)?' checked':'';
  return '<label class="instance-choice"><input type="checkbox" data-resource="'+id+'"'+checked+'><span><b>'+esc(resource[0])+'</b><small>'+esc(assetPurpose(resource))+'</small></span></label>'
 });
 return '<section class="block"><h2>'+title+'</h2><label data-placement="'+kind+'">统一存放目录<select aria-label="'+title+'统一存放目录"></select></label><div class="refGrid">'+(items.join('')||'<p>资源库中暂无此类资源。</p>')+'</div></section>'
}
// 只移除工作区中的实例登记，由工作区版本校验处理跨页面写入冲突。
function confirmInstanceRemoval(index){
 const instance=db.instances[index];
 if(!instance)return;
 const box=document.createElement('dialog');
 box.setAttribute('aria-labelledby','removeInstanceTitle');
 const dirty=document.querySelector('#instanceEditor')?.dataset.dirty==='true';
 box.innerHTML=`<h2 id="removeInstanceTitle">删除实例登记？</h2>
  <p>将「${esc(instance.name)}」从实例清单移除。项目目录及其中的文件会保留。</p>
  <code>${esc(instance.path)}</code>
  ${dirty?'<p>本页尚未保存的配置修改也会丢弃。</p>':''}
  <div class="actions"><button type="button" autofocus>取消</button><button type="button" class="removeInstance">确认删除</button></div>`;
 const [cancel,confirm]=box.querySelectorAll('button');
 cancel.onclick=()=>box.close();
 box.oncancel=event=>{if(confirm.disabled)event.preventDefault()};
 box.onclose=()=>box.remove();
 confirm.onclick=async()=>{
  confirm.disabled=cancel.disabled=true;
  const position=db.instances.indexOf(instance);
  if(position<0){box.close();return}
  db.instances.splice(position,1);
  try{
   await workspaceStore.save(db);
  }catch{
   db.instances.splice(position,0,instance);
   box.close();
   return;
  }
  box.close();active=null;render();
  const message=document.createElement('p');
  message.setAttribute('role','status');
  message.textContent='已删除「'+instance.name+'」的登记。';
  app.querySelector('.instanceList').before(message);
 };
 document.body.append(box);box.showModal();
}
function instancePage(){
 const x=db.instances[active];
 if(!x){
  app.innerHTML='<div class="pageHead"><h1>实例清单</h1>'+button('从模板创建实例','go(1)','primary')+'</div><section class="panel instanceList">'+(db.instances.length?'':'<h2>还没有实例</h2><p>到模板工作台选择一个模板，即可创建第一个实例。</p>')+db.instances.map((item,i)=>'<div class="row"><div><b>'+esc(item.name)+'</b><small>'+esc(item.path)+'</small></div>'+'<div class="toolActions">'+button('配置实例 →','go(3,'+i+')')+button('删除登记','confirmInstanceRemoval('+i+')','removeInstance')+'</div></div>').join('')+'</section>';return
 }
 let directories=[...(x.directories??directoryPlan(x.t))];
 app.innerHTML=button('← 全部实例','go(3)','link')+`
  <form id="instanceEditor">
   <div class="pageHead"><h1>${esc(x.name)}</h1>
    <div class="toolActions" role="group" aria-label="实例操作">
     <button class="primary" type="submit">保存实例配置</button>
     <button type="button" data-launch>加载 Codex</button>
     <button type="button" data-launch>加载 Qoder</button>
    </div>
   </div>
   <p id="saveStatus" role="status">配置保存在本机工作区。</p>
   <div class="instanceLayout">
    <div class="directoryCard block">
     <div class="bar"><h2>目标目录</h2><button type="button" id="editTargetPath">修改路径</button></div>
     <code id="targetPath">${esc(x.path)}</code>
     <div class="bar"><h2>实例目录结构</h2><button type="button" id="editInstanceTree">编辑目录</button></div>
     <div id="instanceTree">${treeView(directories)}</div>
    </div>
    <div class="resourceConfig"><div class="bar"><h2>引入资源</h2><span id="selectionCount"></span></div>
     ${instanceResourceGroup(x,'doc','文档资源')}
     ${instanceResourceGroup(x,'Skill','Skill 能力')}
     ${instanceResourceGroup(x,'MCP','MCP 连接')}
    </div>
   </div>
   <div class="actions"><button type="button" class="removeInstance" onclick="confirmInstanceRemoval(${active})">删除实例登记</button></div>
  </form>`;
 const editor=document.querySelector('#instanceEditor');
 editor.querySelector('#editTargetPath').onclick=()=>{
  const box=document.createElement('dialog');
  box.setAttribute('aria-label','修改目标目录');
  box.innerHTML='<form><h2>修改目标目录</h2><label>实例完整路径<input name="path" required></label><p>填写个人目录中的完整路径，例如 /Users/xiaochen/Desktop/我的实例。首次加载时会新建最后一级文件夹，父目录须已存在。</p><p>修改路径只更改本实例的加载位置，原目录中的文件会保留。</p><div class="actions"><button type="button">取消</button><button class="primary">保存目录</button></div></form>';
  document.body.append(box);
  const pathForm=box.querySelector('form'),field=pathForm.elements.path;
  field.value=x.path;field.oninput=()=>field.setCustomValidity('');
  box.querySelector('[type=button]').onclick=()=>box.close();
  pathForm.onsubmit=async e=>{
   e.preventDefault();const path=field.value.trim();
   if(!path.startsWith('/')||path.split('/').filter(Boolean).length<2){
    field.setCustomValidity('请填写个人目录内的完整实例路径，例如 /Users/xiaochen/Desktop/我的实例');field.reportValidity();return
   }
   const instances=db.instances.slice();instances[active]={...instances[active],path};
   db.instances=instances;
   try{await workspaceStore.save(db)}
   catch{field.setCustomValidity('保存失败，请检查本机后台。');field.reportValidity();return}
   db.instances=instances;x.path=path;
   editor.querySelector('#targetPath').textContent=path;
   editor.querySelector('#saveStatus').textContent=editor.dataset.dirty==='true'?'目录已保存，其他配置尚未保存。':'目标目录已保存。';
   box.close()
  };
  box.onclose=()=>box.remove();box.showModal();field.focus();field.select()
 };
 const launchButtons=editor.querySelectorAll('[data-launch]');
 for(const [i,btn] of Array.from(launchButtons).entries())btn.onclick=async()=>{
  const msg=editor.querySelector('#saveStatus');
  if(editor.dataset.dirty==='true'){msg.textContent='请先保存实例配置。';return}
  const item=db.instances[active],tpl=db.templates[item.t];
  const resources=(item.refs||[]).map(id=>{
   const [name,type,source,meta]=db.resources[id],group=['Skill','MCP'].includes(type)?type:'doc';
   return {name,group,source,diskId:meta?.diskId,destination:item.groupDirectories?.[group]??item.resourceDirectories?.[id]??item.documentDirectories?.[id]}
  });
  if(resources.some(r=>!r.destination)){msg.textContent='请先选择各类资源的存放目录并保存。';return}
  item.launchId??=crypto.randomUUID();await workspaceStore.save(db);
  const config={id:item.launchId,name:item.name,path:item.path,template:tpl[2],dirs:item.directories??directoryPlan(item.t),rules:item.rules??tpl[5]??profiles[tpl[2]]?.rules??'',resources};
  launchButtons.forEach(b=>b.disabled=true);msg.textContent='正在准备实例并打开工作区…';
  try{
   const response=await requestHostTool('/api/launch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client:i?'Qoder':'Codex',config})});
   const data=await response.json();if(!response.ok)throw Error(data.error);
   msg.textContent='打开后输入「加载当前 Harness 实例」。已发送工作区打开请求：'+data.target+(data.pendingRefs?'。仅登记、待补原件：'+data.pendingRefs+' 项。':'');
  }catch(e){msg.textContent='加载未完成：'+e.message}
  finally{launchButtons.forEach(b=>b.disabled=false)}
 };

 const status=document.querySelector('#saveStatus');
 const selected=()=>Array.from(editor.querySelectorAll('[data-resource]:checked'),box=>Number(box.dataset.resource));
 function updateCount(){document.querySelector('#selectionCount').textContent='已选 '+selected().length+' 项'}
 const placements={...x.groupDirectories};
 const conflicts=new Set();
 if(!x.groupDirectories){
  const old={...x.documentDirectories,...x.resourceDirectories};
  for(const field of editor.querySelectorAll('[data-placement]')){
   const kind=field.dataset.placement;
   const checked=field.closest('section').querySelectorAll('[data-resource]:checked');
   const targets=new Set(Array.from(checked,box=>old[box.dataset.resource]).filter(Boolean));
   if(targets.size===1)placements[kind]=[...targets][0];
   if(targets.size>1)conflicts.add(kind)
  }
 }
 function refreshPlacements(){
  const stack=[],paths=['.'];
  for(const line of directories){
   stack.length=(line.length-line.trimStart().length)/2;
   stack.push(line.trim());paths.push(stack.join('/'))
  }
  for(const field of editor.querySelectorAll('[data-placement]')){
   const id=field.dataset.placement,select=field.querySelector('select');
   select.required=!!field.closest('section').querySelector('[data-resource]:checked');
   const target=placements[id]||'';
   let prompt='请选择实例目录';
   if(conflicts.has(id))prompt='原有多个目录，请选择统一目录';
   if(target&&!paths.includes(target))prompt='原目录已移除，请重新选择';
   select.replaceChildren(new Option(prompt,''),...paths.map(path=>new Option(path==='.'?'实例根目录':path+'/',path)));
   select.value=paths.includes(target)?target:'';
   select.onchange=()=>{placements[id]=select.value;conflicts.delete(id)}
  }
 }
 refreshPlacements();
 editor.querySelector('#editInstanceTree').onclick=()=>{
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-labelledby','directoryEditorTitle');
  dialog.innerHTML='<form method="dialog"><h2 id="directoryEditorTitle">编辑实例目录</h2><label>每行一个目录，每级子目录缩进两个空格。<textarea name="outline" rows="10" spellcheck="false"></textarea></label><div class="actions"><button type="button">取消</button><button class="primary">应用修改</button></div></form>';
  document.body.append(dialog);
  const form=dialog.querySelector('form'),outline=form.elements.outline;
  outline.value=directories.join('\n');
  outline.oninput=()=>validateOutline(outline);
  form.querySelector('[type=button]').onclick=()=>dialog.close();
  form.onsubmit=e=>{
   e.preventDefault();validateOutline(outline);if(!form.reportValidity())return;
   const next=parsePlan(outline.value);
   if(next.join('\n')!==directories.join('\n')){
    directories=next;refreshPlacements();editor.querySelector('#instanceTree').innerHTML=treeView(next);
    editor.dataset.dirty='true';status.textContent='有未保存的修改'
   }
   dialog.close()
  };
  dialog.onclose=()=>dialog.remove();dialog.showModal();outline.focus()
 };
 updateCount();
 editor.oninput=event=>{
  if(event.target.matches('[data-resource]'))refreshPlacements();
  editor.dataset.dirty='true';status.textContent='有未保存的修改';updateCount()
 };
 editor.onsubmit=async e=>{
  e.preventDefault();
  const groupDirectories={};
  for(const field of editor.querySelectorAll('[data-placement]')){
   const value=field.querySelector('select').value;
   if(value)groupDirectories[field.dataset.placement]=value
  }
  const updated={...db.instances[active],refs:selected(),directories,groupDirectories};
  delete updated.resourceDirectories;delete updated.documentDirectories;
  const instances=db.instances.slice();instances[active]=updated;
  db.instances=instances;
   try{await workspaceStore.save(db)}
  catch{status.textContent='保存失败，请检查本机后台后重试。';return}
  db.instances[active]=updated;editor.dataset.dirty='false';status.textContent='实例配置已保存到本机工作区。'
 };
}
render=function(){
 if(page===1)board();else if(page===3)instancePage();else if(page===2)drawResources();else libraryRender();
 document.querySelector('nav').innerHTML=[[1,'模板工作台'],[2,'个人资源库'],[3,'实例清单']].map(([p,n])=>button(n,'go('+p+')',(page===p||page===4&&p===1)?'sel':'')).join('')
};
page=1;render();workspaceStore.save(db)

function directoryPlan(id){
 const template=db.templates[id];
 return template[4]??(profiles[template[2]]?.tree||[]).map(name=>name.replace(/\/$/,''));
}
function treeView(lines){
 return '<div class="tree">'+(lines.map(line=>'<div style="white-space:pre-wrap">'+esc(line.replace(/^( *)/,(_,spaces)=>spaces+'└─ '))+'/</div>').join('')||'尚未定义目录')+'</div>'
}
function parsePlan(text){
 const result=[],parents=[],seen=new Set();
 for(const [index,line] of text.split(/\r?\n/).entries()){
  if(!line.trim())continue;
  const spaces=line.length-line.trimStart().length,depth=spaces/2,name=line.trim().replace(/\/$/,'');
  if(line.includes('\t')||!Number.isInteger(depth)||depth>parents.length)throw Error('第 '+(index+1)+' 行层级无效。每级使用两个空格，并先填写父目录。');
  if(!name||['.','..'].includes(name)||/[\\/]/.test(name))throw Error('第 '+(index+1)+' 行请填写单个目录名。');
  parents.length=depth;parents.push(name);
  const path=parents.join('/');
  if(seen.has(path))throw Error('第 '+(index+1)+' 行目录重复：'+path);
  seen.add(path);result.push(' '.repeat(spaces)+name)
 }
 return result
}
function editTree(){
 const id=boardId;
 modal('调整本次实例目录','<label>每行一个目录，两个空格表示一级子目录。调整行顺序即可排序。<textarea name="outline" rows="13" spellcheck="false" style="font:15px/1.7 monospace;white-space:pre">'+esc((instanceTrees[id]??directoryPlan(id)).join('\n'))+'</textarea></label><p>仅用于本次组装，模板默认目录保持原样。</p>',f=>{instanceTrees[id]=parsePlan(f.get('outline'));persistInstance()});
 const editor=form.elements.outline;
 const check=()=>{try{parsePlan(editor.value);editor.setCustomValidity('')}catch(e){editor.setCustomValidity(e.message)}};
 editor.oninput=check;
 editor.focus()
}
function assetPurpose(r){
 const [name,type,note,meta={}]=r;
 const known={'材料核验':'核对验收结论的材料来源与版本，整理待补证据。','文档库查询':'为检索和读取文档提供连接参考，项目授权需单独核验。','task-unit-actions':'按项目动作组织需求、方案、执行与测试记录。','code-skill-self':'为 Java、Kotlin 和 Python 开发提供个人编码规范。','create-professional-ppt':'组织资料识别、逐页规划、视觉检查和可编辑 PPT 交付。','acceptance-document-actions':'编排验收文档的大纲确认、逐章编写、复核与归档。','evidence-based-document-writing':'依据项目材料撰写文档，关联事实和证据。'};
 if(meta.purpose)return meta.purpose;
 if(meta.url)return note.replace('待验证 · ','').split(' · https://')[0];
 if(type==='Skill'&&note.includes(' · /')&&!known[name])return '用途待补充，可从来源目录查阅 Skill 定义。';
 return known[name]||note
}
function registerTyped(type){
 modal('登记'+(type==='知识库'?'知识资源':' '+type),input('名称','name')+input('具体作用','purpose')+input('来源路径、链接或说明','source'),f=>db.resources.push([f.get('name'),type,f.get('source'),{purpose:f.get('purpose')}]))
}
function viewAsset(i){
 const r=db.resources[i],m=r[3]||{},box=document.createElement('dialog');
 const src=m.url&&/^https:\/\//i.test(m.url)?'<a href="'+esc(m.url)+'" target="_blank" rel="noopener noreferrer">打开来源仓库 ↗</a>':esc(r[2]);
 const uses=db.templates.filter(t=>t[3].includes(i)||profiles[t[2]]?.skills.some(s=>r[2]===s+' · '+t[2])).map(t=>esc(t[0]));
 box.innerHTML='<span class="tag">'+esc(r[1])+'</span><h2>'+esc(r[0])+'</h2><h3>具体作用</h3><p>'+esc(assetPurpose(r))+'</p><h3>来源与登记信息</h3><p class="source">'+src+'</p>'+(m.need?'<h3>关联业务需求</h3><p>'+esc(m.need)+'</p>':'')+(m.agent?'<p>调研工具　'+esc(m.agent)+'</p>':'')+(m.license?'<p>许可证　'+esc(m.license)+'</p>':'')+'<p>模板引用　'+(uses.join('、')||'暂无')+'</p><p>验证状态　'+(m.url?'导入后待验证':'暂无独立验证记录')+'</p><button>关闭</button>';
 document.body.append(box);box.querySelector('button').onclick=()=>box.close();box.onclose=()=>box.remove();box.showModal()
}
function drawResources(){
 const groups=['知识库','Skill','MCP'];
 app.innerHTML='<div class="bar"><h1>个人资源库</h1>'+button('从旧项目提取','archiveReview()','primary')+'</div><p>将文件放入对应资源目录，刷新页面即可识别。</p>'+groups.map((g,k)=>{
 const ids=db.resources.map((r,i)=>i).filter(i=>!db.resources[i][3]?.missing&&(['Skill','MCP'].includes(db.resources[i][1])?db.resources[i][1]:'知识库')===g);
 return '<section class="catalog cat'+k+'"><div class="bar"><h2>'+g+' <small>'+ids.length+' 项</small></h2><div>'+ (k?discoverButton(g):'')+button('＋ 登记','registerTyped(&quot;'+g+'&quot;)')+'</div></div><div class="entries">'+ids.map(i=>{const r=db.resources[i];return '<button class="resourceTile" onclick="viewAsset('+i+')"><span class="tag">'+esc(r[1])+'</span><b>'+esc(r[0])+'</b><span>'+esc(assetPurpose(r))+'</span><strong>查看详情 ↗</strong></button>'}).join('')+'</div></section>'
 }).join('')
}

if(location.protocol.startsWith('http')){
 let saved='',busy=false;
 const sync=async()=>{
  const snapshot=JSON.stringify(db.resources.filter(r=>!r[3]?.diskId));
  if(busy||saved===snapshot)return;
  busy=true;
  try{
   const response=await fetch('/api/resources',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"resources":'+snapshot+'}'});
   if(!response.ok)throw Error();
   const {resources}=await response.json(),seen=new Set(db.resources.map(r=>JSON.stringify(r)));
   let added=false;
   const disk=new Map(db.resources.map((r,i)=>[r[3]?.diskId,i]));
   const live=new Set(resources.map(r=>r[3]?.diskId));
   for(const row of db.resources){if(row[3]?.diskId&&!live.has(row[3].diskId)&&!row[3].missing){row[3].missing=true;row[3].purpose='来源已移动或移除';added=true}}
   for(const row of resources){if(row[3]?.diskId&&disk.has(row[3].diskId)){const i=disk.get(row[3].diskId);if(JSON.stringify(db.resources[i])!==JSON.stringify(row)){db.resources[i]=row;added=true}continue}const token=JSON.stringify(row);if(!seen.has(token)){db.resources.push(row);seen.add(token);added=true}}
   saved=snapshot;
   document.getElementById('resourceSyncError')?.remove();
   if(added){await workspaceStore.save(db);if(!document.querySelector('dialog[open],#instanceEditor[data-dirty=true]'))render()}
  }catch{if(!document.getElementById('resourceSyncError')){const status=document.createElement('p');status.id='resourceSyncError';status.textContent='资源目录同步未完成，磁盘同步待重试。';document.body.append(status)}}
  finally{busy=false;if(saved&&saved!==JSON.stringify(db.resources.filter(r=>!r[3]?.diskId))&&saved===snapshot)queueMicrotask(sync)}
 };
 const previous=render;render=function(){previous();sync()};sync()
}

function archiveReview(){
 modal('从已完成项目提取',input('来源项目','project')+input('材料路径或来源链接','source')+
 '<label>资产类型<select name="kind"><option>知识库</option><option>Skill</option><option>MCP</option></select></label>'+
 input('候选名称','name')+'<label>可复用内容与适用条件<textarea name="purpose" required rows="3"></textarea></label>'+
 input('证据位置（章节、附件或验证记录）','evidence')+'<p>人工登记候选。材料读取和自动提炼尚未接入。</p>',f=>{
 const purpose='待复核 · '+f.get('purpose'),source=f.get('project')+' · '+f.get('source')+' · '+f.get('evidence');
 db.resources.push([f.get('name'),f.get('kind'),source,{purpose}])
 },'登记为候选')
}
