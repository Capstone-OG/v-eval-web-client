import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Run against a local Vite server. Uses an isolated browser profile and mocked API;
// never reads the user's browser session or sends requests to the backend.
const baseUrl = process.env.ERROR_SMOKE_URL || 'http://127.0.0.1:5179';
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
    const user = { userId: '11111111-1111-4111-8111-111111111111', fullName: 'Gi?o vi?n ki?m th?', email: 'error-smoke@example.test', roles: ['TEACHER'] };
    localStorage.setItem('veval_access_token', 'isolated-browser-smoke');
    localStorage.setItem('veval_user_profile', JSON.stringify(user));
    const tabKey = 'veval_active_tab_teacher_' + user.userId;
    if (!sessionStorage.getItem(tabKey)) sessionStorage.setItem(tabKey, 'schedule');
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input, options) => {
      const url = new URL(typeof input === 'string' ? input : input.url, location.href);
      if (url.pathname.startsWith('/api/')) {
        const method = options?.method || 'GET';
        if (method !== 'GET') throw new Error('Smoke test blocked mutation');
        return new Response(JSON.stringify(/users\\/me$/.test(url.pathname) ? user : []), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return originalFetch(input, options);
    };
  ` });
  const waitFor = async (expression) => {
    for (let i = 0; i < 100; i++) {
      await pause(200);
      try { if (await evaluate(expression)) return; } catch {}
    }
    throw new Error('Timed out waiting for ' + expression);
  };
  await send('Page.navigate', { url: baseUrl });
  await waitFor("Boolean(document.querySelector('header'))");
  await evaluate("window.dispatchEvent(new CustomEvent('vite:preloadError', { cancelable: true }))");
  await waitFor("Boolean(document.querySelector('.app-error-reload'))");
  assert.doesNotMatch(await evaluate('document.body.innerText'), /Error Catcher|TypeError|stack/);
  const desktop = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(path.join(tmpdir(), 'veval-error-page-desktop.png'), Buffer.from(desktop.data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Mobile overflow');
  const mobile = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(path.join(tmpdir(), 'veval-error-page-mobile.png'), Buffer.from(mobile.data, 'base64'));
  await evaluate("document.querySelector('.app-error-reload').click()");
  await waitFor("Boolean(document.querySelector('header')) && !document.querySelector('.app-error-reload')");
  assert.equal(await evaluate("sessionStorage.getItem('veval_active_tab_teacher_11111111-1111-4111-8111-111111111111')"), 'schedule');
  assert.ok(await evaluate("Boolean(localStorage.getItem('veval_access_token'))"));
  console.log('PASS preload error, desktop/mobile layout, refresh retains tab and authentication');
  await evaluate("setTimeout(() => { throw new Error('Isolated test click failure'); }, 0)");
  await waitFor("Boolean(document.querySelector('.app-error-reload'))");
  console.log('PASS uncaught event handler error');
  await evaluate("document.querySelector('.app-error-reload').click()");
  await waitFor("Boolean(document.querySelector('header')) && !document.querySelector('.app-error-reload')");
  await evaluate("setTimeout(() => { Promise.reject(new Error('Isolated test asynchronous failure')); }, 0)");
  await waitFor("Boolean(document.querySelector('.app-error-reload'))");
  console.log('PASS unhandled asynchronous error');
  await evaluate("document.querySelector('.app-error-reload').click()");
  await waitFor("Boolean(document.querySelector('header')) && !document.querySelector('.app-error-reload')");
  await evaluate(`(async () => {
    const { default: React } = await import('/node_modules/.vite/deps/react.js');
    const { default: ReactDOM } = await import('/node_modules/.vite/deps/react-dom_client.js');
    const { default: Boundary } = await import('/src/components/common/AppErrorBoundary.jsx');
    const host = document.createElement('div'); document.body.append(host);
    const Crash = () => { throw new Error('Isolated render failure'); };
    ReactDOM.createRoot(host).render(React.createElement(Boundary, null, React.createElement(Crash)));
  })()`);
  await waitFor("Boolean(document.querySelector('.app-error-reload'))");
  console.log('PASS React render error');
  await send('Browser.close');
} finally {
  socket?.close();
  child.kill();
  await pause(300);
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
