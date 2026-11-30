const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const base = 'http://127.0.0.1:5190';
const warning = 'Para grabar la denuncia, debes marcar «Declaro que la información es verídica».';

(async () => {
  const vite = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '5190', '--strictPort'], {
    cwd: root, env: { ...process.env, VITE_CANAL_API_URL: base }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  vite.stdout.on('data', chunk => { output = (output + chunk).slice(-4000); });
  vite.stderr.on('data', chunk => { output = (output + chunk).slice(-4000); });
  let browser;
  try {
    let ready = false;
    for (let attempt = 0; attempt < 150; attempt++) {
      if (vite.exitCode !== null) throw new Error('Local Vite exited: ' + output);
      try { if ((await fetch(base)).ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    assert.ok(ready, 'Local Vite must start');
    browser = await chromium.launch({ headless: true, ...(process.env.CHROME_EXECUTABLE ? { executablePath: process.env.CHROME_EXECUTABLE } : {}) });
    const results = [];
    for (const width of [1280, 375]) for (const kind of ['GENERAL', 'LEY_KARIN']) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(20000);
      const dialogs = [], errors = [];
      let creates = 0;
      page.on('pageerror', error => errors.push(error.message));
      page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.accept(); });
      await page.route('**/api/**', async route => {
        const request = route.request(), url = new URL(request.url());
        let body;
        if (request.method() === 'GET' && url.pathname.endsWith('/sucursales')) body = [];
        else if (request.method() === 'GET' && url.pathname === '/api/empresas/emp-01') body = { codigo: 'emp-01', nombre: 'Empresa sintética', activa: true, logo: null, banner: null };
        else if (request.method() === 'POST' && url.pathname === '/api/denuncias') {
          creates++;
          assert.match(request.postData(), new RegExp(kind));
          body = { codigo: 'DEN-SYNTHETIC', estado: 'RECIBIDA' };
        } else throw new Error('Unexpected API request: ' + request.method() + ' ' + url.pathname);
        await route.fulfill({ status: request.method() === 'POST' ? 201 : 200, contentType: 'application/json', body: JSON.stringify(body) });
      });
      await page.goto(base + '/canal/emp-01/' + (kind === 'GENERAL' ? 'denuncia' : 'denuncia-ley-karin'));
      await page.getByRole('checkbox').check();
      await page.getByRole('button', { name: 'Continuar al formulario' }).click();
      const button = page.getByRole('button', { name: 'Enviar denuncia', exact: true });
      const truth = page.getByRole('checkbox', { name: 'Declaro que la información es verídica.' });
      await button.click();
      assert.deepEqual(dialogs, [warning]);
      assert.equal(creates, 0, 'An empty form without truth confirmation must not POST');
      await truth.waitFor();
      assert.equal(await truth.evaluate(input => input === document.activeElement), true);
      await truth.check();
      assert.equal(await page.getByRole('alert').count(), 0, 'Checking the declaration clears its warning');
      await page.getByRole('combobox').nth(0).selectOption('TRABAJADOR');
      await page.getByRole('combobox').nth(1).selectOption({ index: 1 });
      await page.getByLabel('Descripción detallada *', { exact: true }).fill('Descripción completamente sintética para comprobar la declaración de veracidad.');
      if (kind === 'LEY_KARIN') {
        await page.getByLabel('Nombre completo', { exact: true }).fill('Persona sintética');
        await page.getByLabel('Correo electrónico', { exact: true }).fill('synthetic@example.invalid');
        await page.getByLabel('Teléfono', { exact: true }).fill('000000000');
      }
      await page.locator('#passwordSeguimiento').fill('synthetic-truth-password');
      await button.click();
      assert.equal(creates, 0, 'CAPTCHA remains required');
      assert.equal(dialogs.length, 1);
      assert.match(await page.getByRole('alert').innerText(), /Completa la verificación de seguridad/);
      const numbers = await page.locator('span.font-mono').allTextContents();
      await page.getByPlaceholder('Ingresa el resultado').fill(String(numbers.map(Number).reduce((a, b) => a + b, 0)));
      await truth.uncheck();
      await page.locator('#passwordSeguimiento').press('Enter');
      assert.deepEqual(dialogs, [warning, warning]);
      assert.equal(creates, 0, 'Keyboard submission without truth confirmation must not POST');
      await truth.check();
      await button.click();
      await page.getByRole('heading', { name: 'Denuncia enviada correctamente' }).waitFor();
      assert.equal(creates, 1, 'Exactly one synthetic POST is allowed after confirmation');
      assert.deepEqual(errors, []);
      results.push({ width, kind, popupOnClick: true, popupOnEnter: true, focusReturned: true, otherValidationPreserved: true, syntheticPosts: creates });
      await context.close();
    }
    console.log(JSON.stringify({ passed: true, results, productionWrites: 0 }));
  } finally {
    if (browser) await browser.close();
    vite.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
