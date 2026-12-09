import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {startTranslator} from '../src/runtime.js';
import {words} from '../src/patch.js';
const origin='https://127.0.0.1:12345';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function fixture(html) {
  const dom=new JSDOM(html,{url:origin,pretendToBeVisual:true});
  const state=startTranslator(dom.window,words,origin);
  const deadline = performance.now() + 10_000;
  let lastSlices = 0;
  do {
    await new Promise(resolve => dom.window.requestAnimationFrame(resolve));
    // Attribute writes can enqueue one last batch through MutationObserver.
    if (state.slices > 0 && state.slices === lastSlices && state.pending === 0) break;
    lastSlices = state.slices;
    if (performance.now() >= deadline) {
      dom.window.close();
      assert.fail('初次翻译扫描未在 10 秒内完成');
    }
  } while (true);
  return {dom,state,doc:dom.window.document,close:()=>dom.window.close()};
}
test('2.29 首页问候保留姓名，同名下载目录、草稿和对话不被翻译',async()=>{
  const phrase='Hi Settings, what can we get done today?';
  const f=await fixture(`<div data-testid="home-greeting"><h1>${phrase}</h1></div>
    <div class="settings-modal-container"><label>Download Location</label>
    <span data-testid="builtin-browser-download-dir-value">Settings</span>
    <div data-testid="voice-settings-mic"><span>Settings</span></div></div>
    <button data-testid="location-selector-trigger" aria-label="Where the agent runs, current: Settings"><span class="truncate">Settings</span></button>
    <div role="menu"><div data-testid="location-cloud-dev" data-env-id="dev">New Project</div>
    <div data-testid="location-local"><span class="truncate">This Computer</span></div></div>
    <textarea>${phrase}</textarea><div data-testid="planner-response-text"><h1>${phrase}</h1></div>`);
  try {
    const greeting=f.doc.querySelector('h1');
    assert.equal(greeting.textContent,'你好，Settings，今天想做点什么？');
    assert.equal(f.doc.querySelector('label').textContent,'下载位置');
    assert.equal(f.doc.querySelector('span').textContent,'Settings');
    assert.equal(f.doc.querySelector('[data-testid="voice-settings-mic"]').textContent,'Settings');
    const location = f.doc.querySelector('[data-testid="location-selector-trigger"]');
    assert.equal(location.getAttribute('aria-label'),'智能体运行位置，当前：Settings');
    assert.equal(location.textContent,'Settings');
    assert.equal(f.doc.querySelector('[data-env-id="dev"]').textContent,'New Project');
    assert.equal(f.doc.querySelector('[data-testid="location-local"]').textContent,'本机');
    assert.equal(f.doc.querySelector('textarea').value,phrase);
    assert.equal(f.doc.querySelector('[data-testid="planner-response-text"]').textContent,phrase);
    greeting.firstChild.nodeValue='What can we get done today?';
    await delay(100);
    assert.equal(greeting.textContent,'今天想做点什么？');
  }finally{f.close();}
});
test('2.28 浏览器设置标签翻译，保留选择状态、事件与同名用户内容',async()=>{
  const f=await fixture(`<div class="settings-modal-container">
    <h3>Built-in Browser</h3><p>Configure link opening and built-in browser preferences.</p>
    <label>Open Links In</label><p>Choose where links open by default when clicked.</p>
    <button role="radio" aria-checked="false" id="external">External Browser</button>
    <button role="radio" aria-checked="true" id="builtin">Built-in Browser</button>
    <h3>Browser Subagent</h3><textarea>Built-in Browser</textarea></div>
    <div data-testid="planner-response-text">Built-in Browser</div>
    <div data-project-name="Browser Subagent">Browser Subagent</div>`);
  try {
    assert.deepEqual([...f.doc.querySelectorAll('h3')].map(e=>e.textContent),['内置浏览器','浏览器子智能体']);
    assert.equal(f.doc.querySelector('label').textContent,'链接打开方式');
    assert.deepEqual([...f.doc.querySelectorAll('p')].map(e=>e.textContent),['设置链接打开方式和内置浏览器偏好。','选择点击链接时默认使用的浏览器。']);
    const external=f.doc.querySelector('#external'),builtin=f.doc.querySelector('#builtin');
    assert.equal(external.textContent,'外部浏览器');assert.equal(builtin.textContent,'内置浏览器');
    assert.equal(external.getAttribute('aria-checked'),'false');assert.equal(builtin.getAttribute('aria-checked'),'true');
    let clicked=0;external.addEventListener('click',()=>clicked++);external.click();assert.equal(clicked,1);
    assert.equal(f.doc.querySelector('textarea').value,'Built-in Browser');
    assert.equal(f.doc.querySelector('[data-testid="planner-response-text"]').textContent,'Built-in Browser');
    assert.equal(f.doc.querySelector('[data-project-name]').textContent,'Browser Subagent');
  }finally{f.close();}
});
test('2.27 设置反馈入口与配额恢复提示翻译，保留账号名、正文及动态数字',async()=>{
  const source='You have used some of your weekly limit, it will fully refresh in 3 days, 16 hours.';
  const f=await fixture(`<div class="settings-modal-container">
    <button data-testid="settings-nav-item-Give Feedback">Give Feedback</button>
    <button data-testid="settings-nav-item-Account">Give Feedback</button>
    <p id="quota">${source}</p><textarea>${source}</textarea></div>
    <div data-testid="planner-response-text">${source}</div><p id="outside">${source}</p>
    <button id="filter" aria-label="Sort and filter conversations"></button>
    <div role="menu"><span id="archived">Only Archived</span><span id="automations">Only Automations</span></div>`);
  try {
    assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-Give Feedback"]').textContent,'提供反馈');
    assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-Account"]').textContent,'Give Feedback');
    assert.equal(f.doc.querySelector('#quota').textContent,'本周配额已使用一部分，将在 3 天 16 小时后完全恢复。');
    assert.equal(f.doc.querySelector('#filter').getAttribute('aria-label'),'对话排序与筛选');
    assert.equal(f.doc.querySelector('#archived').textContent,'仅显示已归档');
    assert.equal(f.doc.querySelector('#automations').textContent,'仅显示自动化');
    for(const q of ['textarea','[data-testid="planner-response-text"]','#outside'])assert.equal(f.doc.querySelector(q).textContent,source);
    f.doc.querySelector('#quota').firstChild.nodeValue='You have used some of your weekly limit, it will fully refresh in 1 hour, 2 minutes.';
    await delay(100);
    assert.equal(f.doc.querySelector('#quota').textContent,'本周配额已使用一部分，将在 1 小时 2 分钟后完全恢复。');
    assert.equal(f.state.errors,0);
  }finally{f.close();}
});
test('真实界面标记：翻译设置和操作，保护正文、模型名、路径和用户命名',async()=>{
  const f=await fixture(`<div class="settings-modal-container">
    <h2 id="title">General</h2><button id="edit">Edit</button>
    <button data-testid="settings-nav-item-Account">Settings</button>
    <div data-project-name="Settings">Settings</div>
    <input value="Settings" placeholder="Search settings"/><textarea>New Project</textarea>
    <code>Settings</code></div>
    <div data-cascade-id="123"><button>Settings</button></div>
    <div data-testid="turn-cards-container"><h1>Settings</h1><p>New Project</p></div>
    <div data-testid="artifact-view"><h1>Settings</h1></div>
    <div data-testid="project-selector-trigger">Settings</div>
    <div data-testid="model-selector-trigger">Default</div>
    <div role="menu"><div data-model-label="Default">Default</div><div role="menuitem" id="cancel">Cancel</div></div>
    <div contenteditable="true"><button>Settings</button></div>
    <div data-testid="new-conversation-button">New Conversation</div>`);
  try {
    assert.equal(f.doc.querySelector('#title').textContent,'常规');
    assert.equal(f.doc.querySelector('#edit').textContent,'编辑');
    assert.equal(f.doc.querySelector('#cancel').textContent,'取消');
    for(const q of ['[data-testid="settings-nav-item-Account"]','[data-project-name]','[data-cascade-id]',
      '[data-testid="artifact-view"]','[data-testid="project-selector-trigger"]','[contenteditable]','code'])
      assert.equal(f.doc.querySelector(q).textContent,'Settings',q);
    assert.equal(f.doc.querySelector('input').value,'Settings');
    assert.equal(f.doc.querySelector('textarea').value,'New Project');
    assert.equal(f.doc.querySelector('[data-testid="turn-cards-container"]').textContent,'SettingsNew Project');
    assert.equal(f.doc.querySelector('[data-model-label]').textContent,'Default');
    assert.equal(f.doc.querySelector('[data-testid="model-selector-trigger"]').textContent,'Default');
  }finally{f.close();}
});
test('增量更新、属性变化、白边空格、长文不按子串翻译',async()=>{
  const f=await fixture('<div role="dialog" id="root"><span id="s">  Settings \n</span><button title="Copy" id="b">Save</button><p>My Settings file</p></div>');
  try {
    assert.equal(f.doc.querySelector('#s').textContent,'  设置 \n');
    assert.equal(f.doc.querySelector('p').textContent,'My Settings file');
    f.doc.querySelector('#b').setAttribute('title','Paste');
    f.doc.querySelector('#s').firstChild.nodeValue='Appearance';
    const node=f.doc.createElement('span');node.textContent='New Project';f.doc.querySelector('#root').append(node);
    await delay(100);
    assert.equal(node.textContent,'新建项目');assert.equal(f.doc.querySelector('#s').textContent,'外观');
    assert.equal(f.doc.querySelector('#b').getAttribute('title'),'粘贴');
    const slices=f.state.slices;await delay(100);assert.equal(f.state.slices,slices,'空闲时不得扫描');
    assert.equal(f.state.errors,0);
  }finally{f.close();}
});
test('只修改文本节点，保留事件绑定、节点身份及子元素',async()=>{
  const f=await fixture('<div role="menu"><button id="button"><span>Copy</span><svg></svg></button></div>');
  try {
    const button=f.doc.querySelector('#button'),span=button.firstChild,svg=button.lastChild;
    let clicked=0;button.addEventListener('click',()=>clicked++);button.click();
    assert.equal(clicked,1);assert.equal(button.firstChild,span);assert.equal(button.lastChild,svg);
    assert.equal(span.textContent,'复制');
  }finally{f.close();}
});
test('来源隔离、重复初始化和新窗口',async()=>{
  const dom=new JSDOM('<h1>Settings</h1>',{url:'https://example.com',pretendToBeVisual:true});
  assert.equal(startTranslator(dom.window,words,origin),null);assert.equal(dom.window.document.body.textContent,'Settings');dom.window.close();
  const a=await fixture('<h1>Settings</h1>'),b=await fixture('<h1>Settings</h1>');
  assert.equal(startTranslator(a.dom.window,words,origin),a.state);assert.equal(b.doc.querySelector('h1').textContent,'设置');a.close();b.close();
});
test('大量节点变化最终完成且不会形成观察器循环',async()=>{
  const f=await fixture('<div role="dialog" id="root"></div>');
  try {
    const fragment=f.doc.createDocumentFragment();
    for(let i=0;i<1500;i++){const e=f.doc.createElement('span');e.textContent='Settings';fragment.append(e);}
    f.doc.querySelector('#root').append(fragment);
    for(let i=0;i<500&&f.doc.querySelector('#root').textContent.includes('Settings');i++)await delay(20);
    assert.equal([...f.doc.querySelectorAll('#root > span')].filter(e=>e.textContent==='设置').length,1500);
    await delay(100);const slices=f.state.slices;await delay(100);
    assert.equal(f.state.slices,slices);assert.equal(f.state.errors,0);assert.equal(f.state.pending,0);
  }finally{f.close();}
});
test('React 拆分的固定句子按完整词条翻译，不生成“否 项目 找到”',async()=>{
 const f=await fixture('<div role="menu" id="empty"></div>');
 try {
  const e=f.doc.querySelector('#empty');const nodes=['No ','projects',' found'].map(s=>f.doc.createTextNode(s));e.append(...nodes);
  await delay(100);assert.equal(e.textContent,'未找到项目');assert.equal(e.childNodes.length,3);assert.equal(e.firstChild,nodes[0]);
 }finally{f.close();}
});
test('输入框占位提示翻译，但草稿和项目同名文本不变',async()=>{
 const f=await fixture('<div data-testid="agent-input-box"><div contenteditable="true">Settings</div><span>Ask anything, @ to mention, / for actions</span></div><button data-testid="project-selector-trigger" aria-label="Select project, current: No Project">No Project</button>');
 try {assert.equal(f.doc.querySelector('[contenteditable]').textContent,'Settings');assert.equal(f.doc.querySelector('span').textContent,'输入问题或任务，@ 引用，/ 选择操作');assert.equal(f.doc.querySelector('button').textContent,'无项目');}finally{f.close();}
});

