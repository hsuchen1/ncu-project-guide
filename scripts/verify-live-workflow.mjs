import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { zipSync, strToU8 } from 'fflate';
import {
  mergeResources,
  buildSteps,
} from '../supabase/functions/_shared/plans.mjs';

const old = Array.from({ length: 40 }, (_, i) => ({
  id: 'r' + i,
  name: '舊紀錄',
}));
const resources = mergeResources(old, [
  { id: 'r0', name: '新紀錄' },
  { id: 'r40', name: '新卡' },
]);
assert.equal(resources.length, 41);
assert.equal(resources[0].name, '新紀錄');
const nodes = buildSteps(
  [
    { id: 'keep', title: '量測', detail: '量尺寸', resourceIds: ['r39'] },
    { id: 'new', title: '設計', detail: '畫圖', dependsOn: ['keep'] },
  ],
  [{ id: 'keep' }],
  resources,
);
assert.equal(nodes[0].id, 'keep');
assert.deepEqual(nodes[1].dependsOn, ['keep']);
assert.throws(() =>
  buildSteps([{ id: 'a', title: 'A', detail: '', dependsOn: ['a'] }], [], []),
);

const base = process.argv[2] || 'http://127.0.0.1:5193/';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const userId = crypto.randomUUID(),
    expiry = Math.floor(Date.now() / 1000) + 3600;
  const user = {
    id: userId,
    email: 'qa@example.test',
    aud: 'authenticated',
    role: 'authenticated',
    app_metadata: { provider: 'google' },
    user_metadata: { full_name: '流程測試' },
  };
  const enc = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
  const token =
    enc({ alg: 'HS256', typ: 'JWT' }) +
    '.' +
    enc({ sub: userId, exp: expiry, role: 'authenticated' }) +
    '.YWJj';
  await page.addInitScript(
    (session) =>
      sessionStorage.setItem('ncu.live.auth', JSON.stringify(session)),
    {
      user,
      access_token: token,
      refresh_token: 'test',
      token_type: 'bearer',
      expires_at: expiry,
    },
  );
  let project,
    asked = false,
    count = 0,
    modelCalls = 0;
  await page.route('https://*.supabase.co/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    let data = [];
    if (url.pathname.includes('/auth/')) data = user;
    if (url.pathname.endsWith('/projects')) {
      if (req.method() === 'POST') {
        count++;
        project = {
          ...req.postDataJSON(),
          id: crypto.randomUUID(),
          revision: 0,
          history: [],
          plan: null,
        };
        data = project;
      } else data = project ? [project] : [];
    }
    if (url.pathname.endsWith('/workspace')) {
      const payload = req.postDataJSON();
      modelCalls++;
      if (payload.action === 'requirements') {
        assert.match(payload.question, /參賽期限/);
        data = { title: '校園計畫', suggestions: { deadline: '參賽期限' } };
      } else {
        if (payload.action === 'ask') {
          assert.match(payload.question, /器材規格/);
          asked = true;
        }
        project = {
          ...project,
          revision: project.revision + 1,
          workflow: {
            ...project.workflow,
            ...(payload.draft ? { draft: payload.draft } : {}),
          },
          brief: payload.brief || project.brief,
          plan: { steps: nodes, resources: [] },
          history: [
            ...project.history,
            { question: payload.question, answer: '請確認尺寸', citations: [] },
          ],
        };
        data = project;
      }
    }
    await route.fulfill({ json: data });
  });
  await page.goto(base + '?workspace=live');
  const file = page.locator('main:visible input[type=file]').first();
  if (process.argv[3]) {
    await file.setInputFiles(process.argv[3]);
    await page.getByText('檢視並編輯送給 AI 的附件文字').click();
    await page.waitForFunction(() =>
      document
        .querySelector('[aria-label="附件文字"]')
        ?.value.includes('第 1 頁'),
    );
    assert.match(await page.getByLabel('附件文字').inputValue(), /競賽|挑戰賽/);
  }
  await file.setInputFiles({
    name: '規則.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('參賽期限：十二月'),
  });
  await page.waitForFunction(() =>
    document.querySelector('[aria-label="附件文字"]')?.value.includes('十二月'),
  );
  await page.getByRole('button', { name: '開始規劃', exact: true }).click();
  await page.getByRole('button', { name: '儲存方向', exact: true }).click();
  await page.getByRole('heading', { name: '詢問 AI' }).waitFor();
  for (const width of [1280, 390]) {
    await page.setViewportSize({width,height:850});
    if (width === 390) await page.locator('.wb-fab--mobile').click();
    const composer = page.locator('.wb-live-composer');
    const input = await composer.locator('textarea').boundingBox();
    const bounds = await composer.boundingBox();
    assert.ok(input && bounds && input.width >= bounds.width - 32 && input.height >= 64);
  }
  await page.setViewportSize({width:1280,height:850});
  const docx = zipSync({
    'word/document.xml': strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:t>器材規格：五公分</w:t></w:r></w:p></w:document>',
    ),
  });
  await page
    .locator('.wb-dock input[type=file]')
    .setInputFiles({
      name: '規格.docx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from(docx),
    });
  await page.waitForFunction(() =>
    document
      .querySelector('[aria-label="輸入給 AI 的訊息"]')
      ?.value.includes('器材規格'),
  );
  await page.getByRole('button', { name: '送出', exact: true }).click();
  await page
    .waitForResponse((r) => r.url().endsWith('/workspace'))
    .catch(() => {});
  await page.evaluate(() => {
    location.hash = 'explore';
  });
  await page.getByRole('button', { name: '儲存方向', exact: true }).click();
  await page.getByRole('heading', { name: '詢問 AI' }).waitFor();
  assert.equal(count, 1);
  assert.ok(asked);
  assert.ok(modelCalls >= 4);
  assert.deepEqual(errors, []);
  console.log(
    'PASS: attachment text reaches model requests, editing keeps project identity, stable steps and resource merge.',
  );
} finally {
  await browser.close();
}
