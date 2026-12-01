import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const baseUrl = process.argv[2] || 'http://127.0.0.1:5173/';
mkdirSync('.local', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1536, height: 900 } });
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });

try {
  assert.equal((await page.goto(baseUrl)).status(), 200);
  await page.evaluate(() => document.fonts.ready);

  // Home page: examples, resource legend with tooltips, login gate when signed out.
  assert.equal(await page.locator('.home-legend .legend-item').count(), 6);
  await page.getByRole('button', { name: '兩週做互動展板', exact: true }).click();
  assert.match(await page.getByRole('textbox', { name: '描述你的點子' }).inputValue(), /互動展板/);
  await page.getByRole('button', { name: '開始規劃' }).click();
  assert.equal(await page.getByRole('alert').isVisible(), true);
  await page.screenshot({ path: '.local/home-gate.png', fullPage: true });

  // Sign in via Demo Login from gate.
  await page.locator('.home-gate').getByRole('button', { name: '登入帳號' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('帳號', { exact: true }).fill('test');
  await dialog.getByLabel('密碼', { exact: true }).fill('299792458');
  await dialog.getByRole('button', { name: '登入', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });

  // "我手上有資源" shows resource-specific examples -> PickPage displays user input & meter labels.
  await page.getByRole('button', { name: '我手上有資源' }).click();
  await page.getByRole('button', { name: '控制板＋兩顆按鈕＋筆電', exact: true }).click();
  await page.getByRole('button', { name: '開始規劃' }).click();
  await page.getByRole('button', { name: '盤點資源' }).waitFor();
  assert.equal(await page.locator('.plan-button').isDisabled(), true);
  await page.waitForURL('**/#pick');
  assert.equal(await page.locator('.idea').count(), 3);
  assert.match(await page.locator('.pick-prompt').innerText(), /控制板/);
  assert.match(await page.locator('.idea').first().innerText(), /約 10 天/);
  await page.screenshot({ path: '.local/pick-desktop.png', fullPage: true });
  // The interactive-panel case is now reached from the idea examples on the home page.
  await page.getByRole('button', { name: '開工', exact: true }).click();
  await page.getByRole('button', { name: '我有一個點子' }).click();
  await page.getByRole('button', { name: '兩週做互動展板', exact: true }).click();
  await page.getByRole('button', { name: '開始規劃' }).click();
  await page.waitForURL('**/#explore');
  await page.screenshot({ path: '.local/explore-desktop.png', fullPage: true });
  await page.getByRole('button', { name: '儲存方向', exact: true }).click();
  await page.waitForURL('**/#workbench');
  assert.equal(await page.locator('#wb-title').innerText(), '敲擊式互動展板');

  // Notification deep-link jumps directly to matching panel / resource card & marks only that item read.
  await page.getByRole('button', { name: /^通知/ }).click();
  assert.equal(await page.locator('.notify-item.is-unread').count(), 3);
  await page.locator('.notify-item').nth(1).click();
  await page.locator('#r-space.is-flash').waitFor();
  await page.getByRole('button', { name: /^通知/ }).click();
  assert.equal(await page.locator('.notify-item.is-unread').count(), 2);
  await page.keyboard.press('Escape');

  // Switch back to main project via UserMenu "我的專案".
  await page.getByRole('button', { name: /，個人選單$/ }).click();
  await page.getByRole('menuitem', { name: /敲擊式互動展板/ }).click();
  assert.equal(await page.locator('#wb-title').innerText(), '敲擊式互動展板');

  // Workbench: 6 resource cards (2 columns with dock open, 3 columns when dock collapsed).
  assert.equal(await page.locator('.wb-res').count(), 6);
  const colsOpen = await page.evaluate(() => getComputedStyle(document.querySelector('.wb-res-grid')).gridTemplateColumns.split(' ').length);
  assert.equal(colsOpen, 2);

  // Approach comparison expand + switch + collapse, plus 14-day <-> 3-day quick toggle.
  await page.getByRole('button', { name: /比較 2 個方案/ }).click();
  await page.locator('.wb-approach').nth(1).getByRole('button', { name: '改用此方案' }).click();
  assert.match(await page.locator('.wb-layout .wb-chips').innerText(), /930/);
  await page.getByRole('button', { name: /收合比較/ }).click();
  await page.getByRole('button', { name: /期限 14 天/ }).click();
  assert.match(await page.locator('.wb-layout .wb-chips').innerText(), /3 天/);
  await page.getByRole('button', { name: /期限 3 天/ }).click();

  // Flow node highlight + active filter pill clear.
  await page.getByRole('button', { name: /成果展示/ }).click();
  assert.equal(await page.locator('.wb-res.dim').count(), 4);
  await page.locator('.wb-filter-pill').click();
  assert.equal(await page.locator('.wb-res.dim').count(), 0);

  // Inline drafts: teacher email + tone switch + wide card.
  await page.locator('#r-people').getByRole('button', { name: '寫詢問信' }).click();
  assert.equal(await page.locator('#r-people').evaluate(el => el.classList.contains('wide')), true);
  await page.locator('#r-people').getByRole('button', { name: '更正式一點' }).click();
  assert.match(await page.locator('#r-people textarea').inputValue(), /冒昧來信/);

  // Space identity switch + form draft + collapse-all drafts control.
  await page.locator('#r-space').getByRole('button', { name: '社團主辦', exact: true }).click();
  assert.match(await page.locator('#r-space .st').first().innerText(), /可走正式流程/);
  await page.locator('#r-space').getByRole('button', { name: '幫我填借用單' }).click();
  assert.equal(await page.locator('#r-space input').nth(1).inputValue(), '機器人研究社');
  assert.equal(await page.locator('.wb-collapse-all').isVisible(), true);

  // Equipment reply paste -> re-plan updates Today card & status.
  await page.locator('#r-equip').getByRole('button', { name: '貼上回覆，重新規劃' }).click();
  await page.locator('#r-equip').getByRole('button', { name: '從信箱帶入回覆' }).click();
  await page.locator('#r-equip').getByRole('button', { name: /擷取並重新規劃/ }).click();
  await page.getByRole('button', { name: '整理回覆內容' }).waitFor();
  await page.getByLabel('貼上收到的回覆').waitFor({ state: 'hidden' });
  assert.match(await page.locator('.wb-today-title').innerText(), /12\/4 下午到器材室取控制板/);

  // AI dock quick-ask chips + option cards + collapse (3 cols) / expand.
  await page.locator('.wb-quick-prompts button', { hasText: '預算' }).click();
  await page.locator('.wb-msgs').getByText('正在整理回答', { exact: true }).waitFor();
  assert.equal(await page.locator('.wb-dock-in').getByRole('button', { name: '送出' }).isDisabled(), true);
  await page.locator('.wb-dock').getByText(/NT\$290/).waitFor();
  await page.screenshot({ path: '.local/workbench-desktop.png', fullPage: true });
  await page.locator('.wb-dock').getByRole('button', { name: /收合/ }).click();
  await page.locator('.wb-fab').waitFor();
  const colsCollapsed = await page.evaluate(() => getComputedStyle(document.querySelector('.wb-res-grid')).gridTemplateColumns.split(' ').length);
  assert.equal(colsCollapsed, 3);
  await page.locator('.wb-fab').click();

  // "讓 AI 再找" reveals extra items.
  const beforeAward = await page.locator('#r-award .wb-item').count();
  await page.locator('#r-award .wb-res-foot button').click();
  await page.waitForFunction(expected => document.querySelectorAll('#r-award .wb-item').length > expected, beforeAward);

  // Handoff modal -> Contact modal from Workbench.
  await page.locator('#r-exp').getByRole('button', { name: '看交接卡' }).click();
  await page.getByRole('dialog').waitFor();
  assert.equal(await page.getByRole('dialog').getByRole('heading', { name: 'LED 敲擊互動牆', exact: true }).isVisible(), true);
  await page.getByRole('dialog').getByRole('button', { name: '聯絡計畫人' }).click();
  await page.getByRole('dialog').getByRole('heading', { name: '聯絡計畫人', exact: true }).waitFor();
  await page.getByRole('dialog').getByRole('button', { name: '送出訊息' }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });

  // Bulletin board resource filter + ContactModal.
  await page.getByRole('button', { name: '布告欄', exact: true }).click();
  await page.waitForURL('**/#bulletin-board');
  await page.getByRole('group', { name: '資源類別篩選' }).getByRole('button', { name: '空間場地' }).click();
  const spaceCount = await page.locator('.project-card').count();
  assert.ok(spaceCount > 0 && spaceCount < 8);
  await page.getByRole('group', { name: '資源類別篩選' }).getByRole('button', { name: '全部資源' }).click();
  assert.equal(await page.locator('.project-card').count(), 10);
  await page.locator('.project-card').nth(4).getByRole('button', { name: '聯絡計畫人' }).click();
  await page.getByRole('dialog').getByRole('heading', { name: '聯絡計畫人', exact: true }).waitFor();
  await page.keyboard.press('Escape');

  // Responsive overflow check on Workbench.
  await page.getByRole('button', { name: '開工', exact: true }).click();
  await page.getByRole('button', { name: /，個人選單$/ }).click();
  await page.getByRole('menuitem', { name: /敲擊式互動展板/ }).click();
  for (const width of [1536, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.equal(overflow, 0, `Workbench horizontal overflow at ${width}px`);
  }

  assert.deepEqual(errors, []);
  console.log('PASS: all polished UI features verified (home tooltips & resource examples, pick prompt & meters, workbench 2/3-col grid/comparison/3-day toggle/filter pill/AI quick prompts/deep-link notifications, bulletin resource filter & contact modal); no console/HTTP errors.');
} finally {
  await browser.close();
}
