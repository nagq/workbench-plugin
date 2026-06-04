(function () {
  const vscode = acquireVsCodeApi();
  const DRAFT_KEY = 'workbench-plugin:wework-markdown-draft';

  const $ = (id) => document.getElementById(id);

  let msgId = 0;
  const pending = new Map();

  function invoke(command, payload) {
    const id = String(++msgId);
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      vscode.postMessage({ id, command, payload });
    });
  }

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg.id || !pending.has(msg.id)) return;
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.type === 'error') reject(new Error(msg.error));
    else resolve(msg.result);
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
    bar.textContent = ok ? '发送成功：消息已通过企业微信机器人 webhook 发送' : `发送失败：${detail}`;
  }

  async function init() {
    $('content').value = loadDraft();
    $('content').addEventListener('input', (e) => saveDraft(e.target.value));

    const robots = await invoke('listRobots');
    const sel = $('robotSelect');
    sel.innerHTML = '';
    if (!robots.length) {
      sel.innerHTML = '<option value="">暂无机器人配置</option>';
      return;
    }
    for (const r of robots) {
      const opt = document.createElement('option');
      opt.value = r.key;
      opt.textContent = r.name;
      sel.appendChild(opt);
    }
  }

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

  init().catch((e) => showResult(false, e.message));
})();
