const WEBHOOK_BASE = 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=';

async function sendMarkdownV2(key, content) {
  const robotKey = String(key ?? '').trim();
  const text = String(content ?? '').trim();
  if (!robotKey) {
    return { ok: false, error: '未选择企业微信机器人' };
  }
  if (!text) {
    return { ok: false, error: '消息内容不能为空' };
  }

  const url = `${WEBHOOK_BASE}${encodeURIComponent(robotKey)}`;
  const body = {
    msgtype: 'markdown_v2',
    markdown_v2: { content: text },
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
    });

    const result = await response.json();
    if (result.errcode === 0) {
      return { ok: true, response: result };
    }

    return {
      ok: false,
      error: result.errmsg || '发送失败',
      errcode: result.errcode,
      response: result,
    };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
}

module.exports = { sendMarkdownV2 };
