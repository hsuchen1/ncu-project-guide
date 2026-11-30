import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

// Start npm run dev (or npm run preview) before running this browser check.
const baseUrl = process.argv[2] || 'http://127.0.0.1:5173/';
mkdirSync('.local', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1536, height: 900 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
const card = title => page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
const titles = ['校園議題投票台', '敲擊式互動展板', '社團成果展 AR 導覽', '宿舍二手物交換小站', '雙人反應挑戰機', '中大夜市互動燈籠', '校園植物 QR 解說牌', 'LED 敲擊互動牆', '羽球自動發球機', '客語繪本有聲導讀'];
const filter = label => page.getByRole('group', { name: '專案狀態篩選' }).getByRole('button', { name: new RegExp(`^${label}`) });
async function count(expected) {
  await page.waitForFunction(expected => document.querySelectorAll('.project-card').length === expected, expected);
}

try {
  assert.equal((await page.goto(baseUrl)).status(), 200);
  await page.evaluate(() => document.fonts.ready);
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.screenshot({ path: '.local/home-regression.png', fullPage: true });
  const homeInput = page.getByRole('textbox', { name: '描述你的點子' });
  await homeInput.fill('保留首頁輸入');
  await page.getByRole('button', { name: '布告欄', exact: true }).click();
  await page.waitForURL('**/#bulletin-board');
  assert.equal(await page.getByRole('button', { name: '布告欄', exact: true }).getAttribute('aria-current'), 'page');
  await count(10);
  assert.match(await filter('全部').innerText(), /10/);
  assert.match(await filter('進行中').innerText(), /04/);
  assert.match(await filter('已結案').innerText(), /06/);
  await page.setViewportSize({ width: 1536, height: 900 });
  await page.locator('#board-title').click();
  await page.screenshot({ path: '.local/board-desktop.png', fullPage: true });

  await filter('進行中').click(); await count(4);
  await filter('已結案').click(); await count(6);
  assert.equal(await page.getByRole('button', { name: /^申請加入/ }).count(), 0);
  await filter('全部').click(); await count(10);
  const search = page.getByRole('searchbox');
  for (const [query, expectedTitle] of [['攝影社', titles[2]], ['接線', titles[0]], ['網頁模板', titles[6]], ['UNITY', titles[2]]]) {
    await search.fill(query); await count(1);
    assert.equal(await card(expectedTitle).count(), 1);
  }
  await search.fill('查無此專案'); await count(0);
  assert.equal(await page.getByText('找不到符合條件的專案', { exact: true }).isVisible(), true);
  await page.getByRole('button', { name: '顯示全部專案' }).click(); await count(10);

  for (const title of titles) {
    const project = card(title);
    const isClosed = titles.indexOf(title) >= 4;
    const opener = project.getByRole('button', { name: isClosed ? /^查看交接卡/ : /^查看計畫/ });
    await opener.click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.equal(await dialog.getByRole('heading', { name: title, exact: true }).isVisible(), true);
    if (isClosed) {
      for (const heading of ['實際用了什麼', '哪一步卡最久', '重做會怎麼改', '附件清單', '適用條件']) assert.equal(await dialog.getByRole('heading', { name: heading, exact: true }).isVisible(), true);
      assert.equal(await dialog.getByText('以下為模擬檔案項目，未提供實際下載。').isVisible(), true);
    } else {
      for (const heading of ['專案目標', '預期成果', '目前進度', '實作路徑與任務', '現有資源', '缺少的技能／資源', '需要協助的具體工作']) assert.equal(await dialog.getByRole('heading', { name: heading, exact: true }).isVisible(), true);
      assert.equal(await dialog.locator('.project-steps li').count(), 5);
    }
    for (let index = 0; index < 8; index++) {
      await page.keyboard.press(index % 2 ? 'Shift+Tab' : 'Tab');
      assert.equal(await page.evaluate(() => document.querySelector('dialog').contains(document.activeElement)), true);
    }
    if (title === titles[4]) {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: '.local/board-handoff.png' });
    }
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await opener.evaluate(element => element === document.activeElement), true);
  }

  assert.equal(await card(titles[1]).getByRole('button', { name: /^申請加入|^提供協助/ }).count(), 0);
  await card(titles[0]).getByRole('button', { name: /^查看計畫/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^申請加入/ }).click();
  const application = page.getByRole('dialog');
  await application.getByLabel(/我可以提供的協助/).fill('可以協助製作即時票數網頁。');
  await application.getByLabel(/可投入的時間/).fill('每週三晚上 2 小時');
  await application.getByLabel(/自我介紹或補充說明/).fill('有 React 經驗，這是模擬申請。');
  await application.getByRole('button', { name: '確認送出模擬申請' }).click();
  await application.waitFor({ state: 'detached' });
  assert.equal(await page.getByText('已送出模擬申請，等待團隊確認', { exact: true }).isVisible(), true);
  assert.equal(await card(titles[0]).getByRole('button', { name: '等待確認' }).isDisabled(), true);
  await card(titles[0]).getByRole('button', { name: /^查看計畫/ }).click();
  assert.equal(await page.getByRole('dialog').getByRole('button', { name: '等待確認' }).isDisabled(), true);
  await page.getByRole('button', { name: '關閉視窗' }).click();

  await card(titles[4]).getByRole('button', { name: /^查看交接卡/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: '加入我的待辦' }).click();
  assert.equal(await page.getByRole('dialog').getByRole('button', { name: '已加入待辦' }).isDisabled(), true);
  assert.equal(await page.getByRole('dialog').getByRole('status').isVisible(), true);
  await page.keyboard.press('Escape');
  assert.equal(await card(titles[4]).getByRole('button', { name: '已加入待辦' }).isDisabled(), true);
  await card(titles[5]).getByRole('button', { name: '加入待辦' }).click();
  assert.equal(await card(titles[5]).getByRole('button', { name: '已加入待辦' }).isDisabled(), true);

  await page.getByRole('button', { name: '開工', exact: true }).click();
  assert.equal(await homeInput.inputValue(), '保留首頁輸入');
  await page.goBack();
  await page.locator('#board-title').waitFor();
  assert.equal(await card(titles[0]).getByRole('button', { name: '等待確認' }).isDisabled(), true);
  await page.reload();
  await page.locator('#board-title').waitFor();
  assert.equal(await card(titles[0]).getByRole('button', { name: /^申請加入/ }).isEnabled(), true);

  for (const [width, expectedColumns] of [[1536, 3], [1024, 2], [768, 2], [390, 1], [360, 1]]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => ({ width: innerWidth, contentWidth: document.documentElement.scrollWidth, columns: getComputedStyle(document.querySelector('.project-grid')).gridTemplateColumns.split(' ').length }));
    assert.equal(layout.contentWidth, layout.width);
    assert.equal(layout.columns, expectedColumns);
    await page.screenshot({ path: `.local/board-${width}.png`, fullPage: true });
    console.log('Responsive:', layout);
  }
  await card(titles[6]).getByRole('button', { name: /^查看交接卡/ }).click();
  const mobileDialog = await page.getByRole('dialog').evaluate(element => ({ width: element.clientWidth, contentWidth: element.scrollWidth }));
  assert.equal(mobileDialog.contentWidth, mobileDialog.width);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: '.local/board-mobile-dialog.png' });
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  console.log('PASS: navigation, history, hash refresh, 7 unique details, filters, search, empty state, focus/escape, application, todo, responsive layout; no console or HTTP errors.');
} finally {
  await browser.close();
}
