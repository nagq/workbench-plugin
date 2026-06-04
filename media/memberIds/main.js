(function () {
  const vscode = acquireVsCodeApi();

  const $ = (id) => document.getElementById(id);

  let msgId = 0;
  const pending = new Map();
  let data = null;
  let holder = null;
  let insured = [];
  let phone = '';

  const GROUPS = [
    { key: 'self', title: '本人', isSelf: true },
    { key: 'spouse', title: '配偶' },
    { key: 'father', title: '父亲' },
    { key: 'mother', title: '母亲' },
    { key: 'son', title: '儿子' },
    { key: 'daughter', title: '女儿' },
    { key: 'old', title: '高龄' },
    { key: 'days30', title: '不满30天' },
  ];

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
  });

  function showStatus(ok, text) {
    const bar = $('statusBar');
    bar.classList.remove('hidden', 'ok', 'fail');
    bar.classList.add(ok ? 'ok' : 'fail');
    bar.textContent = text;
  }

  function itemKey(item) {
    return item.certNo || '';
  }

  function isSameItem(a, b) {
    return a && b && itemKey(a) === itemKey(b);
  }

  function escapeHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(s) {
    return String(s ?? '').replace(/"/g, '&quot;');
  }

  async function copyText(text) {
    await navigator.clipboard.writeText(text);
    showStatus(true, '已复制至粘贴板');
  }

  function render() {
    const main = $('main');
    if (!data) {
      main.innerHTML = '<div class="empty">点击「生成」创建家人身份证数据</div>';
      return;
    }

    const html = GROUPS.map(({ key, title, isSelf }) => {
      const list = data[key] || [];
      if (!list.length) return '';
      const rows = list
        .map((item) => {
          const k = itemKey(item);
          const isHolder = isSameItem(holder, item);
          const isInsured = insured.some((i) => itemKey(i) === k);
          const showInsured = !isSelf || isHolder;
          return `
        <tr data-key="${escapeAttr(k)}">
          <td style="width:80px">
            <button type="button" class="link-btn copy-btn" data-copy="${escapeAttr(item.name)}">${escapeHtml(item.name)}</button>
          </td>
          <td style="width:40px">${item.age}岁</td>
          <td style="width:180px">
            <button type="button" class="link-btn copy-btn" data-copy="${escapeAttr(item.certNo)}">${escapeHtml(item.certNo)}</button>
          </td>
          <td style="width:230px">
            <div class="member-actions">
              ${isSelf ? `<label><input type="radio" name="holder" value="${escapeAttr(k)}" ${isHolder ? 'checked' : ''} /> 投保人</label>` : ''}
              ${showInsured ? `<label><input type="checkbox" class="insured-cb" value="${escapeAttr(k)}" ${isInsured ? 'checked' : ''} /> 被保人</label>` : ''}
            </div>
          </td>
        </tr>`;
        })
        .join('');
      return `
        <div class="member-group" data-group="${escapeAttr(key)}">
          <div class="member-group-title">${escapeHtml(title)}</div>
          <table class="member-table"><tbody>${rows}</tbody></table>
        </div>`;
    }).join('');

    main.innerHTML = html;

    main.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy));
    });

    main.querySelectorAll('input[name="holder"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const k = radio.value;
        holder = findItem(k);
        if (holder && holder.relation === 'self') {
          insured = insured.filter(
            (i) => i.relation !== 'self' || itemKey(i) === k
          );
        }
        render();
      });
    });

    main.querySelectorAll('.insured-cb').forEach((cb) => {
      cb.addEventListener('change', () => {
        const k = cb.value;
        const item = findItem(k);
        if (!item) return;
        if (cb.checked) {
          if (!insured.some((i) => itemKey(i) === k)) insured.push(item);
        } else {
          insured = insured.filter((i) => itemKey(i) !== k);
        }
      });
    });
  }

  function findItem(key) {
    for (const { key: groupKey } of GROUPS) {
      const list = data[groupKey] || [];
      const found = list.find((i) => itemKey(i) === key);
      if (found) return found;
    }
    return null;
  }

  async function copyCode(command) {
    if (!holder && insured.length === 0) {
      showStatus(false, '投被保人信息为空');
      return;
    }
    try {
      const code = await invoke(command, { holder, insured, phone });
      await copyText(code);
    } catch (e) {
      showStatus(false, e.message);
    }
  }

  async function generate() {
    try {
      data = await invoke('generate');
      holder = undefined;
      insured = [];
      render();
    } catch (e) {
      showStatus(false, e.message);
    }
  }

  $('btnGen').addEventListener('click', generate);

  $('btnCopyCode1').addEventListener('click', () => copyCode('genCode'));
  $('btnCopyCode2').addEventListener('click', () => copyCode('genCode2'));
  $('btnCopyCode3').addEventListener('click', () => copyCode('genCode3'));

  $('phoneInput').addEventListener('change', async (e) => {
    phone = e.target.value.trim();
    await invoke('setPhone', { phone });
  });

  async function init() {
    phone = (await invoke('getPhone')) || '';
    $('phoneInput').value = phone;
    await generate();
  }

  init().catch((e) => showStatus(false, e.message));
})();