test('遗漏控件属性可翻译，模型和项目名称只保留原样',async()=>{
 const f=await fixture(`<button data-testid="sidebar-toggle" aria-label="Toggle Sidebar"></button>
 <button aria-label="Go Back" data-tooltip-id="back"></button>
 <button aria-label="Display Options"></button>
 <button data-testid="model-selector-trigger" aria-label="Select model, current: Default"><span>Default</span></button>
 <button data-testid="project-selector-trigger" aria-label="Select project, current: Settings"><span data-project-icon></span>Settings</button>
 <button data-testid="permissions-selector-trigger" aria-label="Agent permissions preset selector, current: Default">Default</button>
 <div data-testid="turn-cards-container"><button aria-label="Go Back">Settings</button></div>`);
 try {
  const buttons=f.doc.querySelectorAll('button');assert.equal(buttons[0].getAttribute('aria-label'),'显示/隐藏侧边栏');
  assert.equal(buttons[1].getAttribute('aria-label'),'返回');assert.equal(buttons[2].getAttribute('aria-label'),'显示选项');
  assert.equal(buttons[3].getAttribute('aria-label'),'选择模型，当前：Default');assert.equal(buttons[3].textContent,'Default');
  assert.equal(buttons[4].getAttribute('aria-label'),'选择项目，当前：Settings');assert.equal(buttons[4].textContent,'Settings');
  assert.equal(buttons[5].getAttribute('aria-label'),'权限预设，当前：默认');assert.equal(buttons[6].getAttribute('aria-label'),'Go Back');
  buttons[3].setAttribute('aria-label','Select model, current: New Project');await delay(100);
  assert.equal(buttons[3].getAttribute('aria-label'),'选择模型，当前：New Project');assert.equal(buttons[3].textContent,'Default');
 }finally{f.close();}
});
test('自动化表单和搜索占位提示翻译，不改变草稿、时区或模型',async()=>{
 const f=await fixture(`<div data-testid="sidecars-view"><input placeholder="Search automations..." value="Settings"/></div>
 <div data-testid="new-sidecar-modal"><label>Name</label><input data-testid="new-sidecar-name" placeholder="Enter automation name..." value="New Project"/>
 <textarea data-testid="new-sidecar-prompt" placeholder="Enter a prompt for the agent to run...">Settings New Project</textarea>
 <input placeholder="Enter Time Zone..." value="Asia/Shanghai"/><button data-testid="new-sidecar-model">Default</button>
 <div role="option">Daily</div><button data-testid="new-sidecar-submit">Add Automation</button></div>`);
 try {
  const inputs=f.doc.querySelectorAll('input');assert.equal(inputs[0].getAttribute('placeholder'),'搜索自动化…');assert.equal(inputs[0].value,'Settings');
  assert.equal(inputs[1].getAttribute('placeholder'),'输入自动化名称…');assert.equal(inputs[1].value,'New Project');
  const prompt=f.doc.querySelector('textarea');assert.equal(prompt.value,'Settings New Project');assert.equal(prompt.getAttribute('placeholder'),'输入要让智能体执行的指令…');
  assert.equal(inputs[2].value,'Asia/Shanghai');assert.equal(f.doc.querySelector('[data-testid="new-sidecar-model"]').textContent,'Default');
  assert.equal(f.doc.querySelector('[role="option"]').textContent,'每天');assert.equal(f.doc.querySelector('[data-testid="new-sidecar-submit"]').textContent,'添加自动化');
 }finally{f.close();}
});
test('混合内容仅翻译固定标题、徽标和操作，保留技能描述及模型名',async()=>{
 const f=await fixture(`<div data-testid="project-customizations-content"><p class="text-muted-foreground">There are no customizations enabled.</p>
 <div data-testid="workspace-customizations-view"><button><h3>Skills</h3></button><span class="text-sm">Settings</span><p class="description">No custom agents yet.</p><button aria-label="Copy path"></button></div></div>
 <div data-testid="model-selector-item" data-model-label="Notice"><span>Notice</span><div class="bg-secondary rounded-full"><span>Notice</span></div></div>
 <span aria-label="Built In" class="rounded-full font-normal">Built In</span>
 <div data-ag-zh-protect><span aria-label="Built In" class="rounded-full font-normal">Built In</span></div>`);
 try {
  assert.equal(f.doc.querySelector('h3').textContent,'技能');assert.equal(f.doc.querySelector('p').textContent,'当前未启用任何自定义项。');
  assert.equal(f.doc.querySelector('.text-sm').textContent,'Settings');assert.equal(f.doc.querySelector('.description').textContent,'No custom agents yet.');
  assert.equal(f.doc.querySelector('button[aria-label]').getAttribute('aria-label'),'复制路径');
  assert.equal(f.doc.querySelector('[data-model-label] > span').textContent,'Notice');assert.equal(f.doc.querySelector('.bg-secondary span').textContent,'提示');
  assert.equal(f.doc.querySelector('span[aria-label]').textContent,'内置');assert.equal(f.doc.querySelector('[data-ag-zh-protect]').textContent,'Built In');
  const slices=f.state.slices;await delay(100);assert.equal(f.state.slices,slices);assert.equal(f.state.errors,0);
 }finally{f.close();}
});
test('套餐依据实际设置页标题判断，动态邮箱和搜索词保留原样',async()=>{
 const f=await fixture(`<div class="settings-modal-container"><h2>Models &amp; Usage</h2><h3>Plan</h3><span>Send feedback as test@example.invalid</span></div>
 <div data-testid="customizations-empty-state">No plugins found for "Settings".</div><div data-testid="turn-cards-container">Send feedback as test@example.invalid</div>`);
 try {
  assert.equal(f.doc.querySelector('h3').textContent,'套餐');assert.equal(f.doc.querySelector('span').textContent,'以 test@example.invalid 的身份发送反馈');
  assert.equal(f.doc.querySelector('[data-testid="customizations-empty-state"]').textContent,'未找到与“Settings”匹配的插件。');
  assert.equal(f.doc.querySelector('[data-testid="turn-cards-container"]').textContent,'Send feedback as test@example.invalid');
 }finally{f.close();}
});

test('搜索弹窗、MCP 输入和技能操作保留搜索词与名称',async()=>{
 const f=await fixture('');
 try {
  f.dom.window.history.replaceState({},'',origin+'/customizations/installed');
  f.doc.body.innerHTML=`<input data-testid="fastpick-input" placeholder="Search for conversations..." value="Settings"/>
   <button aria-haspopup="menu" aria-label="More actions for New Project"></button>
   <div data-testid="turn-cards-container"><button aria-label="More actions for Settings"></button></div>
   <div data-testid="add-mcp-screen"><input placeholder="Search MCP servers by name" value="New Project"/><p>No MCP servers found for "Settings"</p></div>
   <div data-testid="workspace-customizations-view"><span class="rounded shrink-0 text-blue-400">Global</span><span class="rounded shrink-0 text-green-400">Global</span></div>`;
  await delay(120);
  assert.equal(f.doc.querySelector('input').getAttribute('placeholder'),'搜索对话…');assert.equal(f.doc.querySelector('input').value,'Settings');
  assert.equal(f.doc.querySelector('button').getAttribute('aria-label'),'New Project 的更多操作');
  assert.equal(f.doc.querySelector('[data-testid="turn-cards-container"] button').getAttribute('aria-label'),'More actions for Settings');
  assert.equal(f.doc.querySelector('[data-testid="add-mcp-screen"] input').value,'New Project');
  assert.equal(f.doc.querySelector('p').textContent,'未找到与“Settings”匹配的 MCP 服务器');
  assert.equal(f.doc.querySelector('.text-blue-400').textContent,'全局');assert.equal(f.doc.querySelector('.text-green-400').textContent,'Global');
 }finally{f.close();}
});

test('2.32 轮换问候只翻译首页标题，保留姓名及对话内容', async () => {
  const f = await fixture('<div data-testid="home-greeting"><h1></h1></div><div data-testid="planner-response-text"><h1></h1></div>');
  try {
    const [home, message] = f.doc.querySelectorAll('h1');
    for (const [source, expected] of [
      ['Hey New, what should we build today?', '你好，New，今天想做点什么？'],
      ['Hey there, what should we build today?', '你好，今天想做点什么？'],
      ['Welcome back, Settings. Where should we pick up?', '欢迎回来，Settings。想从哪里继续？'],
      ['Welcome back. Where should we pick up?', '欢迎回来。想从哪里继续？'],
      ["Good to see you, 小林. What's next?", '很高兴见到你，小林。接下来想做什么？'],
      ["Good to see you. What's next?", '很高兴见到你。接下来想做什么？']
    ]) {
      home.textContent = message.textContent = source;
      await delay(60);
      assert.equal(home.textContent, expected);
      assert.equal(message.textContent, source);
    }
  } finally { f.close(); }
});

test('2.32 SSH 弹窗翻译操作，保留主机、配置路径、输入和错误详情', async () => {
  const f = await fixture(`<div data-testid="ssh-connect-dialog">
    <input data-testid="ssh-connect-host-input" value="Settings" aria-label="SSH host" placeholder="user@host:port">
    <button data-testid="ssh-connect-button">Connecting…</button><button data-testid="ssh-config-file-choose">Choose File…</button>
    <button data-testid="ssh-connect-hidden-hosts-toggle">2 hidden hosts</button>
    <div data-testid="ssh-connect-host-option">Settings</div><span data-testid="ssh-config-file-name">Interface Layout</span>
    <div data-testid="ssh-connect-error">New Project</div><p>No hosts in /example/SSH Config yet. Type one above.</p>
    </div><div role="menu"><button data-testid="ssh-host-project-item">SSH Config</button></div>`);
  try {
    const input = f.doc.querySelector('input');
    assert.equal(input.getAttribute('aria-label'), 'SSH 主机');
    assert.equal(input.placeholder, 'user@host:port');
    assert.equal(input.value, 'Settings');
    assert.deepEqual([...f.doc.querySelectorAll('button')].map(b => b.textContent),
      ['正在连接…','选择文件…','已隐藏 2 个主机','SSH Config']);
    for (const [id, expected] of [['ssh-connect-host-option','Settings'],['ssh-config-file-name','Interface Layout'],['ssh-connect-error','New Project']])
      assert.equal(f.doc.querySelector(`[data-testid="${id}"]`).textContent, expected);
    assert.equal(f.doc.querySelector('p').textContent,'/example/SSH Config 中暂无主机。可在上方输入主机地址。');
  } finally { f.close(); }
});

test('2.33 站点 Cookie 弹窗保留站点名和搜索内容，翻译操作提示', async () => {
  const f = await fixture(`<div data-testid="browser-site-data-dialog">
    <input aria-label="Search sites" placeholder="Search sites..." value="Settings">
    <ul aria-label="Sites with cookies"><li data-testid="browser-site-data-site" data-site="Settings">
    <div><span class="truncate">Settings</span><span class="text-muted-foreground">2 cookies</span></div>
    <button data-testid="browser-site-data-delete" aria-label="Delete cookies for Settings"></button>
    </li></ul><p data-testid="browser-site-data-no-match"></p></div>`);
  try {
    const doc = f.doc, input = doc.querySelector('input'), row = doc.querySelector('li');
    assert.equal(row.dataset.site, 'Settings');
    assert.equal(row.querySelector('.truncate').textContent, 'Settings');
    assert.equal(row.querySelector('.text-muted-foreground').textContent, '2 个 Cookie');
    assert.equal(row.querySelector('button').getAttribute('aria-label'), '删除 Settings 的 Cookie');
    assert.equal(doc.querySelector('ul').getAttribute('aria-label'), '存有 Cookie 的站点');
    assert.equal(input.value, 'Settings');
    assert.equal(input.placeholder, '搜索站点…');
    const empty = doc.querySelector('p');
    empty.append('No sites match “','New Project','”.');
    await delay(100);
    assert.equal(empty.textContent,'没有与“New Project”匹配的站点。');
  } finally { f.close(); }
});

test('快捷键读屏提示保留组合键，仅在快捷键行内翻译命令', async () => {
  const f = await fixture(`<div data-testid="shortcut-row-openCommandPalette">
    <button aria-label="Shortcut ⇧⌘P for Open Command Palette"></button>
    <button aria-label="Remove shortcut ⇧⌘P for Open Command Palette"></button>
    <button aria-label="Add shortcut for Example Command"></button></div>
    <div data-testid="planner-response-text"><button aria-label="Add shortcut for Example Command"></button></div>`);
  try {
    assert.deepEqual([...f.doc.querySelectorAll('button')].map(b => b.getAttribute('aria-label')),
      ['“打开命令面板”的快捷键：⇧⌘P','移除“打开命令面板”的快捷键 ⇧⌘P','为“Example Command”添加快捷键','Add shortcut for Example Command']);
  } finally { f.close(); }
});

