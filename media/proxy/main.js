(function () {
  const vscode = acquireVsCodeApi();
  const PRESETS_KEY = 'workbench-plugin:proxy-config-presets';

  const $ = (id) => document.getElementById(id);

  let msgId = 0;
  const pending = new Map();
  let status = { running: false };
  let logs = [];
  let presets = loadPresets();
  let selectedPresetId = '';

  function loadPresets() {
    try {
      const raw = vscode.getState()?.presets;
      if (raw) return raw;
      const stored = localStorage.getItem(PRESETS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  function savePresets() {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
    const state = vscode.getState() || {};
    vscode.setState({ ...state, presets });
  }

  function invoke(command, payload) {
    const id = String(++msgId);
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      vscode.postMessage({ id, command, payload });
    });
  }

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.type === 'error') reject(new Error(msg.error));
      else resolve(msg.result);
      return;
    }
    if (msg.type === 'log' && msg.entry) onLog(msg.entry);
    if (msg.type === 'stats' && msg.stats) onStats(msg.stats);
  });

  function onLog(entry) {
    const viewDomain = $('viewDomain').value.trim();
    const viewAddress = $('viewAddress').value.trim();
    if (viewDomain && !entry.hostname.includes(viewDomain) && !entry.url.includes(viewDomain)) {
      return;
    }
    if (viewAddress && !entry.url.includes(viewAddress) && !entry.path.includes(viewAddress)) {
      return;
    }
    logs = [entry, ...logs].slice(0, 200);
    renderLogs();
  }

  function onStats(stats) {
    if (status.running) {
      status = { ...status, ...stats };
      renderStatus();
    }
  }

  function formatTime(iso) {
    try {
      return new Date(iso).toLocaleTimeString('zh-CN', { hour12: false });
    } catch {
      return iso;
    }
  }

  function statusTagClass(code) {
    if (code >= 200 && code < 300) return 'ok';
    if (code >= 400) return 'err';
    if (code >= 300) return 'warn';
    return '';
  }

  function formatBody(text) {
    if (!text || !String(text).trim()) return '(empty)';
    const stripped = String(text).trim();
    try {
      return JSON.stringify(JSON.parse(stripped), null, 2);
    } catch {
      return stripped;
    }
  }

  function renderStatus() {
    const bar = $('statusBar');
    const errBar = $('errorBar');
    errBar.classList.add('hidden');

    if (!status.running) {
      bar.classList.add('hidden');
      $('btnStart').disabled = false;
      $('btnStop').disabled = true;
      $('port').disabled = false;
      return;
    }

    bar.classList.remove('hidden');
    $('btnStart').disabled = true;
    $('btnStop').disabled = false;
    $('port').disabled = true;

    const lan = (status.lanAddresses || [])
      .map((ip) => `${ip}:${status.port}`)
      .join('、');
    let html = `运行中 · 已处理 ${status.requestCount} 请求 · 已记录 ${status.savedCount} 条`;
    if (lan) html += `<br/>手机代理：${lan}`;
    if (status.certUrl) {
      html += `<br/>证书：<a href="${status.certUrl}" target="_blank" rel="noreferrer">${status.certUrl}</a>`;
    }
    bar.innerHTML = html;
  }

  function showError(text) {
    const errBar = $('errorBar');
    if (!text) {
      errBar.classList.add('hidden');
      return;
    }
    errBar.textContent = text;
    errBar.classList.remove('hidden');
  }

  function renderPresetSelect() {
    const sel = $('presetSelect');
    sel.innerHTML = '<option value="">加载已保存配置</option>';
    for (const p of presets) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      if (p.id === selectedPresetId) opt.selected = true;
      sel.appendChild(opt);
    }
    $('btnDeletePreset').disabled = !selectedPresetId;
  }

  function renderLogs() {
    const list = $('logList');
    if (!logs.length) {
      list.innerHTML = `<div class="empty">${
        status.running ? '等待抓包流量…' : '启动代理后，匹配的请求将显示在这里'
      }</div>`;
      return;
    }

    list.innerHTML = logs
      .map((log) => {
        const tagCls = statusTagClass(log.statusCode);
        return `<details class="log-item" open>
          <summary>
            <span>${formatTime(log.time)}</span>
            <span class="tag">#${log.seq}</span>
            <span class="tag ${tagCls}">${log.statusCode}</span>
            <strong>${log.method}</strong>
            <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--vscode-descriptionForeground)">${log.hostname}${log.path}</span>
          </summary>
          <div class="body">
            <div class="url">${log.url}</div>
            <details><summary>Request Headers</summary><pre>${escapeHtml(JSON.stringify(log.requestHeaders, null, 2))}</pre></details>
            <details><summary>Request Body</summary><pre>${escapeHtml(formatBody(log.requestBody))}</pre></details>
            <details><summary>Response Headers</summary><pre>${escapeHtml(JSON.stringify(log.responseHeaders, null, 2))}</pre></details>
            <details><summary>Response Body</summary><pre>${escapeHtml(formatBody(log.responseBody))}</pre></details>
          </div>
        </details>`;
      })
      .join('');
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  async function refresh() {
    status = await invoke('status');
    if (status.running) {
      $('port').value = status.port;
      $('captureDomain').value = (status.domainKeywords || []).join(', ');
      $('captureAddress').value = (status.addressKeywords || []).join(', ');
    }
    renderStatus();
    logs = await invoke('getLogs', {
      domain: $('viewDomain').value.trim() || undefined,
      address: $('viewAddress').value.trim() || undefined,
      limit: 200,
    });
    renderLogs();
  }

  $('btnStart').addEventListener('click', async () => {
    showError('');
    try {
      const res = await invoke('start', {
        port: Number($('port').value) || 8084,
        domainKeywords: $('captureDomain').value,
        addressKeywords: $('captureAddress').value,
      });
      if (res.error) {
        showError(res.error);
        status = { ...res, running: false };
      } else {
        status = res;
      }
      renderStatus();
    } catch (e) {
      showError(e.message);
    }
  });

  $('btnStop').addEventListener('click', async () => {
    await invoke('stop');
    await refresh();
  });

  $('btnRefresh').addEventListener('click', refresh);

  $('btnClear').addEventListener('click', async () => {
    await invoke('clearLogs');
    logs = [];
    await refresh();
  });

  $('btnApplyFilter').addEventListener('click', async () => {
    await invoke('updateFilter', {
      domainKeywords: $('captureDomain').value,
      addressKeywords: $('captureAddress').value,
    });
    await refresh();
  });

  $('btnFilterLogs').addEventListener('click', refresh);

  $('presetSelect').addEventListener('change', async (e) => {
    const id = e.target.value;
    if (!id) {
      selectedPresetId = '';
      $('btnDeletePreset').disabled = true;
      return;
    }
    const preset = presets.find((p) => p.id === id);
    if (!preset) return;
    selectedPresetId = id;
    $('port').value = preset.port;
    $('captureDomain').value = preset.captureDomain || '';
    $('captureAddress').value = preset.captureAddress || '';
    $('viewDomain').value = preset.viewDomain || '';
    $('viewAddress').value = preset.viewAddress || '';
    $('btnDeletePreset').disabled = false;
    logs = await invoke('getLogs', {
      domain: preset.viewDomain || undefined,
      address: preset.viewAddress || undefined,
      limit: 200,
    });
    renderLogs();
  });

  $('btnSavePreset').addEventListener('click', () => {
    const current = presets.find((p) => p.id === selectedPresetId);
    $('presetName').value = current?.name || '';
    $('saveDialog').showModal();
  });

  $('saveDialog').addEventListener('close', () => {
    if ($('saveDialog').returnValue !== 'default') return;
    const name = $('presetName').value.trim();
    if (!name) return;
    const existing = presets.find((p) => p.name === name);
    const preset = {
      id: existing?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      port: Number($('port').value) || 8084,
      captureDomain: $('captureDomain').value,
      captureAddress: $('captureAddress').value,
      viewDomain: $('viewDomain').value,
      viewAddress: $('viewAddress').value,
      updatedAt: new Date().toISOString(),
    };
    presets = existing
      ? presets.map((p) => (p.id === existing.id ? preset : p))
      : [preset, ...presets];
    selectedPresetId = preset.id;
    savePresets();
    renderPresetSelect();
  });

  $('btnDeletePreset').addEventListener('click', () => {
    if (!selectedPresetId) return;
    presets = presets.filter((p) => p.id !== selectedPresetId);
    selectedPresetId = '';
    savePresets();
    renderPresetSelect();
  });

  renderPresetSelect();
  refresh();
})();
