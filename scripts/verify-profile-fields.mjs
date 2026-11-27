import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { mockProfile } from '../src/data/mockProfile.ts';

const baseUrl = process.argv[2] || 'http://127.0.0.1:5173/';
mkdirSync('.local', { recursive: true });
const approved = structuredClone(mockProfile);
approved.name = '保留資料 Demo';
approved.contact = 'demo-contact-only';
approved.bio = '這是既有的虛擬自我介紹，遷移後應完整保留。';
approved.notes = '既有的虛擬備註。';
approved.links = [{ id: 'legacy-link', label: 'Demo 網站', url: 'https://example.com/demo' }];
const legacy = { ...approved, grade: '大三', studentId: 'DEMO-ONLY', collaboration: 'both', experiences: approved.experiences.map(entry => ({ ...entry, period: '2026 秋季', role: '舊版示範角色' })) };
const expectedFields = [
  ['姓名／暱稱', '系所', 'Gmail', '其他聯絡方式', '自我介紹'],
  ['已具備的技能', '熟悉的工具與軟體'], ['感興趣的領域'],
  ['是否開放合作', '每週可投入時間', '可合作的期間'],
  ['已有的設備與器材', '可使用的軟體與工具'],
  ['專題經驗', '競賽經驗', '社團與活動經驗', '個人作品集', 'GitHub、個人網站等連結'], ['備註'],
];
assert.equal(expectedFields.flat().length, 19);
const sessionKey = 'ncu.demo.session.v1';
const profileKey = 'ncu.demo.profile.v1';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(10000);
const failures = [];
page.on('pageerror', error => failures.push(error.message));
page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
const storedProfile = () => page.evaluate(profileKey => JSON.parse(localStorage.getItem(profileKey)), profileKey);
const form = page.locator('.profile-editor');