test('2.33 设置导航与用户同名项目隔离，分支/SSH/下载/转写不误翻',async()=>{
 const f=await fixture(`<div class="settings-modal-container">
   <div><h1>Settings</h1></div>
   <div><button data-testid="settings-nav-item-Customizations"><span>Customizations</span></button>
   <button data-testid="settings-nav-item-Browser"><span>Browser</span></button>
   <button data-testid="settings-nav-item-Developer"><span>Developer</span></button>
   <button data-testid="settings-nav-item-Running"><span>Running</span></button>
   <button data-testid="settings-nav-item-Provide Feedback"><span>Give Feedback</span></button></div>
   <div><h2>Projects</h2></div>
   <div><div><button data-testid="settings-nav-item-General"><span>General</span></button></div>
   <div><button data-testid="settings-nav-item-Browser"><span>Browser</span></button></div></div>
 </div>
 <div data-testid="agent-response"><p>Settings</p></div>
 <div data-testid="user-message-content"><p>Downloads</p></div>
 <div data-testid="branch-pill-label">Settings</div>
 <div data-ssh-host="General"><span>General</span></div>
 <span data-testid="builtin-browser-download-dir-value">C:\\Users\\Downloads</span>
 <div data-testid="automation-instructions-markdown"><p>Settings</p></div>
 <div data-testid="voice-settings-mic"><span>Default</span></div>
 <div data-testid="bottom-terminal-panel-title">Terminal</div>
 <div data-testid="webview-download-drawer"><span>Downloads</span><button aria-label="Close downloads"></button><span data-testid="webview-download-filename">Settings.zip</span><div>No recent downloads</div></div>`);
 try {
  assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-Customizations"]').textContent,'自定义');
  assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-Browser"]').textContent,'浏览器');
  assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-Developer"]').textContent,'开发者');
  assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-Running"]').textContent,'正在运行');
  assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-Provide Feedback"]').textContent,'提供反馈');
  assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-General"]').textContent,'General');
  assert.equal(f.doc.querySelectorAll('[data-testid="settings-nav-item-Browser"]')[1].textContent,'Browser');
  assert.equal(f.doc.querySelector('[data-testid="agent-response"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="user-message-content"]').textContent,'Downloads');
  assert.equal(f.doc.querySelector('[data-testid="branch-pill-label"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-ssh-host]').textContent,'General');
  assert.equal(f.doc.querySelector('[data-testid="builtin-browser-download-dir-value"]').textContent,'C:\\Users\\Downloads');
  assert.equal(f.doc.querySelector('[data-testid="automation-instructions-markdown"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="voice-settings-mic"]').textContent,'Default');
  assert.equal(f.doc.querySelector('[data-testid="bottom-terminal-panel-title"]').textContent,'终端');
  assert.equal(f.doc.querySelector('[data-testid="webview-download-drawer"] > span').textContent,'下载内容');
  assert.equal(f.doc.querySelector('[data-testid="webview-download-drawer"] button').getAttribute('aria-label'),'关闭下载列表');
  assert.equal(f.doc.querySelector('[data-testid="webview-download-filename"]').textContent,'Settings.zip');
  assert.equal(f.doc.querySelector('[data-testid="webview-download-drawer"] > div').textContent,'暂无最近下载');
  const slices=f.state.slices;await delay(100);assert.equal(f.state.slices,slices);assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.33 首页轮换欢迎语与侧栏分页翻译，保留姓名和会话正文',async()=>{
 const f=await fixture(`<div data-testid="home-greeting"><h1 class="home-greeting-title">Welcome back, Settings. Where should we pick up?</h1></div>
 <div data-testid="conversation-list-sidebar"><button class="select-none text-muted-foreground" id="more">See all (8)</button><div data-sidebar-row-id="1"><a>See all (8)</a></div></div>
 <div data-testid="agent-response"><h1>Welcome back, Settings. Where should we pick up?</h1><button>See all (8)</button></div>`);
 try {
  const title=f.doc.querySelector('h1'),more=f.doc.querySelector('#more');
  assert.equal(title.textContent,'欢迎回来，Settings。想从哪里继续？');
  assert.equal(more.textContent,'查看全部（8）');
  for(const [source,translated] of [["Hey New-Project, what should we build today?",'你好，New-Project，今天想做点什么？'],["Good to see you, Memories. What's next?",'很高兴见到你，Memories。接下来想做什么？'],['Hey there, what should we build today?','你好，今天想做点什么？'],['Welcome back. Where should we pick up?','欢迎回来。想从哪里继续？'],["Good to see you. What's next?",'很高兴见到你。接下来想做什么？']]) {
   title.firstChild.nodeValue=source;await delay(60);assert.equal(title.textContent,translated);
  }
  more.firstChild.nodeValue='See less';await delay(60);assert.equal(more.textContent,'收起');
  assert.equal(f.doc.querySelector('[data-sidebar-row-id] a').textContent,'See all (8)');
  assert.equal(f.doc.querySelector('[data-testid="agent-response"] h1').textContent,'Welcome back, Settings. Where should we pick up?');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.33 语音占位及选择器翻译，真实音色和麦克风名称不变',async()=>{
 const f=await fixture(`<div class="settings-modal-container"><h2>Voice mode</h2><p>The voice used in Voice mode. Powered by Gemini Live.</p>
 <span data-testid="voice-settings-name">Not set</span><div data-testid="voice-settings-mic"><button role="combobox" aria-controls="mic-list" aria-labelledby="voice-microphone-label mic-value"><span id="mic-value">System default</span></button></div>
 <p>How loud Antigravity's voice is.</p><input type="range" aria-label="Voice volume" value="62"/></div>
 <div id="mic-list" role="listbox" data-select-popup><div role="option">System default</div><div role="option">System default (2)</div><div role="option">Settings</div><div role="option">Default</div></div>
 <div data-testid="voice-picker"><h2>Choose Antigravity's Voice</h2><span data-testid="voice-picker-name">Fola</span><div>Clear and friendly</div>
 <button data-testid="voice-picker-prev" aria-label="Previous voice"></button><button data-testid="voice-picker-next" aria-label="Next voice"></button>
 <button data-testid="voice-picker-dot-0" aria-label="Fola, voice 1 of 9"></button><button data-testid="voice-picker-use"></button></div>
 <div data-ag-zh-protect><span data-testid="voice-settings-name">Not set</span><div data-testid="voice-settings-mic">System default</div></div>`);
 try {
  assert.equal(f.doc.querySelector('h2').textContent,'语音模式');
  assert.equal(f.doc.querySelector('[data-testid="voice-settings-name"]').textContent,'未设置');
  assert.equal(f.doc.querySelector('#mic-value').textContent,'系统默认');
  assert.deepEqual([...f.doc.querySelectorAll('#mic-list [role="option"]')].map(e=>e.textContent),['系统默认','System default (2)','Settings','Default']);
  assert.equal(f.doc.querySelector('input').getAttribute('aria-label'),'语音音量');assert.equal(f.doc.querySelector('input').value,'62');
  assert.equal(f.doc.querySelector('[data-testid="voice-picker"] h2').textContent,'选择 Antigravity 的音色');
  assert.equal(f.doc.querySelector('[data-testid="voice-picker-name"]').textContent,'Fola');
  assert.equal(f.doc.querySelector('[data-testid="voice-picker"] > div').textContent,'清晰亲切');
  assert.equal(f.doc.querySelector('[data-testid="voice-picker-dot-0"]').getAttribute('aria-label'),'Fola，音色 1/9');
  const use=f.doc.querySelector('[data-testid="voice-picker-use"]');const nodes=['Use ','Fola'].map(s=>f.doc.createTextNode(s));use.append(...nodes);await delay(70);
  assert.equal(use.textContent,'使用 Fola');assert.equal(use.firstChild,nodes[0]);
  nodes[1].nodeValue='Arlo';await delay(70);assert.equal(use.textContent,'使用 Arlo');
  f.doc.querySelector('[data-testid="voice-settings-name"]').firstChild.nodeValue='Fola';f.doc.querySelector('#mic-value').firstChild.nodeValue='Settings';await delay(70);
  assert.equal(f.doc.querySelector('[data-testid="voice-settings-name"]').textContent,'Fola');assert.equal(f.doc.querySelector('#mic-value').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-ag-zh-protect]').textContent,'Not setSystem default');
  const mic=f.doc.querySelector('[data-testid="voice-settings-mic"] [role="combobox"]');
  const next=f.doc.createElement('div');next.id='mic-next';next.setAttribute('role','listbox');next.innerHTML='<div role="option" data-value="Settings">Settings</div><div role="option" data-value="System default">System default</div>';
  f.doc.body.append(next);await delay(70);mic.setAttribute('aria-controls','mic-next');await delay(70);
  assert.deepEqual([...next.children].map(e=>e.textContent),['Settings','系统默认']);assert.equal(next.firstChild.getAttribute('data-value'),'Settings');
  assert.equal(f.state.errors,0);const slices=f.state.slices;await delay(70);assert.equal(f.state.slices,slices);
 }finally{f.close();}
});

test('2.33 设置说明和音色描述完整命中，音色名硬保护与固定控件互不影响',async()=>{
 const phrases={
  'Simplified interface for research, writing, and everyday tasks.':'面向研究、写作和日常任务的简洁界面。',
  'Full interface for coding, developer tools, and managing agents.':'用于编程、使用开发者工具和管理智能体的完整界面。',
  'The voice used in Voice mode. Powered by Gemini Live.':'选择语音模式使用的声音，由 Gemini Live 提供。',
  "How loud Antigravity's voice is.":'调整 Antigravity 的语音音量。',
  'Confident and clear':'自信清晰','Warm and engaging':'温暖生动','Warm and approachable':'温暖随和',
  'Deep and velvety':'低沉柔和','Light and precise':'轻快准确',
  'Open Command Palette':'打开命令面板','Close Tab':'关闭标签页','Reopen Closed Tab':'重新打开已关闭的标签页'
 };
 const f=await fixture(`<div class="settings-modal-container">${Object.keys(phrases).map(s=>`<p>${s}</p>`).join('')}</div>
  <div data-testid="voice-picker"><span data-testid="voice-picker-name">Not set</span><button data-testid="voice-picker-use">Use Unknown</button></div>`);
 try {
  assert.deepEqual([...f.doc.querySelectorAll('p')].map(e=>e.textContent),Object.values(phrases));
  assert.equal(f.doc.querySelector('[data-testid="voice-picker-name"]').textContent,'Not set');
  assert.equal(f.doc.querySelector('[data-testid="voice-picker-use"]').textContent,'Use Unknown');
 }finally{f.close();}
});

test('2.33 固定操作属性与设置补漏，动态分支/设备/快捷键保留原值',async()=>{
 const f=await fixture(`<button aria-label="Project options"></button><a aria-label="New Conversation in Project"></a>
 <button data-testid="conversation-archive-button" aria-label="Archive conversation"></button><button data-testid="conversation-pin-button" aria-label="Pin conversation"></button>
 <button aria-label="More options"></button><button aria-label="More actions"></button><button data-testid="voice-start-button" aria-label="Start Voice mode"></button>
 <button data-testid="branch-pill-trigger" aria-label="Branch, current: Settings"><span data-testid="branch-pill-label">Settings</span></button>
 <button data-testid="location-selector-trigger" aria-label="Where the agent runs, current: New Project">New Project</button>
 <div class="settings-modal-container"><span>Knowledge Work</span><span>Software Engineering</span><span>Controls permissions for remote conversations.</span><span>Font</span><span>Google Sans</span><span>Change…</span><span>Browsing History</span>
 <input aria-label="Background color picker" value="#ffffff"/><div data-testid="shortcut-row-openConvoPicker"><button aria-label="Shortcut Ctrl+K for Open Conversation Picker"></button><button aria-label="Remove shortcut Ctrl+K for Open Conversation Picker"></button><button aria-label="Add shortcut for Open Conversation Picker"></button></div>
 <div data-testid="shortcut-row-openFileSearch"><button aria-label="Shortcut Ctrl+P for Open File Search"></button></div>
 <div data-testid="shortcut-row-openAutomations"><button aria-label="Shortcut Ctrl+U for Automations"></button></div>
 <div data-testid="shortcut-row-unknown"><button aria-label="Add shortcut for My Settings Command"></button></div></div>
 <div data-testid="agent-response"><button aria-label="Project options"></button><button data-testid="voice-start-button" aria-label="Start Voice mode"></button></div>`);
 try {
  const attr=s=>f.doc.querySelector(s).getAttribute('aria-label');
  assert.equal(attr('button'),'项目选项');assert.equal(attr('a'),'在项目中新建对话');
  assert.equal(attr('[data-testid="conversation-archive-button"]'),'归档对话');assert.equal(attr('[data-testid="conversation-pin-button"]'),'置顶对话');
  assert.equal(attr('[data-testid="voice-start-button"]'),'开始语音模式');
  assert.equal(attr('[data-testid="branch-pill-trigger"]'),'分支，当前：Settings');assert.equal(f.doc.querySelector('[data-testid="branch-pill-trigger"]').textContent,'Settings');
  assert.equal(attr('[data-testid="location-selector-trigger"]'),'智能体运行位置，当前：New Project');assert.equal(f.doc.querySelector('[data-testid="location-selector-trigger"]').textContent,'New Project');
  assert.deepEqual([...f.doc.querySelectorAll('.settings-modal-container > span')].map(e=>e.textContent),['知识工作','软件工程','设置远程对话的权限。','字体','Google Sans','更改…','浏览历史']);
  assert.equal(attr('input'),'背景颜色选择器');assert.equal(f.doc.querySelector('input').value,'#ffffff');
  assert.deepEqual([...f.doc.querySelectorAll('[data-testid="shortcut-row-openConvoPicker"] button')].map(e=>e.getAttribute('aria-label')),['“打开对话选择器”的快捷键：Ctrl+K','移除“打开对话选择器”的快捷键 Ctrl+K','为“打开对话选择器”添加快捷键']);
  assert.equal(attr('[data-testid="shortcut-row-openFileSearch"] button'),'“打开文件搜索”的快捷键：Ctrl+P');
  assert.equal(attr('[data-testid="shortcut-row-openAutomations"] button'),'“自动化”的快捷键：Ctrl+U');
  assert.equal(attr('[data-testid="shortcut-row-unknown"] button'),'为“My Settings Command”添加快捷键');
  assert.equal(attr('[data-testid="agent-response"] button'),'Project options');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.34 输入框、编排器与思考强度翻译，快捷键值和模型名称不变',async()=>{
 const description='Controls how much time and quota the model spends reasoning before responding. Higher effort improves accuracy on hard problems, at the cost of slower responses and higher quota use.';
 const f=await fixture(`<div class="settings-modal-container"><h2>Input Box</h2><p>Choose which key sends a message in the chat composer.</p><span id="queued">Queued messages</span><p id="mac-send">Press Cmd+Enter to send, Enter for a new line.</p>
 <button data-value="enter">Enter</button><button data-value="modEnter" title="Press Ctrl+Enter to send, Enter for a new line.">Ctrl+Enter</button>
 <h2>Orchestrator Settings</h2><label>Orchestrator Model</label><label>Executor Model</label>
 <span data-model-base="Settings">Settings</span><input value="Thinking effort"/></div>
 <div data-testid="model-selector-effort-header"><span>Thinking effort</span><span role="img" aria-label="${description}"></span></div>
 <div data-testid="agent-response"><h2>Input Box</h2><p>Thinking effort</p></div>`);
 try {
  assert.equal(f.doc.querySelector('h2').textContent,'输入框');
  assert.equal(f.doc.querySelector('p').textContent,'选择在输入框中发送消息的快捷键。');
  assert.equal(f.doc.querySelector('#queued').textContent,'排队消息');
  assert.equal(f.doc.querySelector('#mac-send').textContent,'按 Cmd+Enter 发送，按 Enter 换行。');
  const buttons=[...f.doc.querySelectorAll('button')];
  assert.deepEqual(buttons.map(e=>[e.textContent,e.dataset.value]),[['Enter','enter'],['Ctrl+Enter','modEnter']]);
  assert.equal(buttons[1].title,'按 Ctrl+Enter 发送，按 Enter 换行。');
  assert.deepEqual([...f.doc.querySelectorAll('label')].map(e=>e.textContent),['编排模型','执行模型']);
  assert.equal(f.doc.querySelector('[data-model-base]').textContent,'Settings');
  assert.equal(f.doc.querySelector('input').value,'Thinking effort');
  assert.equal(f.doc.querySelector('[data-testid="model-selector-effort-header"] > span').textContent,'思考强度');
  assert.equal(f.doc.querySelector('[role="img"]').getAttribute('aria-label'),words[description]);
  assert.equal(f.doc.querySelector('[data-testid="agent-response"]').textContent,'Input BoxThinking effort');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.34 侧栏定制、筛选和序号快捷键翻译，插件名称与配置值受保护',async()=>{
 const f=await fixture(`<button aria-label="Customize Sidebar"></button><button aria-label="Filter and Sort"></button><button aria-label="Plugins Options"></button>
 <div data-testid="pinned-section-header"><span>Pinned Conversations</span><button aria-label="Pinned Actions"></button></div>
 <div data-sidebar-row-id="user-pinned">Pinned Conversations</div>
 <div data-testid="customize-sidebar-modal"><span>Filters</span><span>Idle Conversations</span><span>Show Automation Conversations</span><span>Show Plugin Conversations</span>
 <button data-testid="customize-group-by" aria-label="Group By: Project" data-value="project">Project</button>
 <button data-testid="customize-idle-limit" aria-label="Idle Conversations: Show 5" data-value="5">Show 5</button></div>
 <div role="menu"><div data-testid="plugins-nav-show-item">Input Box</div><span data-testid="plugins-visibility-option">Settings</span><span>Manual Order</span></div>
 <div data-testid="plugin-sidebar-drag-overlay"><h2>Thinking effort</h2></div>
 <div class="settings-modal-container"><div data-testid="shortcut-row-sidebar.selectItem1"><span>Select Sidebar Item 1</span><button aria-label="Shortcut Ctrl+1 for Select Sidebar Item 1"></button></div></div>
 <div data-testid="agent-response"><button aria-label="Customize Sidebar"></button><span>Idle Conversations</span></div>`);
 try {
  assert.deepEqual([...f.doc.querySelectorAll('body > button')].map(e=>e.getAttribute('aria-label')),['自定义侧栏','筛选和排序','插件选项']);
  assert.equal(f.doc.querySelector('[data-testid="pinned-section-header"] span').textContent,'置顶对话');
  assert.equal(f.doc.querySelector('[data-testid="pinned-section-header"] button').getAttribute('aria-label'),'置顶操作');
  assert.equal(f.doc.querySelector('[data-sidebar-row-id="user-pinned"]').textContent,'Pinned Conversations');
  assert.deepEqual([...f.doc.querySelectorAll('[data-testid="customize-sidebar-modal"] > span')].map(e=>e.textContent),['筛选条件','空闲对话','显示自动化对话','显示插件对话']);
  const group=f.doc.querySelector('[data-testid="customize-group-by"]'),limit=f.doc.querySelector('[data-testid="customize-idle-limit"]');
  assert.equal(group.getAttribute('aria-label'),`${words['Group By']}：${words.Project}`);assert.equal(group.dataset.value,'project');
  group.setAttribute('aria-label','Group By: Settings');
  await delay(100);
  assert.equal(group.getAttribute('aria-label'),'分组方式：Settings');
  assert.equal(limit.textContent,'显示 5 条');assert.equal(limit.getAttribute('aria-label'),'空闲对话：显示 5 条');assert.equal(limit.dataset.value,'5');
  for(const [id,text] of [['plugins-nav-show-item','Input Box'],['plugins-visibility-option','Settings'],['plugin-sidebar-drag-overlay','Thinking effort']])
   assert.equal(f.doc.querySelector(`[data-testid="${id}"]`).textContent,text);
  assert.equal(f.doc.querySelector('[role="menu"] > span:last-child').textContent,'手动排序');
  assert.equal(f.doc.querySelector('[data-testid^="shortcut-row-"] > span').textContent,'选择侧栏第 1 项');
  assert.equal(f.doc.querySelector('[data-testid^="shortcut-row-"] > button').getAttribute('aria-label'),'“选择侧栏第 1 项”的快捷键：Ctrl+1');
  assert.equal(f.doc.querySelector('[data-testid="agent-response"] button').getAttribute('aria-label'),'Customize Sidebar');
  assert.equal(f.doc.querySelector('[data-testid="agent-response"] span').textContent,'Idle Conversations');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.35.2 设置句首大小写、听写语言与编排模型选择翻译，语言名与输入值受保护',async()=>{
 const f=await fixture(`<div class="settings-modal-container">
  <span id="s1">Enable sounds for agent</span><span id="s2">Custom context menus</span><span id="s3">Download location</span>
  <span id="s4">Model selection</span><span id="s5">Default (Gemini Pro)</span><span id="s6">Plugin permissions</span>
  <div data-testid="voice-settings-dictation-languages"><span>Dictation languages</span><button data-testid="dictation-languages-reset">Reset to auto</button>
   <div data-testid="dictation-languages-pills" aria-label="Selected dictation languages"><div data-testid="dictation-languages-auto-pill"><span>Auto-detect (browser defaults)</span></div></div>
   <input data-testid="dictation-languages-search-input" placeholder="Search languages to add (e.g. English, Spanish, 中文, yue)..." value="English"/>
   <button data-testid="dictation-languages-toggle" aria-label="Toggle language list"></button></div>
  <div data-testid="dictation-languages-popover" aria-label="Dictation language options">
   <div role="listbox" aria-label="Available dictation languages"><div role="option"><span>English</span><span>#1 Primary</span></div><div role="option"><span>Chinese (Mandarin)</span><span>中文</span></div></div>
   <button data-testid="dictation-languages-done">Done</button></div>
  <div data-testid="plugin-permission-revoke-all-modal"><div>All 3 will be revoked. The plugin will ask before doing this again.</div><button data-testid="confirm-revoke-all">Revoke all</button></div>
  <span data-testid="plugin-permission-name">Settings</span>
  <div data-testid="plugin-permission-default-row">Settings: Delete</div>
  <div data-testid="plugin-grant-card"><span>Settings can now edit</span></div>
 </div>`);
 try {
  assert.deepEqual(['#s1','#s2','#s3','#s4','#s5','#s6'].map(s=>f.doc.querySelector(s).textContent),
   ['启用智能体提示音','自定义右键菜单','下载位置','模型选择','默认（Gemini Pro）','插件权限']);
  assert.equal(f.doc.querySelector('[data-testid="voice-settings-dictation-languages"] > span').textContent,'听写语言');
  assert.equal(f.doc.querySelector('[data-testid="dictation-languages-reset"]').textContent,'恢复自动检测');
  assert.equal(f.doc.querySelector('[data-testid="dictation-languages-auto-pill"]').textContent,'自动检测（浏览器默认）');
  const search=f.doc.querySelector('[data-testid="dictation-languages-search-input"]');
  assert.equal(search.getAttribute('placeholder'),'搜索要添加的语言（如 English、Spanish、中文、yue）…');assert.equal(search.value,'English');
  assert.equal(f.doc.querySelector('[data-testid="dictation-languages-toggle"]').getAttribute('aria-label'),'展开或收起语言列表');
  const options=[...f.doc.querySelectorAll('[role="option"]')];
  assert.equal(options[0].textContent,'English#1 主要');assert.equal(options[1].textContent,'Chinese (Mandarin)中文');
  assert.equal(f.doc.querySelector('[data-testid="dictation-languages-done"]').textContent,'完成');
  assert.equal(f.doc.querySelector('[data-testid="plugin-permission-revoke-all-modal"] > div').textContent,'全部 3 项权限将被撤销。此后该插件再次执行相关操作前将先征求你的同意。');
  assert.equal(f.doc.querySelector('[data-testid="confirm-revoke-all"]').textContent,'全部撤销');
  assert.equal(f.doc.querySelector('[data-testid="plugin-permission-name"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="plugin-permission-default-row"]').textContent,'Settings: Delete');
  assert.equal(f.doc.querySelector('[data-testid="plugin-grant-card"]').textContent,'Settings can now edit');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.35.2 侧栏收件箱菜单、应用菜单、窗口按钮翻译，智能体/WSL/文档/命令受硬保护',async()=>{
 const f=await fixture(`<button data-testid="app-logo-menu-trigger" aria-label="Application Menu"></button>
  <div data-testid="app-logo-menu"><span>Zoom In</span><span>Version 2.35.2</span><span>Check for Updates</span></div>
  <div data-testid="custom-window-controls"><button data-testid="window-control-minimize" aria-label="Minimize" title="Minimize"></button><button data-testid="window-control-maximize" aria-label="Maximize" title="Maximize"></button><button data-testid="window-control-close" aria-label="Close" title="Close"></button></div>
  <div data-testid="customize-sidebar-menu">
   <button data-testid="customize-inbox-mode" aria-label="Inbox Mode">Inbox Mode</button>
   <button data-testid="customize-fold-working" aria-label="Working Section">Working Section</button>
   <div data-testid="customize-auto-resolve"><span>Auto-Resolve</span><span id="ar7">7 days</span><span id="ar3">3 days</span></div>
   <div data-testid="filter-last-activity"><span>Last Activity</span><span id="la7">7 days</span></div>
   <button data-testid="customize-filter-scheduled" aria-label="Show Automations">Show Automations</button>
   <button data-testid="customize-filter-plugins" aria-label="Show Plugins">Show Plugins</button>
  </div>
  <button data-testid="conversation-resolve-button" aria-label="Resolve conversation"></button>
  <span class="select-none text-muted-foreground" id="empty-inbox">All caught up</span>
  <button data-testid="load-older-messages-button"><span>No messages in last 20 steps — load older</span></button>
  <div data-testid="coordinator-hover-card"><div data-testid="coordinator-hover-card-title">Inbox Mode</div><p data-testid="coordinator-hover-card-description">Settings</p></div>
  <div data-testid="sidebar-agent-hover-card"><div data-testid="sidebar-agent-hover-card-title">Auto-Resolve</div><p data-testid="sidebar-agent-hover-card-description">Working Section</p></div>
  <div role="menu"><div data-testid="coordinators-show-item">Settings</div></div>
  <span data-testid="sidebar-wsl-label">WSL: Settings</span>
  <span data-testid="doc-row-title">Settings</span>
  <span data-testid="running-group-title">Inbox</span>
  <div data-testid="permission-title">Settings</div>
  <div data-testid="permission-trigger-command">Close</div>
  <div data-testid="agent-response"><span>Inbox Mode</span><button data-testid="app-logo-menu-trigger" aria-label="Application Menu"></button></div>`);
 try {
  assert.equal(f.doc.querySelector('[data-testid="app-logo-menu-trigger"]').getAttribute('aria-label'),'应用菜单');
  assert.deepEqual([...f.doc.querySelectorAll('[data-testid="app-logo-menu"] span')].map(e=>e.textContent),['放大','版本 2.35.2','检查更新']);
  assert.deepEqual(['minimize','maximize','close'].map(k=>f.doc.querySelector(`[data-testid="window-control-${k}"]`).getAttribute('aria-label')),['最小化','最大化','关闭']);
  assert.equal(f.doc.querySelector('[data-testid="customize-inbox-mode"]').textContent,'收件箱模式');
  assert.equal(f.doc.querySelector('[data-testid="customize-fold-working"]').textContent,'进行中分组');
  assert.equal(f.doc.querySelector('#ar7').textContent,'7 天');assert.equal(f.doc.querySelector('#ar3').textContent,'3 天');
  assert.equal(f.doc.querySelector('#la7').textContent,'7 天内');
  assert.equal(f.doc.querySelector('[data-testid="customize-filter-scheduled"]').textContent,'显示自动化');
  assert.equal(f.doc.querySelector('[data-testid="customize-filter-plugins"]').textContent,'显示插件');
  assert.equal(f.doc.querySelector('[data-testid="conversation-resolve-button"]').getAttribute('aria-label'),'将对话标为已处理');
  assert.equal(f.doc.querySelector('#empty-inbox').textContent,'全部已处理');
  assert.equal(f.doc.querySelector('[data-testid="load-older-messages-button"] span').textContent,'最近 20 步内无消息 — 加载更早消息');
  for(const [sel,expected] of [
   ['[data-testid="coordinator-hover-card-title"]','Inbox Mode'],
   ['[data-testid="coordinator-hover-card-description"]','Settings'],
   ['[data-testid="sidebar-agent-hover-card-title"]','Auto-Resolve'],
   ['[data-testid="sidebar-agent-hover-card-description"]','Working Section'],
   ['[data-testid="coordinators-show-item"]','Settings'],
   ['[data-testid="sidebar-wsl-label"]','WSL: Settings'],
   ['[data-testid="doc-row-title"]','Settings'],
   ['[data-testid="running-group-title"]','Inbox'],
   ['[data-testid="permission-title"]','Settings'],
   ['[data-testid="permission-trigger-command"]','Close'],
   ['[data-testid="agent-response"] span','Inbox Mode']
  ]) assert.equal(f.doc.querySelector(sel).textContent,expected,sel);
  assert.equal(f.doc.querySelector('[data-testid="agent-response"] button').getAttribute('aria-label'),'Application Menu');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.37.0 设置搜索与环境凭据翻译，密钥名、主机与项目名受保护',async()=>{
 const f=await fixture(`<div class="settings-modal-container">
  <button data-testid="settings-nav-item-Credentials"><span>Environment</span></button>
  <input data-testid="settings-search-input" aria-label="Search settings" placeholder="Search settings" value="Voice"/>
  <p data-testid="settings-search-empty">No settings match “voice-xyz”</p>
  <ul role="listbox" data-testid="settings-search-results" aria-label="Settings search results">
   <li role="option"><span>Network secrets</span><span>Environment › Network secrets</span></li>
   <li role="option"><span>Voice</span><span>General › Voice</span></li>
  </ul>
  <div data-testid="credential-row-cred1">
   <div><span id="cred-name">Settings</span><span data-testid="credential-auth-pill">Custom Header</span><span data-testid="credential-plugin-pill">Plugin: Settings</span><span data-testid="settings-row-badge">Global</span><span id="cred-desc">•••••••• · api.example.com · $Settings</span></div>
   <div><button data-testid="credential-rotate-cred1" aria-label="Replace Settings">Replace</button><button data-testid="credential-delete-cred1" aria-label="Delete Settings">Delete</button></div>
  </div>
  <div data-testid="credential-modal">
   <span id="cred-type">Type</span>
   <button data-testid="credential-kind-select"><span>Network Secret</span></button>
   <button data-testid="credential-scope-select"><span id="scope-global">Global (all projects)</span></button>
   <button data-testid="credential-scope-select"><span id="scope-proj">Settings</span></button>
   <div role="option" data-testid="credential-scope-option-__global__">Global (all projects)</div>
   <div role="option" data-testid="credential-scope-option-proj1">Settings</div>
   <div data-testid="credential-host-chips"><span>Settings</span></div>
   <textarea data-testid="credential-secret-input" placeholder="Enter value (hidden after saving; multiline supported)">secret-val</textarea>
   <button data-testid="credential-modal-save">Save Secret</button>
  </div>
  <div data-testid="delete-credential-modal"><div id="del-msg">Are you sure you want to delete <strong>Settings</strong>? Deleted secrets cannot be recovered.</div><button data-testid="credential-delete-confirm">Delete</button></div>
 </div>`);
 try {
  assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-Credentials"]').textContent,'环境');
  const search=f.doc.querySelector('[data-testid="settings-search-input"]');
  assert.equal(search.getAttribute('placeholder'),'搜索设置');assert.equal(search.value,'Voice');
  assert.equal(f.doc.querySelector('[data-testid="settings-search-empty"]').textContent,'没有匹配“voice-xyz”的设置');
  assert.deepEqual([...f.doc.querySelectorAll('[data-testid="settings-search-results"] li')].map(e=>e.textContent),['网络密钥环境 › 网络密钥','语音常规 › 语音']);
  assert.equal(f.doc.querySelector('#cred-name').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="credential-auth-pill"]').textContent,'自定义请求头');
  assert.equal(f.doc.querySelector('[data-testid="credential-plugin-pill"]').textContent,'Plugin: Settings');
  assert.equal(f.doc.querySelector('[data-testid="settings-row-badge"]').textContent,'全局');
  assert.equal(f.doc.querySelector('#cred-desc').textContent,'•••••••• · api.example.com · $Settings');
  assert.equal(f.doc.querySelector('[data-testid="credential-rotate-cred1"]').textContent,'替换');
  assert.equal(f.doc.querySelector('[data-testid="credential-rotate-cred1"]').getAttribute('aria-label'),'Replace Settings');
  assert.equal(f.doc.querySelector('[data-testid="credential-delete-cred1"]').textContent,'删除');
  assert.equal(f.doc.querySelector('#cred-type').textContent,'类型');
  assert.equal(f.doc.querySelector('#scope-global').textContent,'全局（所有项目）');
  assert.equal(f.doc.querySelector('#scope-proj').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="credential-scope-option-__global__"]').textContent,'全局（所有项目）');
  assert.equal(f.doc.querySelector('[data-testid="credential-scope-option-proj1"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="credential-host-chips"]').textContent,'Settings');
  const secretInput=f.doc.querySelector('[data-testid="credential-secret-input"]');
  assert.equal(secretInput.getAttribute('placeholder'),'输入值（保存后隐藏，支持多行）');assert.equal(secretInput.value,'secret-val');
  assert.equal(f.doc.querySelector('[data-testid="credential-modal-save"]').textContent,'保存密钥');
  assert.equal(f.doc.querySelector('[data-testid="delete-credential-modal"] strong').textContent,'Settings');
  assert.ok(f.doc.querySelector('#del-msg').textContent.includes('确定要删除'));
  assert.ok(f.doc.querySelector('#del-msg').textContent.includes('已删除的密钥无法恢复。'));
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.37.0 模型配额面板、套餐锁定提示与应用子菜单翻译，模型名称受保护',async()=>{
 const f=await fixture(`<div data-testid="model-selector-panel">
  <div data-testid="model-selector-plan-locked-group">
   <div data-testid="model-selector-plan-locked-header">Not available on your plan</div>
   <div data-testid="model-selector-plan-locked-item" data-model-label="Gemini 4 Neon"><span>Gemini 4 Neon</span><span>AI Pro</span></div>
   <div data-testid="model-selector-upgrade-for-access"><span>Upgrade for access</span></div>
  </div>
  <div data-testid="model-selector-view-usage"><span>View Usage</span></div>
 </div>
 <div data-testid="model-quota-panel">
  <span id="q-title">Usage</span>
  <span id="q-model">Gemini 4 Neon</span>
  <span id="q-pct">80% left</span>
  <span id="q-lim">5h limit</span>
  <span id="q-rst">Daily limit, resets in 3h 20m</span>
  <span id="q-soon">Resets in &lt;1m</span>
 </div>
 <div data-testid="app-logo-menu-file-submenu"><span>New Conversation</span><span>Create Project</span></div>
 <div data-testid="app-logo-menu-zoom-submenu"><span>Zoom In</span><span>Reset Zoom</span></div>`);
 try {
  assert.equal(f.doc.querySelector('[data-testid="model-selector-plan-locked-header"]').textContent,'当前套餐不可用');
  assert.equal(f.doc.querySelector('[data-testid="model-selector-plan-locked-item"] span').textContent,'Gemini 4 Neon');
  assert.equal(f.doc.querySelector('[data-testid="model-selector-upgrade-for-access"]').textContent,'升级以获取访问权限');
  assert.equal(f.doc.querySelector('[data-testid="model-selector-view-usage"]').textContent,'查看用量');
  assert.equal(f.doc.querySelector('#q-title').textContent,'用量');
  assert.equal(f.doc.querySelector('#q-model').textContent,'Gemini 4 Neon');
  assert.equal(f.doc.querySelector('#q-pct').textContent,'剩余 80%');
  assert.equal(f.doc.querySelector('#q-lim').textContent,'5 小时限额');
  assert.equal(f.doc.querySelector('#q-rst').textContent,'每日限额，将在 3 小时 20 分钟 后重置');
  assert.equal(f.doc.querySelector('#q-soon').textContent,'将在 1 分钟内重置');
  assert.deepEqual([...f.doc.querySelectorAll('[data-testid="app-logo-menu-file-submenu"] span')].map(e=>e.textContent),['新建对话','新建项目']);
  assert.deepEqual([...f.doc.querySelectorAll('[data-testid="app-logo-menu-zoom-submenu"] span')].map(e=>e.textContent),['放大','重置缩放']);
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.37.0 动态流与悬浮输入框翻译，草稿、卡片正文与详情标题受硬保护',async()=>{
 const f=await fixture(`<button data-testid="feeds-button">Feeds</button>
 <div data-testid="feeds-view">
  <header><h1>Feeds</h1><button id="feed-reset">Reset (2 cleared)</button></header>
  <div data-testid="feed">
   <div role="group" aria-label="Filter feed"><button><span>All</span><span>5</span></button><button><span>Needs you</span><span>2</span></button><button><span>Done</span><span>1</span></button></div>
   <div data-testid="feed-caught-up"><p>You're all caught up</p><p>2 agents are working quietly in the background. Anything that needs your input will show up here.</p><button id="feed-show-all">Show all (3)</button><button id="feed-restore">Restore 2 cleared</button></div>
   <div data-testid="feed-card-body"><h3>Settings</h3><p data-testid="feed-card-latest-reply">Feeds</p></div>
   <div data-testid="feed-reply"><textarea placeholder="Reply, or approve with changes…" aria-label="Reply, or approve with changes…">Settings draft</textarea><button data-testid="feed-reply-send" aria-label="Send reply"></button></div>
  </div>
  <aside data-testid="feed-details"><header><div><span>Settings</span><button id="fd-open">Open conversation</button></div><h2>Settings</h2></header><section data-testid="feed-details-plan-content"><h3>Overview</h3></section></aside>
 </div>
 <button data-testid="aux-pane-floating-composer-trigger"><span class="opacity-60" id="fc-empty">Ask anything</span></button>
 <button data-testid="aux-pane-floating-composer-trigger"><span class="opacity-90" id="fc-draft">Ask anything</span></button>
 <span data-testid="aux-pane-floating-composer-comment-badge"><span>2 Comments</span></span>
 <span data-testid="aux-pane-floating-composer-attachment-badge"><span>3 Attached</span></span>
 <button data-testid="aux-pane-floating-composer-status" aria-label="Working — restore split view" title="Working"><span>Working</span></button>`);
 try {
  assert.equal(f.doc.querySelector('[data-testid="feeds-button"]').textContent,'动态');
  assert.equal(f.doc.querySelector('[data-testid="feeds-view"] h1').textContent,'动态');
  assert.equal(f.doc.querySelector('#feed-reset').textContent,'重置（已清除 2 项）');
  assert.deepEqual([...f.doc.querySelectorAll('[data-testid="feed"] [role="group"] button span:first-child')].map(e=>e.textContent),['全部','需要你处理','已完成']);
  assert.equal(f.doc.querySelector('[data-testid="feed-caught-up"] p:first-child').textContent,'全部都处理完了');
  assert.equal(f.doc.querySelector('[data-testid="feed-caught-up"] p:nth-child(2)').textContent,'2 个智能体正在后台静默运行。需要你处理的内容会显示在这里。');
  assert.equal(f.doc.querySelector('#feed-show-all').textContent,'显示全部（3）');
  assert.equal(f.doc.querySelector('#feed-restore').textContent,'恢复已清除的 2 项');
  const feedTextarea=f.doc.querySelector('[data-testid="feed-reply"] textarea');
  assert.equal(feedTextarea.getAttribute('placeholder'),'回复，或附修改意见批准…');assert.equal(feedTextarea.value,'Settings draft');
  assert.equal(f.doc.querySelector('#fd-open').textContent,'打开对话');
  assert.equal(f.doc.querySelector('#fc-empty').textContent,'随便问点什么');
  assert.equal(f.doc.querySelector('#fc-draft').textContent,'Ask anything');
  assert.equal(f.doc.querySelector('[data-testid="aux-pane-floating-composer-comment-badge"]').textContent,'2 条批注');
  assert.equal(f.doc.querySelector('[data-testid="aux-pane-floating-composer-attachment-badge"]').textContent,'3 个附件');
  const fcStatus=f.doc.querySelector('[data-testid="aux-pane-floating-composer-status"]');
  assert.equal(fcStatus.textContent,'进行中');assert.equal(fcStatus.getAttribute('aria-label'),'进行中 — 恢复分栏视图');
  for(const [sel,expected] of [
   ['[data-testid="feed-card-body"] h3','Settings'],
   ['[data-testid="feed-card-latest-reply"]','Feeds'],
   ['[data-testid="feed-details"] h2','Settings'],
   ['[data-testid="feed-details-plan-content"] h3','Overview']
  ]) assert.equal(f.doc.querySelector(sel).textContent,expected,sel);
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.37.0 远程团队会话搜索与智能体菜单翻译，消息气泡、智能体名与提及项受硬保护',async()=>{
 const f=await fixture(`<div data-testid="agent-remote-session-search">
  <input data-testid="agent-remote-session-search-input" placeholder="Search messages…" aria-label="Search messages in this chat" value="Settings"/>
  <button data-testid="agent-remote-session-search-count">12+ matches</button>
  <div data-testid="agent-remote-session-search-older-banner"><span>Searching 50 loaded messages — older history available</span><button data-testid="agent-remote-session-search-load-older">Load older</button></div>
  <div data-testid="agent-remote-session-search-empty">No messages matching “Settings” in loaded messages.</div>
  <button data-testid="agent-remote-session-search-result"><span>Settings</span><span>Feeds</span></button>
 </div>
 <div role="menu">
  <div>Show in Sidebar (2/4)</div>
  <div data-testid="sidebar-agents-show-item"><span>Settings</span></div>
  <button data-testid="agents-hide-non-admin-btn">Hide non-admin (2)</button>
  <button data-testid="agents-show-all-btn">Show all (1 hidden)</button>
 </div>
 <div role="listbox" data-testid="chat-mention-menu" aria-label="Mention suggestions"><div data-testid="chat-mention-section-header">People</div><div role="option" data-testid="chat-mention-option-alice">Settings</div></div>
 <div data-testid="agent-message-bubble"><h2>Settings</h2><div data-testid="chat-credential-card"><span>Network Secret</span></div></div>
 <div data-testid="teammate-message-bubble"><span data-testid="session-speaker-label">Settings</span><span data-testid="session-ref-title">Feeds</span></div>`);
 try {
  const sessInput=f.doc.querySelector('[data-testid="agent-remote-session-search-input"]');
  assert.equal(sessInput.getAttribute('placeholder'),'搜索消息…');assert.equal(sessInput.value,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="agent-remote-session-search-count"]').textContent,'12+ 条匹配');
  assert.equal(f.doc.querySelector('[data-testid="agent-remote-session-search-older-banner"] span').textContent,'正在搜索已加载的 50 条消息 — 可加载更早历史');
  assert.equal(f.doc.querySelector('[data-testid="agent-remote-session-search-empty"]').textContent,'已加载消息中未找到匹配“Settings”的内容。');
  assert.equal(f.doc.querySelector('[role="menu"] > div:first-child').textContent,'在侧栏中显示（2/4）');
  assert.equal(f.doc.querySelector('[data-testid="agents-hide-non-admin-btn"]').textContent,'隐藏非管理员（2）');
  assert.equal(f.doc.querySelector('[data-testid="agents-show-all-btn"]').textContent,'显示全部（已隐藏 1 项）');
  assert.equal(f.doc.querySelector('[data-testid="chat-mention-section-header"]').textContent,'成员');
  for(const [sel,expected] of [
   ['[data-testid="agent-remote-session-search-result"]','SettingsFeeds'],
   ['[data-testid="sidebar-agents-show-item"]','Settings'],
   ['[data-testid="chat-mention-option-alice"]','Settings'],
   ['[data-testid="agent-message-bubble"] h2','Settings'],
   ['[data-testid="chat-credential-card"]','Network Secret'],
   ['[data-testid="session-speaker-label"]','Settings'],
   ['[data-testid="session-ref-title"]','Feeds']
  ]) assert.equal(f.doc.querySelector(sel).textContent,expected,sel);
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.38.0 Gemini API 密钥、可用重置次数、上下文用量与模型组徽标翻译，密钥与模型名受保护',async()=>{
 const f=await fixture(`<div class="settings-modal-container">
  <div data-testid="api-keys-section">
   <span>Gemini API Key</span>
   <span data-testid="api-keys-status-badge">Active</span>
   <form data-testid="api-keys-form">
    <span id="sr-key">Saved Gemini API key ending in 9f3a</span>
    <input data-testid="gemini-api-key-input" aria-label="Gemini API key" placeholder="Enter API key" value="AIza-secret"/>
    <button data-testid="gemini-api-key-visibility-toggle" aria-label="Show API key"></button>
    <button data-testid="gemini-api-key-clear-button" aria-label="Delete key" title="Delete key"></button>
   </form>
  </div>
  <div data-testid="models-quota-section">
   <span data-testid="banked-resets-covered-badge">Covered by Banked Resets</span>
   <span data-testid="banked-resets-count">2 available</span>
   <div data-testid="banked-resets-section">
    <div data-testid="banked-reset-row-r1">
     <span id="br-name">Gemini quota reset</span>
     <span id="br-left">2 left</span>
     <span id="br-exp">Gemini 5h + 7d · Expires Dec 31 (5d left)</span>
     <button data-testid="banked-reset-claim-button-r1">Use reset</button>
    </div>
   </div>
   <div data-testid="banked-reset-confirm-modal">
    <p data-testid="banked-reset-confirm-description"><span>1 banked reset</span><span id="br-mexp">, expires Dec 31</span></p>
    <p data-testid="banked-reset-quota-to-spare-warning">You still have at least 20% quota remaining. Unused quota won't carry over.</p>
    <button data-testid="banked-reset-confirm-button">Reset Gemini usage</button>
   </div>
  </div>
 </div>
 <span data-testid="input-box-notification-card-badge">2 banked resets available</span>
 <button data-testid="context-usage-indicator" aria-label="Context window 42% full"></button>
 <div data-testid="context-usage-panel">
  <div id="cu-title">Context Window</div>
  <span id="cu-pct">42% used</span>
  <span id="cu-tok"></span>
  <div role="img" id="cu-bar" aria-label="42% of the context window used"></div>
  <dl><dt id="cu-inst">Instructions and tools</dt><dt id="cu-conv">Conversation</dt><dt id="cu-free">Free</dt></dl>
  <p id="cu-comp">Compacted since the last response; counts update after the next one.</p>
 </div>
 <div data-testid="model-selector-panel">
  <div data-testid="model-selector-effort-group-row" data-model-base="Gemini 4 Neon">
   <span data-testid="model-selector-effort-group" data-model-base="Gemini 4 Neon">Gemini 4 Neon</span>
   <div class="bg-secondary rounded-full"><span id="eg-badge">New</span></div>
  </div>
  <div data-testid="model-selector-api-key-note">Using your Gemini API key</div>
  <button data-testid="model-selector-manage-api-key"><span>Manage API Key</span></button>
 </div>`);
 try {
  // Simulate React split sibling text nodes for token counts
  const cuTok=f.doc.querySelector('#cu-tok');
  cuTok.append(f.doc.createTextNode('12.3K'),f.doc.createTextNode(' of'),f.doc.createTextNode(' '),f.doc.createTextNode('1M'),f.doc.createTextNode(' tokens'));
  await new Promise(r=>setTimeout(r,20));
  const keyInput=f.doc.querySelector('[data-testid="gemini-api-key-input"]');
  assert.equal(keyInput.getAttribute('placeholder'),'输入 API 密钥');assert.equal(keyInput.value,'AIza-secret');
  assert.equal(f.doc.querySelector('#sr-key').textContent,'已保存的 Gemini API 密钥（尾号 9f3a）');
  assert.equal(f.doc.querySelector('[data-testid="api-keys-status-badge"]').textContent,'活跃');
  assert.equal(f.doc.querySelector('[data-testid="gemini-api-key-visibility-toggle"]').getAttribute('aria-label'),'显示 API 密钥');
  assert.equal(f.doc.querySelector('[data-testid="gemini-api-key-clear-button"]').getAttribute('title'),'删除密钥');
  assert.equal(f.doc.querySelector('[data-testid="banked-resets-covered-badge"]').textContent,'支持配额重置');
  assert.equal(f.doc.querySelector('[data-testid="banked-resets-count"]').textContent,'可用 2 次');
  assert.equal(f.doc.querySelector('#br-name').textContent,'Gemini 配额重置');
  assert.equal(f.doc.querySelector('#br-left').textContent,'剩余 2 次');
  assert.equal(f.doc.querySelector('#br-exp').textContent,'Gemini 5h + 7d · 有效期至 Dec 31（剩余 5 天）');
  assert.equal(f.doc.querySelector('[data-testid="banked-reset-claim-button-r1"]').textContent,'使用重置');
  assert.equal(f.doc.querySelector('[data-testid="banked-reset-confirm-description"] span').textContent,'1 次可用重置');
  assert.equal(f.doc.querySelector('#br-mexp').textContent,'，有效期至 Dec 31');
  assert.equal(f.doc.querySelector('[data-testid="banked-reset-confirm-button"]').textContent,'重置 Gemini 用量');
  assert.equal(f.doc.querySelector('[data-testid="input-box-notification-card-badge"]').textContent,'可用 2 次重置');
  assert.equal(f.doc.querySelector('[data-testid="context-usage-indicator"]').getAttribute('aria-label'),'上下文窗口已使用 42%');
  assert.equal(f.doc.querySelector('#cu-title').textContent,'上下文窗口');
  assert.equal(f.doc.querySelector('#cu-pct').textContent,'已使用 42%');
  assert.equal(cuTok.textContent,'12.3K / 1M tokens');
  assert.equal(f.doc.querySelector('#cu-bar').getAttribute('aria-label'),'已使用 42% 的上下文窗口');
  assert.equal(f.doc.querySelector('#cu-inst').textContent,'指令与工具');
  assert.equal(f.doc.querySelector('#cu-free').textContent,'剩余可用');
  assert.equal(f.doc.querySelector('[data-testid="model-selector-effort-group"]').textContent,'Gemini 4 Neon');
  assert.equal(f.doc.querySelector('#eg-badge').textContent,'新');
  assert.equal(f.doc.querySelector('[data-testid="model-selector-api-key-note"]').textContent,'正在使用你的 Gemini API 密钥');
  assert.equal(f.doc.querySelector('[data-testid="model-selector-manage-api-key"] span').textContent,'管理 API 密钥');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.38.0 工作区信任与 Chrome Cookie 导入翻译，路径、站点域名与配置文件名受硬保护',async()=>{
 const f=await fixture(`<div role="dialog">
  <h2>Trust folders in Settings?</h2>
  <div data-testid="workspace-trust-modal">
   <ul data-testid="workspace-trust-folder-list" aria-label="Untrusted folders">
    <li data-testid="workspace-trust-folder">C:\\Users\\Dev\\Settings</li>
   </ul>
   <button data-testid="workspace-trust-stay-restricted-btn">Stay restricted</button>
   <button data-testid="workspace-trust-confirm-btn">Trust</button>
  </div>
 </div>
 <div data-testid="workspace-trust-restricted-banner">
  <span data-testid="workspace-trust-banner-text">This project is in Restricted Mode</span>
  <button data-testid="workspace-trust-banner-trust-btn">Trust</button>
 </div>
 <div data-testid="folder-trust-control">
  <span data-testid="folder-trust-badge">Not trusted</span>
  <button data-testid="folder-trust-btn" aria-label="Trust C:\\Settings">Trust</button>
 </div>
 <div role="dialog" data-testid="browser-site-data-dialog">
  <button data-testid="browser-site-data-chrome-profile-trigger"><span id="cp-ph">Select Chrome profile</span><span id="cp-name">Settings</span></button>
  <button data-testid="browser-site-data-open-chrome-import">Import from Chrome</button>
  <p data-testid="browser-site-data-chrome-no-match">No sites match “github”.</p>
  <ul aria-label="Sites in Chrome">
   <li data-testid="browser-site-data-chrome-site">
    <span class="truncate" id="cs-host">Settings</span>
    <span id="cs-status">Signed in in Chrome</span>
    <button id="cs-btn">Import</button>
   </li>
  </ul>
 </div>
 <div data-testid="url-security-chrome-import">
  <button data-testid="url-security-chrome-profile-select"><span id="up-name">Default</span></button>
  <button data-testid="url-security-chrome-import-button"><span id="uci-btn">Import cookies from Chrome (example.com)</span></button>
  <span data-testid="url-security-chrome-import-success">Imported 3 cookies from Chrome Work and reloaded example.com.</span>
  <span data-testid="url-security-chrome-import-empty">No cookies found for example.com in Chrome.</span>
 </div>`);
 try {
  assert.equal(f.doc.querySelector('[role="dialog"] h2').textContent,'信任 Settings 中的文件夹？');
  assert.equal(f.doc.querySelector('[data-testid="workspace-trust-folder"]').textContent,'C:\\Users\\Dev\\Settings');
  assert.equal(f.doc.querySelector('[data-testid="workspace-trust-stay-restricted-btn"]').textContent,'保持受限');
  assert.equal(f.doc.querySelector('[data-testid="workspace-trust-confirm-btn"]').textContent,'信任');
  assert.equal(f.doc.querySelector('[data-testid="workspace-trust-banner-text"]').textContent,'此项目正处于受限模式');
  assert.equal(f.doc.querySelector('[data-testid="folder-trust-badge"]').textContent,'未信任');
  assert.equal(f.doc.querySelector('[data-testid="folder-trust-btn"]').getAttribute('aria-label'),'信任 C:\\Settings');
  assert.equal(f.doc.querySelector('#cp-ph').textContent,'选择 Chrome 配置文件');
  assert.equal(f.doc.querySelector('#cp-name').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="browser-site-data-open-chrome-import"]').textContent,'从 Chrome 导入');
  assert.equal(f.doc.querySelector('[data-testid="browser-site-data-chrome-no-match"]').textContent,'没有匹配“github”的站点。');
  assert.equal(f.doc.querySelector('#cs-host').textContent,'Settings');
  assert.equal(f.doc.querySelector('#cs-status').textContent,'已在 Chrome 中登录');
  assert.equal(f.doc.querySelector('#cs-btn').textContent,'导入');
  assert.equal(f.doc.querySelector('#up-name').textContent,'Default');
  assert.equal(f.doc.querySelector('#uci-btn').textContent,'从 Chrome 导入 Cookie（example.com）');
  assert.equal(f.doc.querySelector('[data-testid="url-security-chrome-import-success"]').textContent,'已从 Chrome Work 导入 3 个 Cookie 并重新加载 example.com。');
  assert.equal(f.doc.querySelector('[data-testid="url-security-chrome-import-empty"]').textContent,'在 Chrome 中未找到 example.com 的 Cookie。');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.38.0 计算机应用权限、敏感确认卡片与实时浏览器翻译，应用名/目标文本/标签页受硬保护',async()=>{
 const f=await fixture(`<div class="settings-modal-container">
  <div data-testid="computer-app-policies">
   <h3>Computer use: app permissions</h3>
   <button data-testid="computer-app-policies-revoke-all">Revoke all Always</button>
   <div data-testid="computer-app-policies-status">App permissions were reset: every app asks again.</div>
   <div><span class="truncate" id="cap-name">Settings</span><span class="block truncate" id="cap-bundle">com.apple.Settings · Never used</span>
    <div data-testid="computer-app-policy-select-com.apple.Settings"><button>Ask</button><button>Always</button><button>Never</button></div>
   </div>
  </div>
 </div>
 <div data-testid="computer-confirmation-card">
  <div class="font-medium" id="cc-head">Confirm before the agent continues</div>
  <div data-testid="computer-confirmation-agent">
   <div class="font-medium" id="cc-ag-head">Agent's description (not verified)</div>
   <div class="whitespace-pre-wrap break-words" id="cc-ag-body">Settings</div>
  </div>
  <div>
   <div class="flex gap-1.5"><span class="shrink-0 text-secondary-foreground" id="cc-lbl-app"></span><span class="break-words" id="cc-val-app">Settings</span></div>
   <div class="flex gap-1.5"><span class="shrink-0 text-secondary-foreground" id="cc-lbl-txt"></span><span class="break-words" id="cc-val-txt">Approve</span></div>
  </div>
  <div data-testid="computer-confirmation-message">Take a moment to review, then try again.</div>
  <button data-testid="computer-confirmation-approve">Approve</button>
  <button data-testid="computer-confirmation-take-over">Take over myself</button>
  <button data-testid="computer-confirmation-deny">Deny &amp; Stop</button>
 </div>
 <div data-testid="computer-stop-all-notice"><span>Stopped 2 agents · Always-allowed apps unchanged</span><button data-testid="computer-stop-all-notice-manage">Manage</button></div>
 <div data-testid="live-browser-view">
  <div data-testid="live-browser-status"><span>Starting the browser…</span></div>
  <button data-testid="live-browser-take-control">Take control</button>
  <div role="tablist" aria-label="Browser agents"><button data-testid="live-browser-tab"><span>Settings</span><span>Overview</span></button></div>
  <div data-testid="live-browser-message">The browser has not started yet</div>
 </div>`);
 try {
  f.doc.querySelector('#cc-lbl-app').append(f.doc.createTextNode('App'),f.doc.createTextNode(':'));
  f.doc.querySelector('#cc-lbl-txt').append(f.doc.createTextNode('Text to send'),f.doc.createTextNode(':'));
  await new Promise(r=>setTimeout(r,20));
  assert.equal(f.doc.querySelector('[data-testid="computer-app-policies"] h3').textContent,'计算机操作：应用权限');
  assert.equal(f.doc.querySelector('[data-testid="computer-app-policies-revoke-all"]').textContent,'撤销全部“始终”授权');
  assert.equal(f.doc.querySelector('[data-testid="computer-app-policies-status"]').textContent,'应用权限已重置：所有应用将重新询问。');
  assert.equal(f.doc.querySelector('#cap-name').textContent,'Settings');
  assert.equal(f.doc.querySelector('#cap-bundle').textContent,'com.apple.Settings · Never used');
  assert.deepEqual([...f.doc.querySelectorAll('[data-testid="computer-app-policy-select-com.apple.Settings"] button')].map(e=>e.textContent),['询问','始终','从不']);
  assert.equal(f.doc.querySelector('#cc-head').textContent,'请确认后再让智能体继续');
  assert.equal(f.doc.querySelector('#cc-ag-head').textContent,'智能体的描述（未经验证）');
  assert.equal(f.doc.querySelector('#cc-ag-body').textContent,'Settings');
  assert.equal(f.doc.querySelector('#cc-lbl-app').textContent,'应用：');
  assert.equal(f.doc.querySelector('#cc-val-app').textContent,'Settings');
  assert.equal(f.doc.querySelector('#cc-lbl-txt').textContent,'将发送的文本：');
  assert.equal(f.doc.querySelector('#cc-val-txt').textContent,'Approve');
  assert.equal(f.doc.querySelector('[data-testid="computer-confirmation-message"]').textContent,'请先仔细查看后再重试。');
  assert.equal(f.doc.querySelector('[data-testid="computer-confirmation-approve"]').textContent,'批准');
  assert.equal(f.doc.querySelector('[data-testid="computer-confirmation-take-over"]').textContent,'由我接管');
  assert.equal(f.doc.querySelector('[data-testid="computer-confirmation-deny"]').textContent,'拒绝并停止');
  assert.equal(f.doc.querySelector('[data-testid="computer-stop-all-notice"] span').textContent,'已停止 2 个智能体 · 始终允许的应用设置未变');
  assert.equal(f.doc.querySelector('[data-testid="live-browser-status"] span').textContent,'正在启动浏览器…');
  assert.equal(f.doc.querySelector('[data-testid="live-browser-take-control"]').textContent,'接管控制');
  assert.equal(f.doc.querySelector('[data-testid="live-browser-tab"]').textContent,'SettingsOverview');
  assert.equal(f.doc.querySelector('[data-testid="live-browser-message"]').textContent,'浏览器尚未启动');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.38.0 语音通话反馈、技能替换上传、动态 OAuth、归档横幅与消息送达状态翻译，技能名与回调 URI 受保护',async()=>{
 const f=await fixture(`<div data-testid="voice-call-feedback">
  <span>Rate call</span>
  <button data-testid="voice-call-feedback-up" aria-label="Good voice call"></button>
  <div data-testid="voice-call-feedback-details">
   <div>What did you like? Select any that apply (optional).</div>
   <button data-testid="voice-call-feedback-chip-accurate">Accurate</button>
   <textarea data-testid="voice-call-feedback-text" aria-label="Additional voice call feedback" placeholder="What did you like about this call? (optional)">Settings feedback</textarea>
   <button data-testid="voice-call-feedback-submit">Submit</button>
  </div>
 </div>
 <div data-testid="archived-chat-banner">This chat is archived.<button data-testid="archived-chat-restore-button">Restore</button></div>
 <button data-testid="upload-all-local-skills-button">Upload all local (3)</button>
 <button data-testid="upload-local-skill-button" aria-label="Upload my-skill to Remote">Upload</button>
 <div data-testid="uploading-skill-row"><span>Uploading <strong>Settings</strong>...</span></div>
 <div data-testid="replace-skill-modal"><div>A personal skill named <strong>Settings</strong> already exists. Replace it with the selected folder?</div><button data-testid="confirm-replace-skill">Replace</button></div>
 <div data-testid="remote-plugin-contents"><h3>Skills</h3><p id="rp-desc">Settings</p><h3>MCP servers</h3></div>
 <div data-testid="dynamic-oauth-callback-uri-hint"><span>If your server requires an OAuth redirect URI, register:</span><code data-testid="dynamic-oauth-callback-uri">https://example.com/Settings</code><button data-testid="dynamic-oauth-copy-callback-uri" aria-label="Copy OAuth redirect URI">Copy</button></div>
 <div data-testid="seasonal-touches-setting-row"><span>Seasonal touches</span><span>Small holiday details through Jan 1</span></div>
 <button data-testid="holiday-frost-dismiss-button" aria-label="Hide Seasonal Touches"><span>Hide snow</span></button>
 <div data-testid="session-delivery-chip" title="Queued for delivery to the agent"><span>Queued</span></div>
 <span data-testid="session-message-retry-error">Settings</span>
 <button data-testid="changed-files-show-more">Show 200 more (1,250 remaining)</button>`);
 try {
  assert.equal(f.doc.querySelector('[data-testid="voice-call-feedback"] span').textContent,'为通话评分');
  assert.equal(f.doc.querySelector('[data-testid="voice-call-feedback-up"]').getAttribute('aria-label'),'语音通话体验好');
  assert.equal(f.doc.querySelector('[data-testid="voice-call-feedback-chip-accurate"]').textContent,'准确');
  const vfb=f.doc.querySelector('[data-testid="voice-call-feedback-text"]');
  assert.equal(vfb.getAttribute('placeholder'),'你对这次通话满意的地方？（可选）');assert.equal(vfb.value,'Settings feedback');
  assert.equal(f.doc.querySelector('[data-testid="archived-chat-banner"]').textContent,'此对话已归档。恢复');
  assert.equal(f.doc.querySelector('[data-testid="upload-all-local-skills-button"]').textContent,'上传全部本地技能（3）');
  assert.equal(f.doc.querySelector('[data-testid="upload-local-skill-button"]').getAttribute('aria-label'),'将 my-skill 上传到远程');
  assert.equal(f.doc.querySelector('[data-testid="uploading-skill-row"] strong').textContent,'Settings');
  assert.ok(f.doc.querySelector('[data-testid="uploading-skill-row"]').textContent.includes('正在上传'));
  assert.equal(f.doc.querySelector('[data-testid="replace-skill-modal"] strong').textContent,'Settings');
  assert.ok(f.doc.querySelector('[data-testid="replace-skill-modal"]').textContent.includes('的个人技能已存在'));
  assert.deepEqual([...f.doc.querySelectorAll('[data-testid="remote-plugin-contents"] h3')].map(e=>e.textContent),['技能','MCP 服务器']);
  assert.equal(f.doc.querySelector('#rp-desc').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="dynamic-oauth-callback-uri"]').textContent,'https://example.com/Settings');
  assert.equal(f.doc.querySelector('[data-testid="dynamic-oauth-copy-callback-uri"]').getAttribute('aria-label'),'复制 OAuth 重定向 URI');
  assert.equal(f.doc.querySelector('[data-testid="seasonal-touches-setting-row"]').textContent,'节日装饰截至 1 月 1 日的节日小装饰');
  assert.equal(f.doc.querySelector('[data-testid="holiday-frost-dismiss-button"]').textContent,'隐藏雪花');
  assert.equal(f.doc.querySelector('[data-testid="session-delivery-chip"]').getAttribute('title'),'已排队，等待发送给智能体');
  assert.equal(f.doc.querySelector('[data-testid="session-delivery-chip"] span').textContent,'已排队');
  assert.equal(f.doc.querySelector('[data-testid="session-message-retry-error"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="changed-files-show-more"]').textContent,'再显示 200 项（剩余 1,250 项）');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.39.0 计算机实时视图、子智能体步骤与窗口标题硬保护',async()=>{
 const f=await fixture(`<div data-testid="computer-live-pane">
  <div role="tablist" aria-label="Computer windows" data-testid="computer-live-window-strip">
   <button role="tab" data-testid="computer-live-window-tab" title="Settings"><span>Settings</span></button>
  </div>
  <div data-testid="computer-live-state-idle"><span>No active computer session</span></div>
  <div data-testid="computer-live-state-starting"><span>Starting computer view…</span></div>
  <div data-testid="computer-live-state-locked"><span>Screen is locked</span></div>
  <div data-testid="computer-live-state-minimized"><span>Safari is minimized</span></div>
  <div data-testid="computer-live-state-no-preview"><span>Computer is working</span><span>Live preview unavailable</span></div>
  <div data-testid="computer-live-state-redacted"><span>Window hidden for privacy</span><span>A password or secure field is on screen</span></div>
  <div data-testid="computer-live-state-error"><span>Could not connect to computer view</span><button data-testid="computer-live-reconnect-button">Reconnect</button></div>
  <button data-testid="computer-live-stop-button">Stop</button>
 </div>
 <button data-testid="computer-subagent-steps-earlier">Show 4 earlier steps</button>
 <ol aria-label="Computer steps"><li data-testid="computer-subagent-step"><div><span>Settings</span></div></li></ol>`);
 try {
  assert.equal(f.doc.querySelector('[data-testid="computer-live-window-strip"]').getAttribute('aria-label'),'计算机窗口');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-window-tab"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-window-tab"]').getAttribute('title'),'Settings');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-state-idle"]').textContent,'当前没有活跃的计算机会话');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-state-starting"]').textContent,'正在启动计算机视图…');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-state-locked"]').textContent,'屏幕已锁定');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-state-minimized"]').textContent,'Safari 已最小化');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-state-no-preview"]').textContent,'正在操作计算机实时预览不可用');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-state-redacted"]').textContent,'为保护隐私已隐藏窗口屏幕上存在密码或安全输入框');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-state-error"] span').textContent,'无法连接到计算机视图');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-reconnect-button"]').textContent,'重新连接');
  assert.equal(f.doc.querySelector('[data-testid="computer-live-stop-button"]').textContent,'停止');
  assert.equal(f.doc.querySelector('[data-testid="computer-subagent-steps-earlier"]').textContent,'显示较早的 4 个步骤');
  assert.equal(f.doc.querySelector('ol').getAttribute('aria-label'),'计算机操作步骤');
  assert.equal(f.doc.querySelector('[data-testid="computer-subagent-step"]').textContent,'Settings');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.39.0 推迟提醒、已删父对话、表情动画设置、Agent Access、重启按钮与解析错误卡片',async()=>{
 const f=await fixture(`<div class="settings-modal-container">
  <button data-testid="settings-nav-item-AgentAccess"><span>Agent Access</span></button>
  <div data-testid="agent-emotes-setting-row"><span>Agent emotes</span><span>Play hover and status emotes on agent avatars</span></div>
  <button data-testid="gemini-api-key-relaunch-button">Relaunch</button>
  <div data-testid="settings-error-messages-card" role="alert">
   <span id="err-head">Failed to parse settings. Fix and restart.</span>
   <div id="err-raw">Settings</div>
   <button data-testid="settings-error-messages-copy-button" aria-label="Copy error messages" title="Copy error messages"></button>
  </div>
 </div>
 <span data-testid="conversation-hover-card-machine"><span data-testid="conversation-hover-card-machine-name">Settings</span><span data-testid="conversation-hover-card-machine-offline"> · Offline</span></span>
 <div data-testid="fork-banner-deleted-parent"><span>Forked from</span><span>Deleted conversation</span></div>
 <div data-testid="forked-parent-deleted"><p>Original conversation was deleted</p><p>The conversation this was forked from is no longer available.</p><button>Close split view</button></div>
 <div data-testid="read-only-conversation-notice"><span>This subagent was killed and can no longer be messaged.</span></div>
 <span data-testid="automation-last-run-starting">Starting…</span>
 <span data-testid="permission-workflow-header">Settings</span>
 <span data-testid="image-gen-delight-pill">Neon Banana</span>
 <button data-testid="conversation-snooze-button" aria-label="Snooze conversation"></button>
 <button data-testid="conversation-unsnooze-button" aria-label="Wake now"></button>`);
 try {
  assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-AgentAccess"]').textContent,'智能体访问权限');
  assert.equal(f.doc.querySelector('[data-testid="agent-emotes-setting-row"]').textContent,'智能体表情动画在智能体头像上播放悬停与状态表情动画');
  assert.equal(f.doc.querySelector('[data-testid="gemini-api-key-relaunch-button"]').textContent,'重新启动');
  assert.equal(f.doc.querySelector('#err-head').textContent,'无法解析设置文件，请修复后重启。');
  assert.equal(f.doc.querySelector('#err-raw').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="settings-error-messages-copy-button"]').getAttribute('aria-label'),'复制错误信息');
  assert.equal(f.doc.querySelector('[data-testid="conversation-hover-card-machine-name"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="conversation-hover-card-machine-offline"]').textContent,' · 离线');
  assert.equal(f.doc.querySelector('[data-testid="fork-banner-deleted-parent"]').textContent,'分叉自已删除的对话');
  assert.equal(f.doc.querySelector('[data-testid="forked-parent-deleted"] p').textContent,'原始对话已被删除');
  assert.equal(f.doc.querySelector('[data-testid="forked-parent-deleted"] button').textContent,'关闭分栏视图');
  assert.equal(f.doc.querySelector('[data-testid="read-only-conversation-notice"]').textContent,'此子智能体已终止，无法继续发送消息。');
  assert.equal(f.doc.querySelector('[data-testid="automation-last-run-starting"]').textContent,'正在启动…');
  assert.equal(f.doc.querySelector('[data-testid="permission-workflow-header"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="image-gen-delight-pill"]').textContent,'Neon Banana');
  assert.equal(f.doc.querySelector('[data-testid="conversation-snooze-button"]').getAttribute('aria-label'),'推迟对话提醒');
  assert.equal(f.doc.querySelector('[data-testid="conversation-unsnooze-button"]').getAttribute('aria-label'),'立即唤醒');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.39.0 自定义远程 MCP 服务器、套餐选择、企业 SSO 与访问受限页翻译，名称/URL/项目 ID 与策略正文受保护',async()=>{
 const f=await fixture(`<div data-testid="user-mcp-servers">
  <button data-testid="add-user-mcp-server">Add MCP server</button>
  <li data-testid="user-mcp-server-srv1">
   <span id="mcp-name">Settings</span>
   <span id="mcp-url" class="text-sm text-muted-foreground truncate">https://mcp.example.com/Settings</span>
   <button id="mcp-signin">Sign in</button>
   <button id="mcp-remove">Remove</button>
  </li>
  <form data-testid="add-user-mcp-server-form">
   <label>Name<input data-testid="user-mcp-server-name" value="Settings"></label>
   <label>Server URL<input data-testid="user-mcp-server-url" placeholder="https://mcp.example.com/mcp" value="https://mcp.example.com/mcp"></label>
   <fieldset><legend>Authentication</legend><label><input type="radio" data-testid="user-mcp-server-auth-oauth">Sign in with OAuth</label><label><input type="radio" data-testid="user-mcp-server-auth-none">None</label></fieldset>
   <button data-testid="add-user-mcp-server-cancel">Cancel</button>
   <button data-testid="add-user-mcp-server-submit">Add</button>
  </form>
 </div>
 <div data-testid="select-plan-screen">
  <h1>Select plan</h1>
  <div data-testid="select-plan-card">
   <div role="radio" data-testid="select-plan-row">
    <span id="plan-title">Settings</span><span id="plan-proj">Settings</span>
    <span id="plan-sub">Limited usage at no cost</span>
   </div>
  </div>
  <button data-testid="select-plan-other-billing"><span>Other plan options</span><span>I have a Gemini Enterprise plan or a Google Cloud project</span></button>
  <button data-testid="select-plan-next">Next</button>
 </div>
 <button data-testid="onboarding-unified-sign-in" title="Continue with Google">Continue with Google</button>
 <button data-testid="onboarding-enterprise-sso-toggle"><span>Use enterprise SSO</span></button>
 <button data-testid="onboarding-sso-submit">Sign in with SSO</button>
 <div data-testid="jetbox-access-blocked-screen">
  <div role="alert"><div id="blk-title">Access restricted</div><p data-testid="jetbox-access-blocked-message">Settings</p></div>
  <button data-testid="jetbox-access-blocked-reload-button">Reload</button>
  <button data-testid="jetbox-access-blocked-sign-out-button">Sign Out</button>
 </div>`);
 const urlSpan=f.doc.querySelector('#mcp-url');
 urlSpan.appendChild(f.doc.createTextNode(' · Connected'));
 await new Promise(r=>setTimeout(r,40));
 try {
  assert.equal(f.doc.querySelector('[data-testid="add-user-mcp-server"]').textContent,'添加 MCP 服务器');
  assert.equal(f.doc.querySelector('#mcp-name').textContent,'Settings');
  assert.equal(f.doc.querySelector('#mcp-url').textContent,'https://mcp.example.com/Settings · 已连接');
  assert.equal(f.doc.querySelector('#mcp-signin').textContent,'登录');
  assert.equal(f.doc.querySelector('#mcp-remove').textContent,'移除');
  assert.equal(f.doc.querySelector('[data-testid="user-mcp-server-name"]').value,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="user-mcp-server-url"]').getAttribute('placeholder'),'https://mcp.example.com/mcp');
  assert.equal(f.doc.querySelector('[data-testid="add-user-mcp-server-form"] legend').textContent,'身份验证');
  assert.equal(f.doc.querySelector('[data-testid="select-plan-screen"] h1').textContent,'选择套餐');
  assert.equal(f.doc.querySelector('#plan-title').textContent,'Settings');
  assert.equal(f.doc.querySelector('#plan-proj').textContent,'Settings');
  assert.equal(f.doc.querySelector('#plan-sub').textContent,'免费版有限额度');
  assert.equal(f.doc.querySelector('[data-testid="select-plan-other-billing"] span').textContent,'其他套餐选项');
  assert.equal(f.doc.querySelector('[data-testid="select-plan-next"]').textContent,'下一步');
  assert.equal(f.doc.querySelector('[data-testid="onboarding-enterprise-sso-toggle"]').textContent,'使用企业单点登录（SSO）');
  assert.equal(f.doc.querySelector('[data-testid="onboarding-sso-submit"]').textContent,'使用 SSO 登录');
  assert.equal(f.doc.querySelector('#blk-title').textContent,'访问受限');
  assert.equal(f.doc.querySelector('[data-testid="jetbox-access-blocked-message"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="jetbox-access-blocked-reload-button"]').textContent,'重新加载');
  assert.equal(f.doc.querySelector('[data-testid="jetbox-access-blocked-sign-out-button"]').textContent,'退出登录');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.39.0 团队智能体弹窗、会话状态组、附件、话题动态流与路由条翻译及用户内容硬保护',async()=>{
 const f=await fixture(`<button data-testid="new-team-agents-pill" aria-label="3 new agents available" title="3 new agents available"><span>3</span></button>
 <div data-testid="new-team-agents-popover" aria-label="3 new team agents available">
  <span id="nt-head">3 new team agents available</span>
  <span id="nt-sub">Choose which agents to show in your sidebar.</span>
  <div data-testid="new-team-agent-row-a1">
   <span id="nt-name">Settings</span><span id="nt-role" class="rounded-full">Member</span>
   <button data-testid="new-team-agent-show-a1">Show</button><button data-testid="new-team-agent-hide-a1">Hide</button>
  </div>
  <button data-testid="new-team-agents-show-all">Show all (3)</button>
  <button data-testid="new-team-agents-hide-all">Hide all</button>
 </div>
 <span data-testid="sidebar-agent-row-summary">Settings</span>
 <span data-testid="sidebar-agent-hover-card-backlog"><span>Automation backlog (3 behind)</span></span>
 <button data-testid="instance-selector-item-u1">Settings</button>
 <button data-testid="instance-selector-show-all">Show all (6)</button>
 <div data-testid="remote-stream-host-missing"><div>Open Desktop Hub window required</div></div>
 <button data-testid="remote-stream-take-control-button">Take control</button>
 <div data-testid="session-status-group">
  <button data-testid="session-status-group-toggle" aria-label="Expand 4 status updates"><span id="st-badge">Status</span><span id="st-cnt">4 status updates</span><span id="st-act">Expand</span></button>
  <div data-testid="session-status-latest"><div><span id="st-lat-lbl">Latest status</span></div><div class="break-words"><span id="st-lat-body">Latest status</span></div></div>
  <div data-testid="session-status-row"><div id="st-row-body">Settings</div></div>
 </div>
 <div data-testid="session-optimistic-status" data-status="failed" role="alert"><span id="opt-plain">Failed</span><button data-testid="session-optimistic-retry">Retry</button><button data-testid="session-optimistic-dismiss">Dismiss</button></div>
 <div data-testid="session-optimistic-status" data-status="failed" role="alert"><span id="opt-raw">Failed · Settings</span></div>
 <div data-testid="session-delivery-chip" data-delivery-state="failed" role="alert"><span id="del-plain">Not delivered</span><span id="del-raw">Failed: Settings</span><button data-testid="session-message-retry">Retry</button></div>
 <div data-testid="agent-remote-session-attachment-tombstone"><span>Attachment removed</span></div>
 <button data-testid="agent-remote-session-attachment-error"><span id="att-name">Settings</span><span id="att-retry" class="text-muted-foreground">· Retry</span></button>
 <div data-testid="topic-feed-thread-row">
  <span data-testid="topic-feed-thread-title">Settings</span>
  <span data-testid="topic-feed-thread-need-badge">Approval</span>
  <span data-testid="topic-feed-thread-summary">Settings</span>
  <span data-testid="topic-feed-thread-last-reply">Settings</span>
  <span data-testid="topic-feed-thread-artifact">Settings</span>
  <span data-testid="topic-feed-thread-reply-count" title="5 messages"><span data-find-ignore="true">5 messages</span></span>
  <button data-testid="topic-feed-thread-bookmark" aria-label="Bookmark thread"></button>
 </div>
 <span data-testid="topic-feed-composer-audience"><span>Everyone in Settings sees this</span></span>
 <div data-testid="topic-live-match-hints"><span>Possible matches in open threads · click to jump directly</span><button data-testid="topic-live-match-hint-1"><span>Settings</span></button></div>
 <div data-testid="topic-route-strip-checking">
  <span data-testid="topic-route-checking-label">Analyzing 4 open threads · 2 workstreams...</span>
  <button data-testid="topic-route-create-now">Create new now</button>
  <p data-testid="topic-route-thought-summary">Settings</p>
  <div data-testid="topic-route-shortlist"><span>Send to:</span><button data-testid="topic-route-shortlist-item-1">Settings</button></div>
 </div>
 <div data-testid="topic-route-strip-match" aria-label="Existing thread match">
  <span>Existing thread found</span><div data-testid="topic-route-match-title">Settings</div><p data-testid="topic-route-match-reason">Settings</p>
  <button data-testid="topic-route-confirm-route">Route to this thread</button><button data-testid="topic-route-create-instead">Create new instead</button>
 </div>
 <div data-testid="topic-route-strip-ambiguous">
  <div data-testid="topic-route-row-1"><span id="tr-title">Settings</span><button data-testid="topic-route-candidate-1">Route here</button><button data-testid="topic-route-details-toggle-1">Details</button></div>
 </div>
 <div data-testid="topic-route-strip-error"><span data-testid="topic-route-error-message">Could not check open threads</span><pre data-testid="topic-route-strip-error-details">Settings</pre></div>`);
 const pillSpan=f.doc.querySelector('[data-testid="new-team-agents-pill"] span');
 pillSpan.appendChild(f.doc.createTextNode(' new'));
 await new Promise(r=>setTimeout(r,40));
 try {
  assert.equal(f.doc.querySelector('[data-testid="new-team-agents-pill"]').getAttribute('aria-label'),'有 3 个新智能体可用');
  assert.equal(f.doc.querySelector('[data-testid="new-team-agents-pill"] span').textContent,'3 个新增');
  assert.equal(f.doc.querySelector('#nt-head').textContent,'有 3 个新的团队智能体可用');
  assert.equal(f.doc.querySelector('#nt-name').textContent,'Settings');
  assert.equal(f.doc.querySelector('#nt-role').textContent,'成员');
  assert.equal(f.doc.querySelector('[data-testid="new-team-agent-show-a1"]').textContent,'显示');
  assert.equal(f.doc.querySelector('[data-testid="new-team-agent-hide-a1"]').textContent,'隐藏');
  assert.equal(f.doc.querySelector('[data-testid="new-team-agents-show-all"]').textContent,'显示全部（3）');
  assert.equal(f.doc.querySelector('[data-testid="new-team-agents-hide-all"]').textContent,'全部隐藏');
  assert.equal(f.doc.querySelector('[data-testid="sidebar-agent-row-summary"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="sidebar-agent-hover-card-backlog"]').textContent,'自动化任务积压（3 behind）');
  assert.equal(f.doc.querySelector('[data-testid="instance-selector-item-u1"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="instance-selector-show-all"]').textContent,'显示全部（6）');
  assert.equal(f.doc.querySelector('[data-testid="remote-stream-host-missing"]').textContent,'需要打开桌面主窗口');
  assert.equal(f.doc.querySelector('[data-testid="remote-stream-take-control-button"]').textContent,'接管控制');
  assert.equal(f.doc.querySelector('[data-testid="session-status-group-toggle"]').getAttribute('aria-label'),'展开 4 条状态更新');
  assert.equal(f.doc.querySelector('#st-badge').textContent,'状态');
  assert.equal(f.doc.querySelector('#st-cnt').textContent,'4 条状态更新');
  assert.equal(f.doc.querySelector('#st-act').textContent,'展开');
  assert.equal(f.doc.querySelector('#st-lat-lbl').textContent,'最新状态');
  assert.equal(f.doc.querySelector('#st-lat-body').textContent,'Latest status');
  assert.equal(f.doc.querySelector('#st-row-body').textContent,'Settings');
  assert.equal(f.doc.querySelector('#opt-plain').textContent,'发送失败');
  assert.equal(f.doc.querySelector('#opt-raw').textContent,'Failed · Settings');
  assert.equal(f.doc.querySelector('[data-testid="session-optimistic-retry"]').textContent,'重试');
  assert.equal(f.doc.querySelector('[data-testid="session-optimistic-dismiss"]').textContent,'忽略');
  assert.equal(f.doc.querySelector('#del-plain').textContent,'未送达');
  assert.equal(f.doc.querySelector('#del-raw').textContent,'Failed: Settings');
  assert.equal(f.doc.querySelector('[data-testid="session-message-retry"]').textContent,'重试');
  assert.equal(f.doc.querySelector('[data-testid="agent-remote-session-attachment-tombstone"]').textContent,'附件已移除');
  assert.equal(f.doc.querySelector('#att-name').textContent,'Settings');
  assert.equal(f.doc.querySelector('#att-retry').textContent,'· 重试');
  assert.equal(f.doc.querySelector('[data-testid="topic-feed-thread-title"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-feed-thread-need-badge"]').textContent,'审批');
  assert.equal(f.doc.querySelector('[data-testid="topic-feed-thread-summary"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-feed-thread-last-reply"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-feed-thread-artifact"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-feed-thread-reply-count"]').getAttribute('title'),'5 条消息');
  assert.equal(f.doc.querySelector('[data-testid="topic-feed-thread-reply-count"] span').textContent,'5 条消息');
  assert.equal(f.doc.querySelector('[data-testid="topic-feed-thread-bookmark"]').getAttribute('aria-label'),'收藏话题');
  assert.equal(f.doc.querySelector('[data-testid="topic-feed-composer-audience"]').textContent,'Settings 中的所有人可见');
  assert.equal(f.doc.querySelector('[data-testid="topic-live-match-hints"] > span').textContent,'进行中话题的可能匹配 · 点击直接跳转');
  assert.equal(f.doc.querySelector('[data-testid="topic-live-match-hint-1"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-checking-label"]').textContent,'正在分析 4 个进行中的话题 · 2 个工作流…');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-create-now"]').textContent,'立即新建话题');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-thought-summary"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-shortlist"] > span').textContent,'发送到：');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-shortlist-item-1"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-strip-match"]').getAttribute('aria-label'),'现有话题匹配');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-match-title"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-match-reason"]').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-confirm-route"]').textContent,'路由到此话题');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-create-instead"]').textContent,'改为新建话题');
  assert.equal(f.doc.querySelector('#tr-title').textContent,'Settings');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-candidate-1"]').textContent,'路由到此处');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-details-toggle-1"]').textContent,'详情');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-error-message"]').textContent,'无法检查进行中的话题');
  assert.equal(f.doc.querySelector('[data-testid="topic-route-strip-error-details"]').textContent,'Settings');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});

test('2.39.0 macOS 菜单项、分组操作与系统权限文案翻译且保护用户内容',async()=>{
 const f=await fixture(`<div role="menu">
  <div role="menuitem" id="menu-sr">Screen Recording</div>
  <div role="menuitem" id="menu-finder">Reveal in Finder</div>
  <div role="menuitem" id="menu-sort">Sort By</div>
  <div role="menuitem" id="menu-rename-group">Rename Group</div>
  <div role="menuitem" id="menu-delete-group">Delete Group</div>
  <div role="menuitem" id="menu-archive-proj">Archive Project</div>
 </div>
 <button id="group-btn" aria-label="Group Actions"></button>
 <div role="alert" id="mic-mac">Microphone off in System Settings > Privacy & Security > Microphone.</div>
 <div class="settings-modal-container">
  <span id="mac-perm-pane">Device Control and Data Access</span>
  <div data-testid="settings-nav-item-MyProject"><span>Screen Recording</span></div>
 </div>`);
 try {
  assert.equal(f.doc.querySelector('#menu-sr').textContent,'屏幕录制');
  assert.equal(f.doc.querySelector('#menu-finder').textContent,'在访达中显示');
  assert.equal(f.doc.querySelector('#menu-sort').textContent,'排序方式');
  assert.equal(f.doc.querySelector('#menu-rename-group').textContent,'重命名分组');
  assert.equal(f.doc.querySelector('#menu-delete-group').textContent,'删除分组');
  assert.equal(f.doc.querySelector('#menu-archive-proj').textContent,'归档项目');
  assert.equal(f.doc.querySelector('#group-btn').getAttribute('aria-label'),'分组操作');
  assert.equal(f.doc.querySelector('#mic-mac').textContent,'麦克风在“系统设置 > 隐私与安全性 > 麦克风”中处于关闭状态。');
  assert.equal(f.doc.querySelector('#mac-perm-pane').textContent,'设备控制与数据访问');
  assert.equal(f.doc.querySelector('[data-testid="settings-nav-item-MyProject"] span').textContent,'Screen Recording');
  assert.equal(f.state.errors,0);
 }finally{f.close();}
});
