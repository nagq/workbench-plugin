(function () {
  const vscode = acquireVsCodeApi();
  const LEGACY_PRESETS_KEY = 'workbench-plugin:proxy-config-presets';

  const $ = (id) => document.getElementById(id);

  let msgId = 0;
  const pending = new Map();
  let status = { running: false };
  let logs = [];
  let presets = [];
  let selectedPresetId = '';
  let toastTimer = null;

  function readLegacyPresets() {
    try {
      const raw = vscode.getState()?.presets;
      if (raw?.length) return raw;
      const stored = localStorage.getItem(LEGACY_PRESETS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  function clearLegacyPresets() {
    try {
      localStorage.removeItem(LEGACY_PRESETS_KEY);
      const state = vscode.getState() || {};
      if (state.presets) {
        const { presets: _removed, ...rest } = state;
        vscode.setState(rest);
      }
    } catch {
      /* ignore */
    }
  }

  async function loadPresetsFromHost() {
    const legacy = readLegacyPresets();
    if (legacy.length) {
      const res = await invoke('migratePresets', { presets: legacy });
      if (res.migrated) {
        clearLegacyPresets();
        showToast('已迁移旧配置到用户 settings');
      }
      presets = res.presets || [];
      return;
    }
    presets = await invoke('listPresets');
  }

  function invoke(command, payload) {
    const id = String(++msgId);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!pending.has(id)) return;
        pending.delete(id);
        reject(new Error('请求超时，请查看扩展宿主日志'));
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
    if (msg.type === 'log' && msg.entry) onLog(msg.entry);
    if (msg.type === 'stats' && msg.stats) onStats(msg.stats);
    if (msg.type === 'presetsChanged') {
      presets = msg.presets || [];
      if (selectedPresetId && !presets.some((p) => p.id === selectedPresetId)) {
        selectedPresetId = '';
      }
      renderPresetSelect();
    }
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
    if (!code) return 'err';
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

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function updateApplyFilterLabel() {
    $('btnApplyFilter').textContent = status.running ? '应用抓包过滤' : '保存过滤条件';
  }

  function setBusy(ids, busy) {
    for (const id of ids) {
      const el = $(id);
      if (!el) continue;
      el.disabled = busy;
      el.classList.toggle('is-loading', busy);
    }
  }

  function showToast(text, isOk = true) {
    const el = $('toast');
    if (!el) return;
    el.textContent = text;
    el.className = `toast show ${isOk ? 'ok' : 'err'}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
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

  function renderStatus() {
    const bar = $('statusBar');
    const errBar = $('errorBar');
    if (errBar) errBar.classList.add('hidden');
    bar.classList.remove('ok');

    updateApplyFilterLabel();

    if (!status.running) {
      bar.classList.add('hidden');
      $('btnStart').disabled = false;
      $('btnStop').disabled = true;
      $('port').disabled = false;
      $('logHint').textContent = '启动代理后显示抓包记录';
      return;
    }

    bar.classList.remove('hidden');
    $('btnStart').disabled = true;
    $('btnStop').disabled = false;
    $('port').disabled = true;
    $('logHint').textContent = '等待匹配流量…';

    const lanList = (status.lanAddresses || []).map((ip) => `${ip}:${status.port}`);
    const lan = lanList.join('、');
    const firstLan = lanList[0] || '';
    let html = `运行中 · 已处理 ${status.requestCount} 请求 · 已记录 ${status.savedCount} 条`;
    if (lan) {
      html += `<br/>手机代理：${lan}`;
      if (firstLan) {
        html += ` <button type="button" class="link-btn" data-copy="${escapeHtml(firstLan)}">复制</button>`;
      }
    }
    if (status.certUrl) {
      html += `<br/>证书安装：<button type="button" class="link-btn" data-open="${escapeHtml(status.certUrl)}">打开证书页</button>`;
    }
    if (status.certSource === 'workbench') {
      html += `<br/><span class="cert-hint">已复用 workbench 桌面端证书</span>`;
    } else if (status.certSource === 'extension') {
      html += `<br/><span class="cert-hint">使用扩展独立证书，需安装并信任 ca.pem</span>`;
    }
    bar.innerHTML = html;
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
    $('logCount').textContent = String(logs.length);

    if (!logs.length) {
      list.innerHTML = `<div class="empty">${
        status.running ? '等待抓包流量…' : '启动代理后，匹配的请求将显示在这里'
      }</div>`;
      return;
    }

    list.innerHTML = logs
      .map((log) => {
        const tagCls = statusTagClass(log.statusCode);
        const codeLabel = log.statusCode || 'ERR';
        return `<details class="log-item">
          <summary>
            <span>${formatTime(log.time)}</span>
            <span class="tag">#${log.seq}</span>
            <span class="tag ${tagCls}">${codeLabel}</span>
            <strong>${escapeHtml(log.method)}</strong>
            <span class="log-path">${escapeHtml(log.hostname + log.path)}</span>
          </summary>
          <div class="body">
            <div class="url-row">
              <span class="url">${escapeHtml(log.url)}</span>
              <button type="button" class="link-btn" data-copy="${escapeHtml(log.url)}">复制 URL</button>
            </div>
            <details><summary>Request Headers</summary><pre>${escapeHtml(JSON.stringify(log.requestHeaders, null, 2))}</pre></details>
            <details><summary>Request Body</summary><pre>${escapeHtml(formatBody(log.requestBody))}</pre></details>
            <details><summary>Response Headers</summary><pre>${escapeHtml(JSON.stringify(log.responseHeaders, null, 2))}</pre></details>
            <details><summary>Response Body</summary><pre>${escapeHtml(formatBody(log.responseBody))}</pre></details>
          </div>
        </details>`;
      })
      .join('');
  }

  async function refresh() {
    setBusy(['btnRefresh'], true);
    try {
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
    } catch (e) {
      showError(e.message);
    } finally {
      setBusy(['btnRefresh'], false);
    }
  }

  document.body.addEventListener('click', async (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    const openUrl = t.getAttribute('data-open');
    const copyText = t.getAttribute('data-copy');
    if (openUrl) {
      e.preventDefault();
      try {
        await invoke('openExternal', { url: openUrl });
      } catch (err) {
        showError((err && err.message) || '无法打开链接');
      }
      return;
    }
    if (copyText) {
      e.preventDefault();
      try {
        await invoke('copyText', { text: copyText });
        showToast('已复制');
      } catch (err) {
        showError((err && err.message) || '复制失败');
      }
    }
  });

  $('btnStart').addEventListener('click', async () => {
    showError('');
    const btn = $('btnStart');
    const prevText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '启动中…';
    try {
      const res = await invoke('start', {
        port: Number($('port').value) || 8084,
        domainKeywords: $('captureDomain').value,
        addressKeywords: $('captureAddress').value,
      });
      if (res.error) {
        showError(res.error);
        const st = await invoke('status');
        status = { ...st, running: false, error: res.error };
        showToast(res.error, false);
      } else {
        status = res;
        showToast(`代理已启动，端口 ${res.port}`);
      }
      renderStatus();
    } catch (e) {
      showError(e.message);
      showToast(e.message, false);
    } finally {
      btn.textContent = prevText;
      if (!status.running) btn.disabled = false;
    }
  });

  $('btnStop').addEventListener('click', async () => {
    showError('');
    const btn = $('btnStop');
    const prev = btn.textContent;
    btn.disabled = true;
    btn.textContent = '停止中…';
    try {
      const res = await invoke('stop');
      if (res.error || res.ok === false) {
        showError(res.error || '停止失败');
        showToast(res.error || '停止失败', false);
      } else {
        showToast('代理已停止');
      }
    } catch (e) {
      showError(e.message);
    } finally {
      btn.textContent = prev;
      await refresh();
    }
  });

  $('btnRefresh').addEventListener('click', refresh);

  $('btnClear').addEventListener('click', async () => {
    setBusy(['btnClear'], true);
    try {
      await invoke('clearLogs');
      logs = [];
      await refresh();
      showToast('日志已清空');
    } finally {
      setBusy(['btnClear'], false);
    }
  });

  $('btnApplyFilter').addEventListener('click', async () => {
    setBusy(['btnApplyFilter'], true);
    try {
      await invoke('updateFilter', {
        domainKeywords: $('captureDomain').value,
        addressKeywords: $('captureAddress').value,
      });
      await refresh();
      showToast(status.running ? '抓包过滤已更新' : '过滤条件已保存，启动后生效');
    } finally {
      setBusy(['btnApplyFilter'], false);
    }
  });

  $('btnFilterLogs').addEventListener('click', refresh);

  for (const id of ['viewDomain', 'viewAddress']) {
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') refresh();
    });
  }

  for (const id of ['captureDomain', 'captureAddress']) {
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('btnApplyFilter').click();
    });
  }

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
    showToast(`已加载「${preset.name}」`);
  });

  $('btnSavePreset').addEventListener('click', () => {
    const current = presets.find((p) => p.id === selectedPresetId);
    $('presetName').value = current?.name || '';
    $('saveDialog').showModal();
    $('presetName').focus();
  });

  $('saveDialog').addEventListener('close', async () => {
    if ($('saveDialog').returnValue !== 'default') return;
    const name = $('presetName').value.trim();
    if (!name) {
      showToast('请输入配置名称', false);
      return;
    }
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
    try {
      presets = await invoke('savePreset', { preset });
      selectedPresetId = preset.id;
      if (existing && presets.length) {
        const saved = presets.find((p) => p.name === name);
        if (saved) selectedPresetId = saved.id;
      }
      renderPresetSelect();
      showToast(existing ? `已更新「${name}」` : `已保存「${name}」`);
    } catch (e) {
      showToast(e.message, false);
    }
  });

  $('btnDeletePreset').addEventListener('click', async () => {
    if (!selectedPresetId) return;
    const target = presets.find((p) => p.id === selectedPresetId);
    try {
      presets = await invoke('deletePreset', { id: selectedPresetId });
      selectedPresetId = '';
      renderPresetSelect();
      showToast(`已删除「${target?.name || ''}」`);
    } catch (e) {
      showToast(e.message, false);
    }
  });

  async function init() {
    try {
      await loadPresetsFromHost();
      renderPresetSelect();
      await refresh();
    } catch (e) {
      showError(e.message);
    }
  }

  init();
})();
