(function () {
  const vscode = acquireVsCodeApi();

  const $ = (id) => document.getElementById(id);

  let msgId = 0;
  const pending = new Map();

  const PRESETS = [
    { label: '15天', days: 15 },
    { label: '30天', days: 30 },
    { label: '45天', days: 45 },
    { label: '6个月', months: 6 },
    { label: '12个月', months: 12 },
    { label: '18个月', months: 18 },
    { label: '3岁', years: 3 },
    { label: '6岁', years: 6 },
    { label: '9岁', years: 9 },
    { label: '18岁', years: 18 },
    { label: '25岁', years: 25 },
    { label: '30岁', years: 30 },
    { label: '40岁', years: 40 },
    { label: '50岁', years: 50 },
    { label: '60岁', years: 60 },
    { label: '70岁', years: 70 },
    { label: '80岁', years: 80 },
    { label: '90岁', years: 90 },
    { label: '100岁', years: 100 },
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

  function formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return { year: y, month: m, day: d };
  }

  function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() - days);
    return d;
  }

  function addMonths(date, months) {
    const d = new Date(date);
    d.setMonth(d.getMonth() - months);
    return d;
  }

  function addYears(date, years) {
    const d = new Date(date);
    d.setFullYear(d.getFullYear() - years);
    d.setDate(d.getDate() - 1);
    return d;
  }

  function showStatus(ok, text) {
    const bar = $('statusBar');
    bar.classList.remove('hidden', 'ok', 'fail');
    bar.classList.add(ok ? 'ok' : 'fail');
    bar.textContent = text;
  }

  async function copyText(text) {
    await navigator.clipboard.writeText(text);
    showStatus(true, '已复制至粘贴板');
  }

  function renderGroup(title, list) {
    if (!list || !list.length) return '';
    const rows = list
      .map(
        (item) => `
      <tr>
        <td style="width:120px">
          <button type="button" class="link-btn copy-btn" data-copy="${escapeAttr(item.name)}">${escapeHtml(item.name)}</button>
        </td>
        <td style="width:200px">
          <button type="button" class="link-btn copy-btn" data-copy="${escapeAttr(item.certNo)}">${escapeHtml(item.certNo)}</button>
        </td>
      </tr>`
      )
      .join('');
    return `
      <div class="member-group">
        <div class="member-group-title">${escapeHtml(title)}</div>
        <table class="member-table"><tbody>${rows}</tbody></table>
      </div>`;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(s) {
    return String(s).replace(/"/g, '&quot;');
  }

  function renderData(data) {
    const main = $('main');
    if (!data) {
      main.innerHTML = '<div class="empty">暂无数据</div>';
      return;
    }
    main.innerHTML =
      renderGroup('男性', data.selfMale) + renderGroup('女性', data.selfFeMale);

    main.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy));
    });
  }

  async function generate() {
    const dateStr = $('birthDate').value;
    if (!dateStr) {
      showStatus(false, '请选择日期');
      return;
    }
    try {
      const data = await invoke('generate', parseDate(dateStr));
      renderData(data);
    } catch (e) {
      showStatus(false, e.message);
    }
  }

  function setDateFromPreset(preset) {
    const now = new Date();
    let d;
    if (preset.days) d = addDays(now, preset.days);
    else if (preset.months) d = addMonths(now, preset.months);
    else if (preset.years) d = addYears(now, preset.years);
    else return;
    $('birthDate').value = formatDate(d);
    const age = Math.floor((now - d) / (365.25 * 24 * 3600 * 1000));
    $('ageInput').value = age > 0 ? age : '';
    generate();
  }

  function initPresets() {
    const container = $('presets');
    for (const p of PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = p.label;
      btn.addEventListener('click', () => setDateFromPreset(p));
      container.appendChild(btn);
    }
  }

  function initDefaultDate() {
    const d = addYears(new Date(), 25);
    $('birthDate').value = formatDate(d);
    $('ageInput').value = 25;
  }

  $('birthDate').addEventListener('change', () => {
    const d = new Date($('birthDate').value);
    const now = new Date();
    const age = Math.floor((now - d) / (365.25 * 24 * 3600 * 1000));
    $('ageInput').value = age > 0 ? age : '';
    generate();
  });

  $('ageInput').addEventListener('change', () => {
    const age = Number($('ageInput').value);
    if (!age && age !== 0) return;
    const d = addYears(new Date(), age);
    $('birthDate').value = formatDate(d);
    generate();
  });

  $('btnGen').addEventListener('click', generate);

  async function init() {
    initPresets();
    initDefaultDate();
    await generate();
  }

  init().catch((e) => showStatus(false, e.message));
})();
