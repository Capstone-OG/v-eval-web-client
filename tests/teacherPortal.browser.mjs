import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Run against a local Vite server. Uses an isolated browser profile and mocked API;
// never reads the user's browser session or sends requests to the backend.
const baseUrl = process.env.TEACHER_SMOKE_URL || 'http://127.0.0.1:5173';
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = await mkdtemp(path.join(tmpdir(), 'veval-teacher-smoke-'));
const child = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let socket;
try {
  let port;
  for (let i = 0; i < 100; i++) {
    try { port = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break; } catch { await pause(100); }
  }
  assert.ok(port, 'Chrome did not start');
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(pages.find((page) => page.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  let sequence = 0;
  const pending = new Map();
  let exceptions = [];
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(String(data));
    if (message.id) {
      const callback = pending.get(message.id); pending.delete(message.id);
      if (message.error) callback?.reject(new Error(JSON.stringify(message.error))); else callback?.resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const user = { userId: '11111111-1111-4111-8111-111111111111', id: '11111111-1111-4111-8111-111111111111', fullName: 'Giáo viên kiểm thử', email: 'teacher-smoke@example.test', roles: ['TEACHER'], campusId: '22222222-2222-4222-8222-222222222222' };
    localStorage.clear(); sessionStorage.clear();
    localStorage.setItem('veval_access_token', 'isolated-browser-smoke');
    localStorage.setItem('veval_user_profile', JSON.stringify(user));
    sessionStorage.setItem('veval_active_tab_teacher_' + user.userId, new URL(location.href).searchParams.get('smokeTab') || 'dashboard');
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input, options) => {
      const url = new URL(typeof input === 'string' ? input : input.url, location.href);
      if (url.pathname.startsWith('/api/')) {
        const method = options?.method || (typeof input === 'object' ? input.method : 'GET') || 'GET';
        if (method !== 'GET') throw new Error('Smoke test blocked mutation: ' + method + ' ' + url.pathname);
        const payload = /users\\/me$/.test(url.pathname) ? user : [];
        return new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return originalFetch(input, options);
    };
  ` });
  const tabs = ['dashboard', 'roadmap_approval', 'schedule', 'history', 'roadmap', 'textbook-standard', 'exam-bank', 'ai_moderation', 'settings', 'teacher_heatmap', 'proctoring', 'analytics', 'textbook-ingest', 'textbook-studio', 'exam-ingest', 'exam-studio'];
  for (const tab of tabs) {
    exceptions = [];
    await send('Page.navigate', { url: `${baseUrl}/?smokeTab=${encodeURIComponent(tab)}` });
    let body = '';
    for (let attempt = 0; attempt < 80; attempt++) {
      await pause(250);
      try { body = await evaluate('document.body.innerText'); } catch { continue; }
      if (body.includes('Error Catcher') || (body.includes('Giảng viên Cơ sở') && !body.includes('Đang tải trang'))) break;
    }
    await pause(500);
    body = await evaluate('document.body.innerText');
    assert.doesNotMatch(body, /Error Catcher|Element type is invalid|ReferenceError|is not defined/, tab);
    assert.deepEqual(exceptions, [], `${tab}: runtime exceptions`);
    const actualTab = await evaluate("sessionStorage.getItem('veval_active_tab_teacher_11111111-1111-4111-8111-111111111111')");
    assert.equal(actualTab, tab, `${tab} silently falls back to another page`);
    assert.ok(body.includes('Giảng viên Cơ sở'), `${tab}: teacher portal did not mount: ${body.slice(0, 1200)}`);
    console.log('PASS ' + tab);
  }
  const menuChecks = [
    ['Duyệt lộ trình học sinh', 'roadmap_approval'],
    ['Khung chương trình', 'roadmap'],
    ['Lịch sử làm bài', 'history'],
    ['Thời khóa biểu & Điểm danh', 'schedule'],
    ['Sách giáo khoa (SGK)', 'textbook-standard'],
    ['Kho đề thi đã xuất bản', 'exam-bank'],
    ['Kiểm duyệt gia sư AI', 'ai_moderation'],
    ['Lớp học & Tiến độ', 'dashboard'],
  ];
  for (const [label, tab] of menuChecks) {
    exceptions = [];
    const found = await evaluate(`(() => {
      const buttons = [...document.querySelectorAll('aside button')];
      const button = buttons.find((item) => (item.innerText + ' ' + item.title).toLocaleLowerCase().includes(${JSON.stringify(label.toLocaleLowerCase())}));
      button?.click(); return Boolean(button);
    })()`);
    assert.ok(found, 'Sidebar item missing: ' + label);
    await pause(800);
    const body = await evaluate('document.body.innerText');
    assert.doesNotMatch(body, /Error Catcher|Element type is invalid|ReferenceError|is not defined/, label);
    assert.deepEqual(exceptions, [], label);
    assert.equal(await evaluate("sessionStorage.getItem('veval_active_tab_teacher_11111111-1111-4111-8111-111111111111')"), tab, label);
    console.log('PASS menu click: ' + tab);
  }
  await send('Browser.close');
} finally {
  socket?.close();
  child.kill();
  await pause(300);
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
