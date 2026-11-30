import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const base = process.argv[2] || 'http://127.0.0.1:5173/';
const main = () => page.locator('main:visible');
const choices = name => main().getByRole('radiogroup', { name, exact: true });
const choice = (field, name) => choices(field).getByRole('radio', { name, exact: true });
const click = name => main().getByRole('button', { name, exact: true }).click();
const draft = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('ncu.demo.exploration.v1')));

try {
  await page.goto(base);
  await page.getByRole('button', { name: '登入帳號', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('帳號', { exact: true }).fill('test');
  await dialog.getByLabel('密碼', { exact: true }).fill('299792458');
  await dialog.getByRole('button', { name: '登入', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });

  await click('兩週做互動展板');
  await click('開始規劃');
  await main().getByRole('heading', { name: '目標與成果', exact: true }).waitFor();
  assert.match(await main().locator('h1').innerText(), /先找到方向/);
  assert.equal(await main().getByRole('radiogroup').count(), 9);
  assert.equal(await choice('預算', 'NT$1,500').isChecked(), true);
  assert.equal(await choice('期限', '兩週內').isChecked(), true);
  await choice('預算', 'NT$1,500').press('ArrowRight');
  assert.equal(await choice('預算', 'NT$2,000').isChecked(), true);
  assert.equal(await choice('預算', 'NT$1,500').isChecked(), false);

  const fields = [['專案目標', 'goal'], ['使用情境', 'scene'], ['預期交付成果', 'outcome'], ['必要功能', 'must'], ['期限', 'deadline'], ['預算', 'budget'], ['操作方式', 'operation'], ['場地安排', 'venue'], ['整合策略', 'risk']];
  for (const [label, key] of fields) {
    await choice(label, '其他').check();
    const other = main().getByRole('textbox', { name: `其他${label}`, exact: true });
    await other.fill(`自訂 ${label}`);
    assert.equal((await draft()).draft.answers[key], `自訂 ${label}`);
  }
  await choice('場地安排', '已有安排，使用規則待查').check();
  await choice('操作方式', '待確認').check();
  await page.reload();
  assert.equal(await main().getByRole('textbox', { name: '其他預算', exact: true }).inputValue(), '自訂 預算');
  assert.equal(await choice('場地安排', '已有安排，使用規則待查').isChecked(), true);
  assert.equal(await choice('操作方式', '待確認').isChecked(), true);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await click('確認需求，前往實作路徑');
  await page.locator('main:visible #wb-title').waitFor();
  assert.match(await main().locator('#wb-title').innerText(), /互動展板/);
  assert.equal((await draft()).confirmed.answers.risk, '自訂 整合策略');

  await page.getByRole('button', { name: '開工', exact: true }).click();
  await click('我手上有資源');
  await click('控制板＋兩顆按鈕＋筆電');
  await click('開始規劃');
  await main().locator('.idea').first().getByRole('button', { name: /選這題/ }).click();
  await choice('專案目標', '讓同學按鈕投票並查看票數').check();
  await click('儲存方向草稿');
  assert.ok(page.url().endsWith('#explore'));
  assert.equal((await draft()).confirmed.title, '校園議題投票台');
  assert.ok((await draft()).confirmed.resources.some(resource => resource.label === '控制板'));
  assert.deepEqual(errors, []);
  console.log('PASS: all nine option groups, keyboard selection, Other inputs, pending values, draft reload, mobile and workbench handoff.');
} finally { await browser.close(); }
