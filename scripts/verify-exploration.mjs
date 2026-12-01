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
const choice = (field, name) => field === '必要功能'
  ? main().getByRole('group', { name: field, exact: true }).getByRole('checkbox', { name, exact: true })
  : choices(field).getByRole('radio', { name, exact: true });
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
  assert.equal(await main().getByRole('radiogroup').count(), 8);
  assert.equal(await main().getByRole('group', { name: '必要功能', exact: true }).count(), 1);
  assert.equal(await main().getByRole('radio', { name: '待確認', exact: true }).count(), 0);
  assert.equal(await main().locator('.requirement-status', { hasText: '待確認' }).count(), 9);
  assert.equal(await main().getByRole('radio').evaluateAll(inputs => inputs.some(input => input.checked || input.required)), false);
  assert.equal(await main().getByRole('checkbox').evaluateAll(inputs => inputs.some(input => input.checked || input.required)), false);
  assert.deepEqual((await draft()).draft.answers, {});
  await click('儲存方向');
  await page.waitForURL('**/#workbench');
  await main().locator('#wb-title').waitFor();
  assert.deepEqual((await draft()).confirmed.answers, {});
  await page.reload();
  assert.deepEqual((await draft()).confirmed.answers, {});
  await page.goto(`${base}#explore`);
  await main().getByRole('heading', { name: '目標與成果', exact: true }).waitFor();
  assert.equal(await main().getByRole('radio').evaluateAll(inputs => inputs.some(input => input.checked)), false);
  await choice('預算', 'NT$1,500').check();
  await choice('預算', 'NT$1,500').press('ArrowRight');
  assert.equal(await choice('預算', 'NT$2,000').isChecked(), true);
  assert.equal(await choice('預算', 'NT$1,500').isChecked(), false);

  // Multi-select check on 必要功能: multiple checkboxes + custom 其他 work together
  await choice('必要功能', '不同區塊敲擊時分別亮燈（多區互動）').check();
  await choice('必要功能', '敲擊即時燈光回饋').check();
  assert.equal((await draft()).draft.answers.must, '不同區塊敲擊時分別亮燈（多區互動）、敲擊即時燈光回饋');
  await choice('必要功能', '不同區塊敲擊時分別亮燈（多區互動）').uncheck();
  await choice('必要功能', '敲擊即時燈光回饋').uncheck();

  const fields = [['專案目標', 'goal'], ['使用情境', 'scene'], ['預期交付成果', 'outcome'], ['必要功能', 'must'], ['期限', 'deadline'], ['預算', 'budget'], ['操作方式', 'operation'], ['場地安排', 'venue'], ['整合策略', 'risk']];
  for (const [label, key] of fields) {
    await choice(label, '其他').check();
    const other = main().getByRole('textbox', { name: `其他${label}`, exact: true });
    await other.fill(`自訂 ${label}`);
    assert.equal((await draft()).draft.answers[key], `自訂 ${label}`);
  }
  await choice('場地安排', '已有安排，使用規則待查').check();
  await main().getByRole('textbox', { name: '其他操作方式', exact: true }).fill('');
  // Legacy pending markers become empty while valid custom/selected values survive.
  await page.evaluate(() => {
    const key = 'ncu.demo.exploration.v1';
    const stored = JSON.parse(sessionStorage.getItem(key));
    stored.draft.answers.operation = '待確認';
    sessionStorage.setItem(key, JSON.stringify(stored));
  });
  await page.reload();
  assert.equal(await main().getByRole('textbox', { name: '其他預算', exact: true }).inputValue(), '自訂 預算');
  assert.equal(await choice('場地安排', '已有安排，使用規則待查').isChecked(), true);
  assert.equal(await choices('操作方式').getByRole('radio').evaluateAll(inputs => inputs.some(input => input.checked)), false);
  assert.equal(await main().locator('.requirement-field').filter({ has: page.getByRole('radiogroup', { name: '操作方式', exact: true }) }).locator('.requirement-status').innerText(), '待確認');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await main().locator('.explore-actions button').count(), 1);
  await click('儲存方向');
  await page.waitForURL('**/#workbench');
  await main().locator('#wb-title').waitFor();
  assert.equal((await draft()).confirmed.answers.risk, '自訂 整合策略');
  assert.equal((await draft()).confirmed.answers.operation, undefined);
  await page.reload();
  assert.equal((await draft()).confirmed.answers.risk, '自訂 整合策略');

  await page.getByRole('button', { name: '開工', exact: true }).click();
  await click('我手上有資源');
  await click('控制板＋兩顆按鈕＋筆電');
  await click('開始規劃');
  await main().locator('.idea').first().getByRole('button', { name: /選這題/ }).click();
  await choice('專案目標', '讓同學按鈕投票並查看票數').check();
  assert.equal(await main().locator('.explore-actions button').count(), 1);
  await click('儲存方向');
  await page.waitForURL('**/#workbench');
  await main().locator('#wb-title').waitFor();
  assert.match(await main().locator('#wb-title').innerText(), /校園議題投票台/);
  assert.equal((await draft()).confirmed.title, '校園議題投票台');
  assert.ok((await draft()).confirmed.resources.some(resource => resource.label === '控制板'));
  assert.deepEqual(errors, []);
  console.log('PASS: optional fields default to pending status without preselection; empty and custom answers persist; both directions advance to workbench; legacy migration, keyboard, reload and mobile checks pass.');
} finally { await browser.close(); }
