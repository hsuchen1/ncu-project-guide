import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

// The three main demo scripts, end to end. Start `npm run dev` (or `npm run preview`) first.
const base = process.argv[2] || 'http://127.0.0.1:5173/';
mkdirSync('.local', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });

const main = () => page.locator('main:visible');
const click = name => main().getByRole('button', { name, exact: true }).click();
const choice = (field, name) => field === '必要功能'
  ? main().getByRole('group', { name: field, exact: true }).getByRole('checkbox', { name, exact: true })
  : main().getByRole('radiogroup', { name: field, exact: true }).getByRole('radio', { name, exact: true });
const draft = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('ncu.demo.exploration.v1')));
const bell = () => page.getByRole('button', { name: /^通知/ });
async function login(account) {
  await page.getByRole('button', { name: '登入帳號', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('帳號', { exact: true }).fill(account);
  await dialog.getByLabel('密碼', { exact: true }).fill('299792458');
  await dialog.getByRole('button', { name: '登入', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
}
async function logout() {
  await page.getByRole('button', { name: /，個人選單$/ }).click();
  await page.getByRole('menuitem', { name: '登出', exact: true }).click();
}
async function startIdea(example, mode = '我有一個點子') {
  await page.getByRole('button', { name: '開工', exact: true }).click();
  await click(mode);
  await click(example);
  await click('開始規劃');
}

try {
  await page.goto(base);
  await login('test');

  // ---- Demo 1: table-tennis serving machine — the widest range of campus resources ----
  await startIdea('一年做桌球發球機');
  await page.waitForURL('**/#explore');
  await choice('必要功能', '可調整旋轉（上旋／下旋）').check();
  await choice('必要功能', '有安全停止按鈕').check();
  await choice('期限', '一年內').check();
  assert.ok((await draft()).draft.resources.some(resource => resource.label === '機構、電路、控制需從基礎學起'));
  await click('儲存方向');
  await page.waitForURL('**/#workbench');
  assert.equal(await main().locator('#wb-title').innerText(), '桌球發球機');
  assert.equal(await main().locator('.wb-res').count(), 6);
  assert.match(await main().locator('.wb-flow').innerText(), /補基礎[\s\S]*桌球營隊/);
  assert.match(await main().locator('#r-learn').innerText(), /依用到的階段排序/);
  // Real NCU records: iTeacher teacher, 115-1 course code, club from the 課外組 roster, ideaNCU grant.
  assert.match(await main().locator('#r-people').innerText(), /張賢廷 老師（機械系）[\s\S]*機器人研究社/);
  assert.match(await main().locator('#r-learn').innerText(), /ME2035-B[\s\S]*ME4061-A/);
  assert.match(await main().locator('#r-award').innerText(), /ideaNCU 創意社群補助/);
  await main().locator('#r-people').getByRole('button', { name: '看公開專長' }).first().click();
  assert.match(await page.getByRole('dialog').innerText(), /iTeacher[\s\S]*開啟原始頁面/);
  assert.match(await page.getByRole('dialog').getByRole('link', { name: '開啟原始頁面' }).getAttribute('href'), /cis\.ncu\.edu\.tw\/iTeacher\/home\/0x/);
  await page.keyboard.press('Escape');
  assert.match(await main().locator('.wb-dock').innerText(), /可調整旋轉/);
  // The teammate panel stays hidden until 前往找隊友 is pressed, then opens below the resource cards.
  assert.equal(await main().locator('#wb-matching').count(), 0);
  await main().locator('#r-people').getByRole('button', { name: '前往找隊友' }).click();
  const ppMatching = main().locator('#wb-matching');
  await ppMatching.waitFor();
  assert.equal(await main().locator('.wb-res-grid + #wb-matching').count(), 1);
  assert.match(await ppMatching.innerText(), /不限年級/);
  assert.match(await ppMatching.locator('[data-candidate="pp-kao"]').innerText(), /條件不符/);
  await ppMatching.getByRole('button', { name: '收起找隊友' }).click();
  assert.equal(await main().locator('#wb-matching').count(), 0);
  await main().locator('#r-people').getByRole('button', { name: '貼上回覆，重新規劃' }).click();
  await main().locator('#r-people').getByRole('button', { name: '從信箱帶入回覆' }).click();
  await main().locator('#r-people').getByRole('button', { name: /擷取並重新規劃/ }).click();
  await main().getByLabel('貼上收到的回覆').waitFor({ state: 'hidden' });
  assert.match(await main().locator('.wb-today-title').innerText(), /12\/3/);
  await main().getByRole('button', { name: /期限 一年內/ }).click();
  assert.match(await main().locator('.wb-chips').innerText(), /3 個月/);
  await main().locator('#r-space').getByRole('button', { name: '社團主辦', exact: true }).click();
  assert.match(await main().locator('#r-space .st').first().innerText(), /可走正式流程/);
  await main().locator('#r-exp').getByRole('button', { name: '看交接卡' }).click();
  await page.getByRole('dialog').getByRole('heading', { name: '羽球自動發球機', exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await page.screenshot({ path: '.local/demo-pingpong.png', fullPage: true });

  // ---- Demo 2: Hakka reader — two-sided teammate matching across two demo logins ----
  await startIdea('客語導讀系統找隊友');
  await page.waitForURL('**/#explore');
  await choice('期限', '一個月內（12/30 提案前）').check();
  assert.ok((await draft()).draft.resources.some(resource => resource.label === '目前團隊沒有程式能力'));
  await click('儲存方向');
  await page.waitForURL('**/#workbench');
  assert.equal(await main().locator('#wb-title').innerText(), '客語導讀系統');
  const matching = main().locator('#wb-matching');
  assert.equal(await matching.count(), 0);
  await main().getByRole('button', { name: '去找隊友' }).click();
  await matching.waitFor();
  assert.match(await main().locator('#r-award').innerText(), /12\/4（五）23:59/);
  assert.match(await main().locator('#r-people').innerText(), /陳秀琪 老師（客家系）[\s\S]*王家慶 老師（資工系）/);
  assert.match(await matching.locator('[data-candidate="hk-lee"]').innerText(), /條件不符/);
  assert.match(await matching.locator('[data-candidate="hk-tsai"]').innerText(), /條件不符/);
  await matching.getByRole('button', { name: '刊登招募到布告欄' }).click();
  assert.equal(await matching.getByRole('button', { name: '已刊登到布告欄' }).isDisabled(), true);
  await matching.locator('[data-candidate="hk-chen"]').getByRole('button', { name: '邀請加入' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '送出邀請' }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  // Names stay masked (surname + 〇〇) until both sides agree; then the full name appears with the contact.
  assert.match(await matching.locator('[data-candidate="hk-chen"]').innerText(), /陳〇〇[\s\S]*已邀請/);
  assert.match(await matching.locator('[data-application="hk-app-wu"]').innerText(), /吳〇〇/);
  await matching.locator('[data-application="hk-app-wu"]').getByRole('button', { name: '接受', exact: true }).click();
  assert.match(await matching.locator('[data-application="hk-app-wu"]').innerText(), /吳佩珊[\s\S]*wu\.chinese@example\.com/);
  await page.screenshot({ path: '.local/demo-hakka-owner.png', fullPage: true });
  await page.getByRole('button', { name: '布告欄', exact: true }).click();
  const recruit = page.locator('.project-card').filter({ hasText: '客語導讀系統' });
  assert.match(await recruit.innerText(), /二年級以上/);
  assert.match(await recruit.innerText(), /我的專案/);

  // Switch to the invited classmate (test2): accept the invitation, then apply from the bulletin board.
  await logout();
  await login('test2');
  assert.match(await page.getByRole('button', { name: /，個人選單$/ }).innerText(), /陳柏宇/);
  await bell().click();
  await page.locator('.notify-item', { hasText: '邀請你加入「客語導讀系統」' }).click();
  const invite = page.getByRole('dialog');
  await invite.getByRole('heading', { name: /^林〇〇 邀請你加入/ }).waitFor();
  await invite.getByRole('button', { name: '接受邀請' }).click();
  await invite.getByRole('heading', { name: /^林小安 邀請你加入/ }).waitFor();
  assert.match(await invite.innerText(), /xiaoan\.lin@example\.com/);
  await page.screenshot({ path: '.local/demo-hakka-partner.png' });
  await invite.getByRole('button', { name: '關閉', exact: true }).click();
  await page.getByRole('button', { name: /，個人選單$/ }).click();
  assert.equal(await page.getByRole('menuitem', { name: /客語導讀系統/ }).count(), 1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '布告欄', exact: true }).click();
  const recruitForPartner = page.locator('.project-card').filter({ hasText: '客語導讀系統' });
  assert.doesNotMatch(await recruitForPartner.innerText(), /我的專案/);
  await recruitForPartner.getByRole('button', { name: /^申請加入/ }).click();
  const apply = page.getByRole('dialog');
  await apply.locator('textarea[name="help"]').fill('我可以負責後端與語音 API 串接。');
  await apply.locator('input[name="availability"]').fill('每週 6 小時');
  await apply.getByRole('button', { name: '確認送出申請' }).click();
  await apply.waitFor({ state: 'detached' });

  // Back to the project owner: both the accepted invitation and the new application are visible.
  await logout();
  await login('test');
  await bell().click();
  await page.locator('.notify-item', { hasText: '陳柏宇接受了你的邀請' }).click();
  await page.waitForURL('**/#workbench');
  await main().locator('#wb-matching').waitFor();
  assert.match(await main().locator('[data-candidate="hk-chen"]').innerText(), /雙方已同意[\s\S]*boyu\.chen@example\.com/);
  // 陳柏宇 already agreed through the invitation, so the application shows the full name too.
  assert.match(await main().locator('[data-application="partner-app"]').innerText(), /陳柏宇[\s\S]*語音 API/);
  assert.match(await main().locator('.wb-chips').innerText(), /隊友 1 人/);

  // ---- Demo 3: resources first — pick a topic, then confirm and open the workbench ----
  await startIdea('Arduino＋樹莓派＋筆電', '我手上有資源');
  await page.waitForURL('**/#pick');
  assert.equal(await main().locator('.idea').count(), 3);
  assert.match(await main().locator('.pick-prompt').innerText(), /樹莓派/);
  assert.match(await main().locator('.idea').first().innerText(), /最貼近你的資源[\s\S]*校園議題投票台/);
  await main().locator('.idea').first().getByRole('button', { name: /選這題/ }).click();
  await page.waitForURL('**/#explore');
  const labels = (await draft()).draft.resources.map(resource => resource.label);
  for (const label of ['Arduino 控制板', '樹莓派', '簡單網頁製作', '同學：問卷設計、活動企劃']) assert.ok(labels.includes(label), label);
  await click('儲存方向');
  await page.waitForURL('**/#workbench');
  assert.equal(await main().locator('#wb-title').innerText(), '校園議題投票台');
  await main().locator('#r-equip').getByRole('button', { name: '貼上回覆，重新規劃' }).click();
  await main().locator('#r-equip').getByRole('button', { name: '從信箱帶入回覆' }).click();
  await main().locator('#r-equip').getByRole('button', { name: /擷取並重新規劃/ }).click();
  await main().getByLabel('貼上收到的回覆').waitFor({ state: 'hidden' });
  assert.match(await main().locator('.wb-today-title').innerText(), /12\/3/);
  await main().locator('#r-space').getByRole('button', { name: '學生會主辦', exact: true }).click();
  assert.match(await main().locator('#r-space .st').first().innerText(), /可走正式流程/);
  await main().locator('.wb-quick-prompts button', { hasText: '中立' }).click();
  await main().locator('.wb-dock').getByText(/中立題目設計/).last().waitFor();
  await main().locator('#r-people').getByRole('button', { name: '前往找隊友' }).click();
  const voteMatching = main().locator('#wb-matching');
  await voteMatching.waitFor();
  assert.match(await voteMatching.innerText(), /當天至少 2 小時/);
  assert.match(await voteMatching.locator('[data-candidate="vt-ho"]').innerText(), /條件不符/);
  await page.screenshot({ path: '.local/demo-vote.png', fullPage: true });

  // The other two picked topics open their own workbench content too.
  await page.goto(`${base}#pick`);
  await main().locator('.idea').nth(1).getByRole('button', { name: /選這題/ }).click();
  await page.waitForURL('**/#explore');
  await click('儲存方向');
  await page.waitForURL('**/#workbench');
  assert.equal(await main().locator('#wb-title').innerText(), '雙人反應挑戰');
  assert.match(await main().locator('.wb-flow').innerText(), /判定與計分/);
  assert.equal(await main().locator('#wb-matching').count(), 0);
  await main().locator('#r-people').getByRole('button', { name: '前往找隊友' }).click();
  await main().locator('#wb-matching [data-candidate="rx-chou"]').waitFor();

  // Mobile layout stays within the viewport.
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `overflow at ${width}px`);
  }

  assert.deepEqual(errors, []);
  console.log('PASS: demo 1 (pingpong resources, learning order, advisor reply, crunch, venue host, handoff), demo 2 (recruit post, eligibility checks, invite, application review, test2 accepts invite and applies, owner sees contact), demo 3 (resource pick, carried-over resources, equipment reply, other topics); no console errors.');
} finally {
  await browser.close();
}
