function discoverButton(kind){
 return '<button type="button" class="link" onclick="discover(\''+kind+'\')">⌕ 按需求发现 '+kind+'</button>'
}
function discover(kind){
 const box=document.createElement('dialog');
 const inline=page===1||page===4;
 box.innerHTML='<h2>按业务需求发现 '+kind+'</h2><form><label>要完成什么工作？<textarea required rows="4" placeholder="例如：我需要从几份验收报告提取结论，保留页码引用，并标出互相矛盾的依据。"></textarea></label><label>检索工具<select><option>Qoder</option><option>Codex</option></select></label><button class="primary">开始调研</button></form><label '+(inline?'':'hidden')+'><input type="checkbox"> 同时加入当前组合</label><section aria-live="polite"></section><button type="button" class="close">关闭</button>';
 document.body.append(box);const search=box.querySelector('form'),query=search.querySelector('textarea'),out=box.querySelector('section');
 let pending;
 box.querySelector('.close').onclick=()=>box.close();
 box.onclose=()=>{pending?.abort();box.remove()};box.showModal();query.focus();
 search.onsubmit=async e=>{
 e.preventDefault();const term=query.value.trim();if(!term)return;
 pending?.abort();pending=new AbortController();const signal=pending.signal;const agent=search.querySelector('select').value;
 if(location.protocol==='file:'){out.textContent='请在 HarnessStudio 根目录执行 node 项目/server/serve.mjs，再打开 http://127.0.0.1:4271 使用本机检索工具。';return}
 out.textContent=agent+' 正在根据业务说明调研，请稍候…';
 try{
 const res=await requestHostTool('/api/discover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({agent,kind,need:term}),signal});
 const data=await res.json();if(!res.ok)throw Error(data.error||'请求失败');
 const hits=data.results;
 out.textContent=hits.length?'候选资源 · '+hits.length+' 项':'未找到可核对来源的候选。';
 for(const hit of hits){
 if(!/^https:\/\//i.test(hit.url))continue;
 const row=document.createElement('div');row.className='panel';row.innerHTML='<b>'+esc(hit.name)+'</b><p>'+esc(hit.desc)+'</p><small>'+esc(hit.license)+'</small><div class="bar"><a target="_blank" rel="noopener noreferrer" href="'+esc(hit.url)+'">查看来源 ↗</a><button type="button">导入参考</button></div>';
 const btn=row.querySelector('button');if(db.resources.some(r=>r[3]?.url===hit.url))btn.textContent='已在个人库';
 btn.onclick=async()=>{
 let id=db.resources.findIndex(r=>r[3]?.url===hit.url);
 if(id<0){id=db.resources.push([hit.name,kind,'待验证 · '+hit.desc+' · '+hit.url,{url:hit.url,license:hit.license,need:term,agent}])-1;await workspaceStore.save(db)}
 if(inline&&box.querySelector('[type=checkbox]').checked){
 if(page===4&&!build.refs.includes(id)){build.refs.push(id);persistBuild()}
 if(page===1&&!choices[boardId].includes(id)){choices[boardId].push(id);workspaceStore.drafts.setItem('board-selections',JSON.stringify(choices))}
 }
 render();btn.textContent='已保存';btn.disabled=true
 };out.append(row)
 }
 }catch(err){if(!signal.aborted)out.textContent='调研未完成。'+err.message}
 }
}
