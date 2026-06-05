(function () {
  const vscode = acquireVsCodeApi();
  const DRAFT_KEY = 'workbench-plugin:wework-markdown-draft';

  const $ = (id) => document.getElementById(id);

  let msgId = 0;
  const pending = new Map();
  let robots = [];
  let selectedKey = '';

  function invoke(command, payload) {
    const id = String(++msgId);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!pending.has(id)) return;
        pending.delete(id);
        reject(new Error('请求超时'));
      }, 30000);
      pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      vscode.postMessage({ id, command, payload });
    });
  }

  window.addEventListener('message', (event) => {
    const msg = event.data;
    const reqId = msg.id != null ? String(msg.id) : '';
    if (reqId && pending.has(reqId)) {
      const { resolve, reject } = pending.get(reqId);
      pending.delete(reqId);
      if (msg.type === 'error') reject(new Error(msg.error));
      else resolve(msg.result);
      return;
    }
    if (msg.type === 'robotsChanged') {
      robots = msg.robots || [];
      if (selectedKey && !robots.some((r) => r.key === selectedKey)) {
        selectedKey = '';
      }
      renderRobotSelect();
    }
  });

  function loadDraft() {
    try {
      const state = vscode.getState();
      if (state?.draft) return state.draft;
      return localStorage.getItem(DRAFT_KEY) || '';
    } catch {
      return '';
    }
  }

  function saveDraft(text) {
    try {
      localStorage.setItem(DRAFT_KEY, text);
      const state = vscode.getState() || {};
      vscode.setState({ ...state, draft: text });
    } catch {
      /* ignore */
    }
  }

  function showResult(ok, detail) {
    const bar = $('resultBar');
    bar.classList.remove('hidden', 'ok', 'fail');
    bar.classList.add(ok ? 'ok' : 'fail');
    if (ok) {
      bar.textContent =
        detail || '发送成功：消息已通过企业微信机器人 webhook 发送';
    } else {
      bar.textContent = `失败：${detail}`;
    }
  }

  function getSelectedRobot() {
    return robots.find((r) => r.key === selectedKey);
  }

  function updateDeleteButton() {
    const robot = getSelectedRobot();
    $('btnDeleteRobot').disabled = !robot || robot.builtin;
  }

  function renderRobotSelect() {
    const sel = $('robotSelect');
    const prev = selectedKey;
    sel.innerHTML = '';
    if (!robots.length) {
      sel.innerHTML = '<option value="">暂无机器人配置</option>';
      selectedKey = '';
      updateDeleteButton();
      return;
    }
    for (const r of robots) {
      const opt = document.createElement('option');
      opt.value = r.key;
      opt.textContent = r.builtin ? `【内置】${r.name}` : r.name;
      sel.appendChild(opt);
    }
    if (prev && robots.some((r) => r.key === prev)) {
      sel.value = prev;
      selectedKey = prev;
    } else {
      selectedKey = robots[0].key;
      sel.value = selectedKey;
    }
    updateDeleteButton();
  }

  async function loadRobots() {
    try {
      robots = await invoke('listRobots');
    } catch (e) {
      robots = [];
      showResult(false, `加载机器人失败：${e.message}`);
    }
    renderRobotSelect();
  }

  $('robotSelect').addEventListener('change', (e) => {
    selectedKey = e.target.value;
    updateDeleteButton();
  });

  $('btnAddRobot').addEventListener('click', () => {
    $('robotName').value = '';
    $('robotKey').value = '';
    $('addRobotDialog').showModal();
    $('robotName').focus();
  });

  $('addRobotDialog').addEventListener('close', async () => {
    if ($('addRobotDialog').returnValue !== 'default') return;
    const name = $('robotName').value.trim();
    const key = $('robotKey').value.trim();
    if (!name || !key) {
      showResult(false, '请填写名称和 Webhook Key');
      return;
    }
    try {
      robots = await invoke('addRobot', { name, key });
      selectedKey = key;
      renderRobotSelect();
      showResult(true, '机器人已保存到用户 settings');
    } catch (e) {
      showResult(false, e.message);
    }
  });

  $('btnDeleteRobot').addEventListener('click', async () => {
    const robot = getSelectedRobot();
    if (!robot || robot.builtin) return;
    try {
      robots = await invoke('deleteRobot', { key: robot.key });
      selectedKey = robots[0]?.key || '';
      renderRobotSelect();
      showResult(true, `已删除「${robot.name}」`);
    } catch (e) {
      showResult(false, e.message);
    }
  });

  $('btnSend').addEventListener('click', async () => {
    const key = $('robotSelect').value;
    const content = $('content').value;
    if (!key) {
      showResult(false, '请选择企业微信机器人');
      return;
    }
    if (!content.trim()) {
      showResult(false, '请填写 Markdown 内容');
      return;
    }
    $('btnSend').disabled = true;
    try {
      const res = await invoke('sendMarkdown', { key, content });
      if (res.ok) {
        showResult(true);
      } else {
        const detail = [res.errcode != null && `errcode: ${res.errcode}`, res.error]
          .filter(Boolean)
          .join(' · ');
        showResult(false, detail);
      }
    } catch (e) {
      showResult(false, e.message);
    } finally {
      $('btnSend').disabled = false;
    }
  });

  $('btnClear').addEventListener('click', () => {
    $('content').value = '';
    saveDraft('');
    $('resultBar').classList.add('hidden');
  });

  async function init() {
    $('content').value = loadDraft();
    $('content').addEventListener('input', (e) => saveDraft(e.target.value));
    vscode.postMessage({ command: 'ready' });
    await loadRobots();
  }

  init().catch((e) => showResult(false, e.message));
})();
