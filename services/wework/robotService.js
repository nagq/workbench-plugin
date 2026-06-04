const WEBHOOK_BASE = 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=';

const ROBOTS = [
  {
    key: '21117d2f-d063-4fab-8fd4-0918e00bfafc',
    name: '服务销售机器人发布',
  },
  {
    key: 'd0c74672-9b6f-42a2-a663-5ce1caa57452',
    name: '服务销售机器人发布（测试）',
  },
];

function listRobots() {
  return ROBOTS.map(({ key, name }) => ({ key, name }));
}

function getRobotByKey(key) {
  return ROBOTS.find((item) => item.key === key) || null;
}

async function sendMarkdownV2(key, content) {
  const robot = getRobotByKey(key);
  if (!robot) {
    return { ok: false, error: '未找到对应的企业微信机器人' };
  }

  const text = String(content ?? '').trim();
  if (!text) {
    return { ok: false, error: '消息内容不能为空' };
  }

  const url = `${WEBHOOK_BASE}${encodeURIComponent(key)}`;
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

module.exports = { listRobots, sendMarkdownV2 };
