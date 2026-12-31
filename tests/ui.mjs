// Uso: node tests/ui.mjs saida_dir tela...   (precisa de tests/serve.mjs em 8123)
import { createRequire } from 'module'; const { chromium } = createRequire('/tmp/npm/')('playwright-core');
const [, , dir, ...telas] = process.argv, b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
for (const t of telas) {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  p.on('console', m => m.type() === 'error' && console.log(t, m.text())); p.on('pageerror', e => console.log(t, 'ERR', e.stack));
  await p.goto('http://127.0.0.1:8123/tests/ui.html?t=' + t); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 90000 }).catch(e => console.log(t, e.message));
  await p.screenshot({ path: `${dir}/ui_${t}.png` }); await p.close();
}
await b.close();
