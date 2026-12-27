// Test both built locales without opening a port or sending data to a remote service.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const dist = new URL('../site/dist/', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  for (const [path, width] of [['/', 1440], ['/id/', 375]]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async text => { window.copiedSnippet = text; } },
      });
    });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://site.invalid') return route.abort();
      const file = new URL('.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''), dist);
      assert.ok(file.href.startsWith(dist.href));
      return route.fulfill({ path: fileURLToPath(file) });
    });
    await page.goto('https://site.invalid' + path);
    await page.waitForSelector('astro-island:not([ssr]) #directory');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    assert.equal(await page.locator('.trace-still').filter({ visible: true }).count(), 4);
    assert.equal(await page.locator('.trace-packet').filter({ visible: true }).count(), 0);
    assert.equal(await page.locator('.trace-dashes').first().evaluate(el => getComputedStyle(el).animationName), 'none');
    const tab = name => page.getByRole('tab', { name });
    const button = name => page.getByRole('button', { name });
    const search = page.locator('#dirSearch');
    await page.keyboard.press('/');
    assert.equal(await search.evaluate(el => document.activeElement === el), true);
    await button('Filter').click();
    await page.getByRole('menuitemradio', { name: 'Core Clinical' }).click();
    await search.fill('BillingStatus');
    assert.equal(await page.locator('#directory button[aria-haspopup=dialog]').count(), 0);
    await button('Core Clinical').first().click();
    await page.getByRole('menuitemradio').first().click();
    await button(/^BillingStatus/).click();
    await button(/Open in validator|Buka di validator/).click();
    await page.waitForURL('**/#validator');
    assert.equal(await page.inputValue('#valType'), 'BillingStatus');
    await button('Raw JSON').click();
    const valid = async () => JSON.parse(await page.textContent('#valRaw')).valid;
    assert.equal(await valid(), true);
    await page.fill('#valInput', '{');
    await page.click('#valRun');
    assert.equal(await valid(), false);
    await button(/Load example|Muat contoh/).click();
    await page.getByRole('menuitemradio', { name: /Immunization/ }).click();
    await button('Raw JSON').click();
    assert.equal(await valid(), true);
    await tab(/Resources/).focus();
    await page.keyboard.press('ArrowRight');
    await page.getByRole('tab', { name: /Playbooks/, selected: true }).waitFor();
    await search.fill('birth_registration');
    const row = button(/Data Kelahiran/);
    await row.click();
    const dialog = page.getByRole('dialog');
    assert.match(await dialog.innerText(), /DocumentReference/);
    assert.match(await dialog.innerText(), /Task/);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForSelector('#directory button[aria-haspopup=dialog]:focus');
    assert.ok(await row.evaluate(el => el === document.activeElement));
    await tab(/Tools/).click();
    await button(/Next page|Halaman berikutnya/).click();
    await button(/satusehat_sandbox_write/).click();
    await button(/Close|Tutup/).click();
    await page.locator('main a[href="#install"]').click();
    const setupTab=page.getByRole('tab',{name:path==='/'?'AI prompt':'Prompt AI',selected:true});
    await setupTab.waitFor();
    const prompt=await page.locator('#install pre').innerText();
    assert.ok(prompt.includes('https://satusehat-mcp.ignitrondev.space/llms.txt'));
    assert.ok(prompt.includes('https://satusehat-mcp.ignitrondev.space'+path+'docs/'));
    assert.ok(prompt.includes('https://satusehat-mcp.ignitrondev.space/mcp'));
    assert.ok(prompt.includes('satusehat_get_resource_spec'));
    assert.ok(/synthetic data only|data sintetis/i.test(prompt));
    assert.equal(await page.locator('#install pre').evaluate(el=>getComputedStyle(el).whiteSpace),'pre-wrap');
    await page.locator('#install').getByRole('button',{name:/^(Copy|Salin)$/}).click();
    assert.equal(await page.evaluate(()=>window.copiedSnippet),prompt);
    await tab('Cursor').click();
    const cursor = JSON.parse(await page.locator('#install pre').innerText());
    assert.equal(cursor.mcpServers.satusehat.url, 'https://satusehat-mcp.ignitrondev.space/mcp');
    await button(/^(Copy|Salin)$/).click();
    assert.deepEqual(JSON.parse(await page.evaluate(() => window.copiedSnippet)), cursor);
    if (width < 768) {
      await button('Menu').click();
      await page.locator('nav a[href="#validator"]').click();
      assert.equal(await button('Menu').getAttribute('aria-expanded'), 'false');
    }
    await button(/Toggle theme|Ubah tema/).click();
    assert.equal(await page.locator('html').getAttribute('class'), 'dark');
    await button(/Language|Bahasa/).click();
    await page.getByRole('menuitemradio', { name: path === '/' ? 'Indonesia' : 'English' }).click();
    await page.waitForSelector(path === '/' ? 'html[lang=id]' : 'html[lang=en]');
    assert.equal(await page.locator('html').getAttribute('class'), 'dark');
    const base = path === '/' ? '/id/docs/' : '/docs/';
    await page.waitForSelector('astro-island:not([ssr]) header');
    if (width < 768) await button('Menu').click();
    await page.locator('header nav a[href="' + base + '"]').click();
    await page.waitForURL('https://site.invalid' + base);
    await page.getByRole('tab',{name:path==='/'?'Prompt AI':'AI prompt',selected:true}).waitFor();
    assert.ok((await page.locator('#install pre').innerText()).includes('https://satusehat-mcp.ignitrondev.space'+base));
    await tab('VS Code').click();
    assert.equal(JSON.parse(await page.locator('#install pre').innerText()).servers.satusehat.type, 'http');
    await page.locator('article a[href$="#outpatient"]').click();
    await page.waitForSelector('#outpatient[open]');
    assert.equal(await page.locator('[data-flow]').count(), 48);
    await page.locator('footer a[href$="/architecture/"]').click();
    await page.locator('article a[href$="#Encounter"]').first().click();
    await page.waitForSelector('#Encounter[open]');
    assert.equal(await page.locator('[data-resource]').count(), 61);
    assert.equal(await page.locator('a[href*="github.com"][href*="/docs/"]').count(), 0);
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
    assert.equal(new URL(canonical).pathname, base + 'catalog/');
    await page.waitForSelector('astro-island:not([ssr]) header');
    await button(/Language|Bahasa/).click();
    await page.getByRole('menuitemradio', { name: path === '/' ? 'English' : 'Indonesia' }).click();
    await page.waitForURL('https://site.invalid' + path + 'docs/catalog/#Encounter');
    await page.waitForSelector('#Encounter[open]');
    assert.equal(await page.locator('header a[aria-current=page]').getAttribute('href'), path + 'docs/');
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Browser checks passed', path, width);
  }
  // Real desktop wheel behavior; existing mobile/reduced-motion cases stay native.
  async function checkDataFlow(page) {
    const packet=page.locator('.trace-packet').first();
    await packet.waitFor({state:'visible'});
    const sample=()=>packet.evaluate(el=>{
      const bounds=el.getBoundingClientRect();
      const path=el.parentElement.querySelector('path');
      const length=path.getTotalLength();
      const x=bounds.x+bounds.width/2, y=bounds.y+bounds.height/2;
      // Sample the illustrated trace in screen space. This detects coordinate
      // offset bugs rather than just checking that an animation exists.
      let pathError=Infinity;
      for(let i=0;i<=150;i++){
        const p=path.getPointAtLength(length*i/150).matrixTransform(path.getScreenCTM());
        pathError=Math.min(pathError,Math.hypot(x-p.x,y-p.y));
      }
      return {x,y,pathError};
    });
    const before=await sample();
    await page.waitForTimeout(350);
    const after=await sample();
    assert.ok(Math.hypot(before.x-after.x,before.y-after.y)>1,'Packet must actually move on screen');
    assert.ok(before.pathError<3 && after.pathError<3,'Packet must follow the illustrated trace: '+JSON.stringify({before,after}));
    assert.equal(await page.locator('.trace-still').filter({visible:true}).count(),0);
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.locator('.trace-still').filter({visible:true}).count(),4);
    assert.equal(await page.locator('.trace-packet').filter({visible:true}).count(),0);
    await page.emulateMedia({reducedMotion:'no-preference'});
  }
  const smooth = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  await smooth.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://site.invalid') return route.abort();
    const file = new URL('.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''), dist);
    assert.ok(file.href.startsWith(dist.href));
    return route.fulfill({ path: fileURLToPath(file) });
  });
  await smooth.goto('https://site.invalid/');
  await smooth.locator('html.lenis').waitFor({ state: 'attached' });
  await checkDataFlow(smooth);
  await smooth.locator('html.lenis').waitFor({ state: 'attached' });
  await smooth.mouse.move(20, 300);
  await smooth.mouse.wheel(0, 400);
  await smooth.waitForFunction(() => window.scrollY > 0);
  await smooth.emulateMedia({ reducedMotion: 'reduce' });
  await smooth.locator('html.lenis').waitFor({ state: 'detached' });
  await smooth.close();
  console.log('Desktop Lenis and reduced motion checks passed');
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile:true, hasTouch:true, reducedMotion:'no-preference' });
  await mobile.route('**/*', route => {
    const url=new URL(route.request().url());
    if(url.origin!=='https://site.invalid') return route.abort();
    const file=new URL('.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''),dist);
    assert.ok(file.href.startsWith(dist.href));
    return route.fulfill({path:fileURLToPath(file)});
  });
  await mobile.goto('https://site.invalid/');
  await checkDataFlow(mobile);
  assert.equal(await mobile.evaluate(()=>document.body.scrollWidth),390);
  await mobile.close();
  console.log('Mobile hero data flow and reduced motion checks passed');
} finally {
  await browser.close();
}
