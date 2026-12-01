// 正式工作区和过程草稿从后台读取，首次打开时可接续旧浏览器数据。
const workspaceStore = (() => {
  let writing = 0;
  window.addEventListener('beforeunload', event => { if (writing) { event.preventDefault(); event.returnValue = ''; } });
  let revision, cached, pending = Promise.resolve(), failed = false;
  const legacyKey = 'harness-studio-demo-v1';

  function showError(message, snapshot) {
    failed = true;
    if (document.querySelector('#storageFailure')) return;
    const box = document.createElement('dialog');
    box.id = 'storageFailure';
    const title = document.createElement('h2');
    title.textContent = '工作区读写未完成';
    const detail = document.createElement('p');
    detail.textContent = message;
    box.append(title, detail);
    if (snapshot) {
      const link = document.createElement('a');
      link.textContent = '下载当前配置副本';
      link.href = URL.createObjectURL(new Blob([snapshot], {type:'application/json'}));
      link.download = 'harness-workspace.json';
      box.append(link);
    }
    const retry = document.createElement('button');
    retry.textContent = '重新加载工作区';
    retry.onclick = () => location.reload();
    box.append(retry);
    box.oncancel = event => event.preventDefault();
    document.body.append(box);
    box.showModal();
  }

  // 串行提交快照，失败后阻止后续旧版本写入。
  function save(state) {
    const snapshot = JSON.stringify(state);
    if (snapshot === cached) return pending;
    cached = snapshot;
    writing++;
    pending = pending.then(async () => {
      const response = await fetch('/api/workspace', {method:'POST', headers:{'Content-Type':'application/json'}, body:'{"revision":'+revision+',"state":'+snapshot+'}'});
      const result = await response.json();
      if (!response.ok) throw Error(result.error || '后台保存失败');
      revision = result.revision;
    }).finally(() => { writing--; });
    pending.catch(error => showError(error.message, cached));
    return pending;
  }

  const draftKeys = ['current-template','assembly-draft','board-selections','instance-tree-drafts','template-builder-draft-v1'];
  let client, draftRevision, values, timer;
  let draftWrites = Promise.resolve();

  async function requestDraft(action, payload) {
    const response = await fetch('/api/drafts/'+action, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client,...payload})});
    const result = await response.json();
    if (!response.ok) throw Error(result.error || '草稿读写失败');
    return result;
  }

  function flushDrafts() {
    clearTimeout(timer);
    timer = null;
    const snapshot = {...values};
    draftWrites = draftWrites.then(async () => {
      const result = await requestDraft('write',{revision:draftRevision,values:snapshot});
      draftRevision = result.revision;
    }).finally(() => { writing--; });
    draftWrites.catch(error => showError(error.message, JSON.stringify(values)));
    return draftWrites;
  }

  function scheduleDraft() {
    if (timer) clearTimeout(timer);
    else writing++;
    timer = setTimeout(flushDrafts,200);
  }
  document.addEventListener('visibilitychange', () => { if(document.hidden && timer) flushDrafts(); });

  const drafts = {
    getItem(key){return values[key] ?? null},
    setItem(key,value){value=String(value);if(values[key]!==value){values[key]=value;scheduleDraft()}},
    removeItem(key){if(key in values){delete values[key];scheduleDraft()}}
  };

  async function loadDrafts(){
    client = localStorage.getItem('studio-draft-client') || crypto.randomUUID();
    localStorage.setItem('studio-draft-client',client);
    const saved = await requestDraft('read',{});
    draftRevision = saved.revision;
    values = saved.values;
    if(!draftRevision){
      for(const key of draftKeys){const value=localStorage.getItem(key);if(value!==null)values[key]=value}
      if(Object.keys(values).length){writing++;await flushDrafts()}
    }
  }

  async function start() {
    try {
      const response = await fetch('/api/workspace', {cache:'no-store'});
      if (!response.ok) throw Error('请启动新版 Harness Studio 本机后台，再重新加载。');
      const data = await response.json();
      revision = data.revision;
      workspaceStore.hostToolsPort = data.hostToolsPort;
      cached = data.state && JSON.stringify(data.state);
      workspaceStore.initial = data.state ?? JSON.parse(localStorage.getItem(legacyKey) || 'null');
      workspaceStore.initialized = !!data.state;
      await loadDrafts();
      const script = document.createElement('script');
      script.src = 'app.js';
      document.body.append(script);
    } catch (err) { showError(err.message); }
  }
  return {start, save, drafts, get failed(){return failed}};
})();
workspaceStore.start();

// 容器工作台由浏览器交接本机桌面操作，本机版沿用同源接口。
async function requestHostTool(path, options) {
  const port = workspaceStore.hostToolsPort;
  try {
    return await fetch(port ? 'http://127.0.0.1:'+port+path : path, options);
  } catch(error) {
    if (!port || error.name === 'AbortError') throw error;
    throw Error('无法连接 Mac 客户端服务，请双击「启动容器版.command」后重试。');
  }
}