try {
  await page.addInitScript(({ legacy, sessionKey, profileKey }) => {
    if (!sessionStorage.getItem('field-migration-seeded')) {
      localStorage.setItem(sessionKey, JSON.stringify({ version: 1, signedIn: true }));
      localStorage.setItem(profileKey, JSON.stringify({ version: 1, profile: legacy }));
      localStorage.setItem('unrelated-demo-key', 'keep-this-value');
      sessionStorage.setItem('field-migration-seeded', 'true');
    }
  }, { legacy, sessionKey, profileKey });
  assert.equal((await page.goto(`${baseUrl}#profile`)).status(), 200);
  await page.waitForFunction(profileKey => JSON.parse(localStorage.getItem(profileKey)).version === 2, profileKey);
  assert.deepEqual(await storedProfile(), { version: 2, profile: approved });
  assert.equal(await page.evaluate(() => localStorage.getItem('unrelated-demo-key')), 'keep-this-value');
  assert.deepEqual(await page.evaluate(sessionKey => JSON.parse(localStorage.getItem(sessionKey)), sessionKey), { version: 1, signedIn: true });
  assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'), '100');
  assert.ok((await page.locator('.profile-sidebar').innerText()).includes(approved.department));
  assert.equal((await page.locator('.profile-page').innerText()).includes('大三'), false);
  await page.getByRole('button', { name: /，個人選單$/ }).click();
  assert.equal((await page.getByRole('menu').innerText()).includes('大三'), false);
  assert.ok((await page.getByRole('menu').innerText()).includes(approved.department));
  await page.keyboard.press('Escape');

  const readFields = await page.locator('.profile-document > .profile-section').evaluateAll(sections => sections.map(section => Array.from(section.querySelectorAll('.profile-field > dt, .profile-field > h3, .profile-experience-group > h3')).map(label => {
    const clone = label.cloneNode(true); clone.querySelectorAll('.private-label').forEach(element => element.remove()); return clone.textContent.trim();
  })));
  assert.deepEqual(readFields, expectedFields, 'Read view must contain exactly the nineteen approved logical fields');
  assert.equal(await page.locator('.profile-document .private-label').count(), 2);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: '.local/profile-fields-read.png', fullPage: true });
  await page.getByRole('button', { name: '編輯資料', exact: true }).click();
  const required = await form.locator('[required]').evaluateAll(controls => controls.map(control => control.labels[0].childNodes[0].textContent.trim()).sort());
  assert.deepEqual(required, ['Gmail', '姓名／暱稱', '是否開放合作', '系所'].sort());
  const recommended = await form.locator('.tag-editor label:has(small)').evaluateAll(labels => labels.map(label => label.childNodes[0].textContent.trim()).sort());
  assert.deepEqual(recommended, ['已具備的技能', '感興趣的領域'].sort());
  for (const name of ['年級', '學號', '合作方式', '日期或期間', '擔任角色']) assert.equal(await form.getByLabel(name, { exact: true }).count(), 0);
  const editGroups = await form.locator(':scope > .profile-section').evaluateAll(sections => sections.map(section => Array.from(section.querySelectorAll(':scope > .profile-edit-grid > .profile-edit-field > label, :scope > .profile-edit-field > label, :scope > .experience-editor-group > h3')).map(label => label.childNodes[0].textContent.trim())));
  const normalizedGroups = editGroups.map(group => group.filter(label => label !== '可合作的期間：結束日').map(label => label === '可合作的期間：起始日' ? '可合作的期間' : label));
  assert.deepEqual(normalizedGroups, expectedFields, 'Edit view must match the same nineteen logical fields');

  // All optional and recommended fields can be empty, including newly added rows.
  for (const name of ['其他聯絡方式', '自我介紹', '每週可投入時間', '可合作的期間：起始日', '可合作的期間：結束日', '備註']) await form.getByLabel(new RegExp(`^${name}`)).fill('');
  for (const name of ['已具備的技能', '熟悉的工具與軟體', '感興趣的領域', '已有的設備與器材', '可使用的軟體與工具']) {
    const remove = form.getByRole('button', { name: new RegExp(`^移除${name}：`) });
    while (await remove.count()) await remove.first().click();
  }
  for (const name of ['專題經驗', '競賽經驗', '社團與活動經驗', '作品', '外部連結']) {
    const remove = form.getByRole('button', { name: new RegExp(`^移除${name} `) });
    while (await remove.count()) await remove.first().click();
  }
  await form.getByRole('button', { name: '新增專題經驗', exact: true }).click();
  await form.getByRole('button', { name: '新增作品', exact: true }).click();
  await form.getByRole('button', { name: '新增連結', exact: true }).click();
  assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'), '67');
  await form.getByRole('button', { name: '儲存變更', exact: true }).click();
  await page.getByRole('button', { name: '編輯資料', exact: true }).waitFor();
  const saved = await storedProfile();
  assert.equal(saved.profile.email, approved.email);
  assert.equal(saved.profile.contact, '');
  assert.equal(saved.profile.skills.length, 0);
  assert.equal(saved.profile.experiences[0].title, '');
  assert.equal(saved.profile.links[0].url, '');
  assert.equal('grade' in saved.profile, false);
  assert.equal('collaboration' in saved.profile, false);
  assert.deepEqual(Object.keys(saved.profile.experiences[0]).sort(), ['id', 'kind', 'title', 'description'].sort());
  await page.getByRole('button', { name: '編輯資料', exact: true }).click();
  await form.getByLabel(/^姓名／暱稱/).fill('不應保存的 Demo 名字');
  page.once('dialog', dialog => dialog.accept());
  await form.getByRole('button', { name: '取消編輯', exact: true }).click();
  assert.deepEqual(await storedProfile(), saved);
  await page.reload();
  await page.getByRole('button', { name: '編輯資料', exact: true }).waitFor();
  assert.deepEqual(await storedProfile(), saved);
  assert.equal(await page.evaluate(() => localStorage.getItem('unrelated-demo-key')), 'keep-this-value');
  assert.deepEqual(failures, []);
  console.log('PASS: seven categories/nineteen matching fields, exactly four required/two recommended, optional records can be blank, v1-to-v2 migration preserves valid data/session/unrelated storage, retired fields absent, save/cancel/reload and no runtime/HTTP errors.');
} finally { await browser.close(); }
