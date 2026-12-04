import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const baseUrl = process.argv[2] || 'http://127.0.0.1:5173/';
mkdirSync('.local', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
const sessionKey = 'ncu.demo.session.v1';
const profileKey = 'ncu.demo.profile.v1';
const profilePage = page.locator('.profile-page');
const user = () => page.getByRole('button', { name: /，個人選單$/ });
const openProfile = async () => { await user().click(); await page.getByRole('menuitem', { name: '個人檔案', exact: true }).click(); await page.locator('#profile-title').waitFor(); };
const edit = () => page.getByRole('button', { name: '編輯資料', exact: true }).click();
const save = () => page.getByRole('button', { name: '儲存變更', exact: true }).click();
async function fillLogin(account = 'test', password = '299792458') {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('帳號', { exact: true }).fill(account);
  await dialog.getByLabel('密碼', { exact: true }).fill(password);
}
async function confirmNext(action, accept) {
  const question = new Promise(resolve => page.once('dialog', async dialog => { assert.equal(dialog.type(), 'confirm'); if (accept) await dialog.accept(); else await dialog.dismiss(); resolve(); }));
  await action(); await question;
}

try {
  await page.addInitScript(({ sessionKey, profileKey }) => {
    if (!sessionStorage.getItem('corruption-seeded')) {
      localStorage.setItem(sessionKey, '{bad-json');
      localStorage.setItem(profileKey, JSON.stringify({ version: 1, profile: { name: 123, skills: 'bad' } }));
      sessionStorage.setItem('corruption-seeded', 'true');
    }
  }, { sessionKey, profileKey });
  assert.equal((await page.goto(baseUrl)).status(), 200);
  await page.getByRole('button', { name: '登入帳號', exact: true }).click();
  await page.getByRole('dialog').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: '.local/profile-login.png' });
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  await page.getByRole('button', { name: '登入帳號', exact: true }).click();
  await page.mouse.click(5, 5);
  assert.equal(await page.getByRole('dialog').count(), 0);
  await page.getByRole('button', { name: '布告欄', exact: true }).click();
  await page.getByRole('button', { name: '登入帳號', exact: true }).click();
  await fillLogin('wrong', 'wrong');
  await page.getByRole('dialog').getByRole('button', { name: '登入', exact: true }).click();
  assert.equal(await page.getByRole('alert').innerText(), '帳號或密碼錯誤，請重新確認');
  assert.equal(await user().count(), 0);
  await fillLogin();
  await page.getByRole('button', { name: '顯示密碼', exact: true }).click();
  assert.equal(await page.getByLabel('密碼', { exact: true }).getAttribute('type'), 'text');
  await page.getByRole('button', { name: '隱藏密碼', exact: true }).click();
  await page.getByLabel('密碼', { exact: true }).press('Enter');
  await user().waitFor();
  assert.ok(page.url().endsWith('#bulletin-board'));
  assert.equal(await page.getByRole('article').count(), 10);
  assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('299792458')), false);
  await page.reload(); await user().waitFor();
  await user().click();
  await page.getByRole('menuitem', { name: /敲擊式互動展板/ }).click();
  await page.waitForURL('**/#workbench');
  await page.getByRole('button', { name: '布告欄', exact: true }).click();
  await page.waitForURL('**/#bulletin-board');
  await user().click();
  await page.keyboard.press('Escape');
  assert.equal(await user().getAttribute('aria-expanded'), 'false');
  await openProfile();
  assert.equal(await profilePage.locator('.profile-section').count(), 7);
  await page.setViewportSize({width:1280,height:360});
  for (const id of ['experience','about']) {
    const y = await page.locator('#profile-' + id).evaluate(el => {
      window.scrollTo({top:scrollY + el.getBoundingClientRect().top - 24, behavior:'instant'});
      return scrollY;
    });
    await page.waitForFunction(id => {
      const nav = document.querySelector('.profile-section-nav');
      const item = nav.querySelector('[aria-current="location"]');
      return item?.textContent.includes(id === 'experience' ? '經歷與作品' : '基本資料') &&
        item.getBoundingClientRect().bottom <= nav.getBoundingClientRect().bottom + 1;
    }, id);
    assert.equal(await page.evaluate(()=>scrollY), y);
  }
  await page.setViewportSize({width:1536,height:900});
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  assert.equal(await profilePage.locator('input').count(), 0);
  assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'), '100');
  assert.equal(await page.getByText('xiaoan.lin@example.com', { exact: true }).isVisible(), true);
  assert.equal(await profilePage.getByText('僅本人可見', { exact: true }).count(), 2);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.member-toast.visible').waitFor({ state: 'hidden', timeout: 6000 });
  await page.locator('#profile-title').click();
  await page.screenshot({ path: '.local/profile-desktop.png', fullPage: true });
  await page.screenshot({ path: '.local/profile-overview.png' });

  await edit();
  await page.getByLabel(/^姓名／暱稱/).fill('');
  await page.getByLabel(/^系所/).fill('');
  await page.getByLabel(/^Gmail/).fill('bad-email');
  await page.getByLabel(/^是否開放合作/).selectOption('');
  await page.getByLabel('可合作的期間：結束日', { exact: true }).fill('2026-11-01');
  await page.getByRole('button', { name: '新增連結', exact: true }).click();
  const link = page.getByRole('group', { name: '外部連結 1', exact: true });
  await link.getByLabel(/^連結名稱/).fill('Demo 網站');
  await link.getByLabel(/^網址/).fill('javascript:alert(1)');
  await save();
  const alert = page.getByRole('alert');
  for (const text of ['請填寫姓名', '請填寫系所', '電子郵件格式', '請選擇是否開放合作', '結束日不得早於起始日', 'HTTP／HTTPS']) assert.ok((await alert.innerText()).includes(text));
  assert.equal(await user().innerText(), '林\n林小安');
  await page.getByLabel(/^姓名／暱稱/).fill('林小安 Demo');
  await page.getByLabel(/^系所/).fill('資訊管理學系');
  await page.getByLabel(/^Gmail/).fill('updated.student@example.com');
  await page.getByLabel(/^是否開放合作/).selectOption('closed');
  await page.getByLabel('可合作的期間：結束日', { exact: true }).fill('2027-01-15');
  await link.getByLabel(/^網址/).fill('https://example.com/demo');
  const skills = page.getByLabel(/^已具備的技能/);
  await skills.fill('TypeScript'); await skills.press('Enter');
  await skills.fill('React'); await skills.press('Enter');
  assert.equal(await page.getByText('此標籤已存在', { exact: true }).isVisible(), true);
  assert.equal(await page.getByRole('button', { name: '移除已具備的技能：React', exact: true }).count(), 1);
  await page.getByRole('button', { name: '新增專題經驗', exact: true }).click();
  const experience = page.getByRole('group', { name: '專題經驗 2', exact: true });
  await experience.getByLabel(/^名稱/).fill('跨域校園 Demo');
  await experience.getByLabel('簡短描述', { exact: true }).fill('這是虛擬測試經驗。');
  await page.getByRole('button', { name: '新增作品', exact: true }).click();
  const portfolio = page.getByRole('group', { name: '作品 2', exact: true });
  await portfolio.getByLabel(/^作品名稱/).fill('Demo 原型');
  await portfolio.getByLabel('作品說明', { exact: true }).fill('新增後移除的測試作品');
  await page.getByRole('button', { name: '移除作品 2', exact: true }).click();
  while (await page.getByRole('button', { name: /^移除感興趣的領域：/ }).count()) await page.getByRole('button', { name: /^移除感興趣的領域：/ }).first().click();
  assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'), '83');
  await page.getByLabel(/^感興趣的領域/).fill('智慧校園');
  await page.getByLabel(/^感興趣的領域/).press('Enter');
  assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'), '100');
  await save();
  await page.getByRole('button', { name: '編輯資料', exact: true }).waitFor();
  assert.equal(await page.getByText('個人資料已更新', { exact: true }).isVisible(), true);
  assert.ok((await user().innerText()).includes('林小安 Demo'));
  const saved = await page.evaluate(profileKey => JSON.parse(localStorage.getItem(profileKey)).profile, profileKey);
  assert.equal(saved.name, '林小安 Demo'); assert.ok(saved.skills.includes('TypeScript')); assert.equal(saved.experiences.length, 4);
  assert.equal(saved.availability, 'closed');
  assert.equal('grade' in saved, false); assert.equal('collaboration' in saved, false);
  assert.equal(await page.evaluate(profileKey => JSON.parse(localStorage.getItem(profileKey)).version, profileKey), 2);
  assert.equal(await page.getByRole('link', { name: /^Demo 網站/ }).getAttribute('href'), 'https://example.com/demo');
  await page.reload(); await user().waitFor();
  assert.ok((await user().innerText()).includes('林小安 Demo'));
  assert.equal(await page.getByText('updated.student@example.com', { exact: true }).isVisible(), true);

  await edit(); await page.getByLabel(/^姓名／暱稱/).fill('未儲存的名字');
  await confirmNext(() => page.getByRole('button', { name: '開工', exact: true }).click(), false);
  assert.ok(page.url().endsWith('#profile'));
  await user().click();
  await confirmNext(() => page.getByRole('menuitem', { name: '登出', exact: true }).click(), false);
  assert.equal(await user().count(), 1);
  await confirmNext(() => page.getByRole('button', { name: '取消編輯', exact: true }).click(), true);
  assert.equal(await page.getByText('未儲存的名字', { exact: true }).count(), 0);
  await edit(); await page.getByLabel(/^姓名／暱稱/).fill('另一筆未儲存的名字');
  await confirmNext(() => page.getByRole('button', { name: '布告欄', exact: true }).click(), true);
  await page.waitForURL('**/#bulletin-board');
  await openProfile();
  assert.equal(await profilePage.locator('input').count(), 0);
  await edit(); await page.getByLabel(/^姓名／暱稱/).fill('歷史導航未儲存');
  await confirmNext(() => page.goBack(), false);
  await page.waitForURL('**/#profile');
  assert.ok(page.url().endsWith('#profile'));
  await confirmNext(() => page.getByRole('button', { name: '取消編輯', exact: true }).click(), true);

  for (const width of [1440, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 1000 });
    const layout = await page.evaluate(() => ({ width: innerWidth, content: document.documentElement.scrollWidth, columns: getComputedStyle(document.querySelector('.profile-layout')).gridTemplateColumns.split(' ').length }));
    assert.equal(layout.width, layout.content);
    assert.equal(layout.columns, width <= 650 ? 1 : 2);
    await page.screenshot({ path: `.local/profile-${width}.png`, fullPage: true });
    if (width === 390) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: '.local/profile-mobile-overview.png' }); }
    await edit();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth), true);
    if (width === 390) await page.screenshot({ path: '.local/profile-edit-mobile.png', fullPage: true });
    await page.getByRole('button', { name: '取消編輯', exact: true }).click();
    console.log('Responsive:', layout);
  }
  await user().click(); await page.getByRole('menuitem', { name: '登出', exact: true }).click();
  await page.waitForURL('**/#project-plan');
  assert.equal(await page.locator('.header').getByRole('button', { name: '登入帳號', exact: true }).isVisible(), true);
  assert.equal(await page.evaluate(profileKey => JSON.parse(localStorage.getItem(profileKey)).profile.name, profileKey), '林小安 Demo');
  assert.equal(await page.evaluate(sessionKey => JSON.parse(localStorage.getItem(sessionKey)).signedIn, sessionKey), false);
  const blocked = await browser.newPage();
  await blocked.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Storage disabled', 'SecurityError'); };
    Storage.prototype.setItem = () => { throw new DOMException('Storage disabled', 'SecurityError'); };
  });
  blocked.on('pageerror', error => errors.push(error.message));
  await blocked.goto(baseUrl);
  await blocked.locator('.header').getByRole('button', { name: '登入帳號', exact: true }).click();
  await blocked.getByLabel('帳號', { exact: true }).fill('test');
  await blocked.getByLabel('密碼', { exact: true }).fill('299792458');
  await blocked.getByRole('button', { name: '登入', exact: true }).click();
  assert.equal(await blocked.getByText('登入成功；瀏覽器無法儲存狀態，重新整理後需再次登入。').isVisible(), true);
  await blocked.close();
  assert.deepEqual(errors, []);
  console.log('PASS: corrupt storage recovery, login/error/Enter/password visibility, session persistence, menu, 7 profile sections, validation, tags, experiences, links, completion, save/cancel, unsaved guards, responsive layout and logout; no console/HTTP errors.');
} finally { await browser.close(); }
