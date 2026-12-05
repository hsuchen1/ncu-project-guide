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
    { id: 'keep', title: '量測與確認設備規格'.repeat(12), detail: '量尺寸並記錄驗收條件。'.repeat(35), resourceIds: ['r39'] },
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
  const teachers = ['甲', '乙'].map((name, index) => ({
    id: 'teacher-0x' + String(index).repeat(32), name: '測試教師' + name, detail: '自動控制',
  }));
  const invitedPeer = crypto.randomUUID();
  const inbox = [{id:crypto.randomUUID(),project_id:crypto.randomUUID(),sender:invitedPeer,recipient:userId,status:'pending',message:'邀請你測試通知'}];
  const financePeer = crypto.randomUUID();
  const application = {id:crypto.randomUUID(),sender:financePeer,kind:'apply',status:'pending',message:'我能協助整理支出明細。'};
  let finishRevision, listing, failAsk = true;
  const course = {
    id: 'course-115-1-100', name: '程式設計', detail: JSON.stringify({
      semester: '115-1', teachers: ['教師甲', '教師乙'],
      times: [{ day: '五', start: '08:00', end: '09:50', room: 'I-002', roomName: '' }],
    }),
  };
  const revisionGate = new Promise(resolve => { finishRevision = resolve; });
  await page.route('https://*.supabase.co/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    let data = [];
    if (url.pathname.includes('/auth/')) data = user;
    if (url.pathname.endsWith('/campus_posts')) {
      if(req.method()==='POST'){
        listing={...req.postDataJSON(),owner_id:userId};
        assert.equal(listing.published,true);
      } else if(req.method()==='PATCH'){
        assert.equal(url.searchParams.get('owner_id'),'eq.'+userId);
        assert.equal(url.searchParams.get('project_id'),'eq.'+project.id);
        assert.deepEqual(req.postDataJSON(),{published:false});
        listing.published=false;
        data={project_id:project.id};
      } else {
        assert.equal(url.searchParams.get('published'),'eq.true');
        data=listing?.published ? [listing] : [];
      }
    }
    if (url.pathname.endsWith('/my_collaborations') && inbox[0].status==='accepted') data=[{project_id:inbox[0].project_id,owner_id:invitedPeer,partner_id:userId,title:'測試共用專案',steps:['設計原型'],name:'測試邀請人',email:'team@example.test',contact:''}];
    if (url.pathname.endsWith('/partner_profiles')) data=[
      {user_id:invitedPeer,name:'測試同學',skills:'Arduino',hours:4,period:''},
      {user_id:financePeer,name:'助〇〇',skills:'財務分析',hours:1,period:''}
    ].filter(p=>p.skills.includes((url.searchParams.get('skills') || '').replace(/^ilike\.%|%$/g,'')) && p.hours>=Number((url.searchParams.get('hours') || '').replace('gte.','')));
    if (url.pathname.endsWith('/campus_requests') && project && inbox.length>1) {
      if(req.method()==='PATCH'){application.status=req.postDataJSON().status;data={id:application.id};}
      else data=[{...application,project_id:project.id}];
    }
    if (url.pathname.endsWith('/invitations')) {
      if(req.method()==='PATCH'){inbox[0].status=req.postDataJSON().status;data={id:inbox[0].id};}
      else if(req.method()==='POST'){inbox.push({...req.postDataJSON(),id:crypto.randomUUID(),sender:userId,status:'pending'});data=null;}
      else data=inbox;
    }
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
      } else if (req.method() === 'DELETE') {
        assert.equal(url.searchParams.get('id'), 'eq.' + project.id);
        assert.equal(url.searchParams.get('owner_id'), 'eq.' + userId);
        data = {id:project.id};
        project = undefined;
      } else data = project ? [project] : [];
    }
    if (url.pathname.endsWith('/workspace')) {
      const payload = req.postDataJSON();
      modelCalls++;
      if (payload.action === 'requirements') {
        assert.match(payload.question, /參賽期限/);
        data = { title: '校園計畫', suggestions: { deadline: '參賽期限' } };
      } else if (payload.action === 'revise') {
        await revisionGate;
        project = { ...project, revision: project.revision + 1, proposal: {
          ...project.plan, targetApproach:payload.targetApproach, evidence: payload.question, steps: [...project.plan.steps, {id:'review',title:'確認尺寸',detail:'逐項記錄量測結果',resourceIds:[]}],
        }, history: [...project.history, {question:payload.question, answer:'建議增加驗收步驟。'}] };
        data = project;
      } else if (payload.action === 'apply') {
        project = {...project, revision:project.revision + 1, plan:project.proposal, workflow:{...project.workflow, approach:project.proposal.targetApproach}, proposal:null};
        data = project;
      } else if (payload.searchIntent === 'step-resources') {
        assert.equal(payload.selectedId, nodes[1].id);
        project = {...project, revision:project.revision+1, plan:{...project.plan, steps:project.plan.steps.map(step =>
          step.id === payload.selectedId ? {...step,resourceIds:[course.id]} : step)},history:[...project.history,{question:payload.question,answer:'已連結課程',citations:[course]}]};
        data = project;
      } else if (payload.action === 'ask' && payload.selectedId === 'software-matlab') {
        assert.equal(payload.searchIntent, 'current');
        project = { ...project, revision: project.revision + 1, history: [
          ...project.history, { id: crypto.randomUUID(), question: payload.question, answer: '請至中大軟體清單確認 MATLAB 授權。' },
        ] };
        data = project;
      } else if (payload.action === 'teacher-contact' || payload.action === 'teacher-mail') {
        assert.equal(payload.projectId, project.id);
        const teacher = teachers.find(t => t.id === payload.selectedId);
        assert.ok(teacher);
        data = payload.action === 'teacher-contact'
          ? { email: teacher === teachers[0] ? 'teacher+lab@example.test' : '' }
          : { subject: teacher.name, default: '請教控制方法', formal: '敬請指教', short: '請教您' };
      } else {
        if (payload.action === 'ask') {
          assert.match(payload.question, /器材規格/);
          if (failAsk) {
            failAsk = false;
            return route.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify({status:502,result:{error:'暫時無法查詢'}})+'\n\n'});
          }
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
          plan: { matching:{skills:['Arduino'],minHours:2}, steps: [{ ...nodes[0], resourceIds: [teachers[0].id] }, nodes[1]], resources: [...teachers, course] },
          history: [
            ...project.history,
            { question: payload.question, id: crypto.randomUUID(), answer: '請確認尺寸', claims: [{text:'規格來自課程說明',sources:[course]}], citations: [] },
          ],
        };
        data = project;
      }
    }
    if (url.pathname.endsWith('/workspace') && req.headers().accept === 'text/event-stream') {
      return route.fulfill({contentType:'text/event-stream',body:'data: {"stage":"正在儲存專案…"}\n\ndata: '+JSON.stringify({status:200,result:data})+'\n\n'});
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
  await file.setInputFiles({name:'場地.txt',mimeType:'text/plain',buffer:Buffer.from('活動在中大')});
  await page.waitForFunction(()=>document.querySelector('[aria-label="附件文字"]')?.value.includes('活動在中大'));
  assert.match(await page.getByLabel('附件文字').inputValue(), /十二月/);
  await page.getByRole('button', { name: '開始規劃', exact: true }).click();
  await page.getByRole('button', { name: '確認方向並產生路徑', exact: true }).click();
  await page.getByRole('heading', { name: '詢問 AI' }).waitFor();
  for (const width of [1280, 390]) {
    await page.setViewportSize({width,height:850});
    const graph = page.locator('.wb-live-graph');
    await graph.getByRole('button').first().click();
    const linked = page.getByLabel('步驟相關資源', {exact:true});
    assert.deepEqual(await linked.getByRole('button').allTextContents(), [teachers[0].name]);
    assert.ok((await graph.getByRole('button').first().boundingBox()).width < 200);
    await graph.getByRole('button').nth(1).click();
    await linked.getByText('這一步尚未連結資源。').waitFor();
    await page.getByRole('button', {name:'步驟列表', exact:true}).click();
    const path = page.locator('.wb-live-path');
    const first = path.getByRole('button').first();
    await first.click();
    assert.equal(await path.locator('.wb-path-detail p').innerText(), nodes[0].detail);
    assert.ok(await path.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await first.click();
    assert.equal(await path.locator('.wb-path-detail').count(), 0);
    await page.getByRole('button', {name:'路徑圖', exact:true}).click();
    if (width === 390) {
      const launcher = page.locator('.wb-fab--mobile');
      await launcher.click();
      await page.waitForFunction(()=>document.activeElement?.closest('.wb-dock'));
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>document.activeElement?.matches('.wb-fab--mobile'));
      await launcher.click();
    }
    const composer = page.locator('.wb-live-composer');
    const input = await composer.locator('textarea').boundingBox();
    const bounds = await composer.boundingBox();
    assert.ok(input && bounds && input.width >= bounds.width - 32 && input.height >= 64);
  }
  await page.setViewportSize({width:1280,height:850});
  await page.locator('.wb-live-graph button').nth(1).click();
  await page.getByRole('button',{name:'為這一步找資源'}).click();
  await page.getByLabel('步驟相關資源',{exact:true}).getByRole('button',{name:course.name}).waitFor();
  await page.getByRole('button',{name:/通知，1 則未讀/}).click();
  await page.getByRole('button',{name:/收到合作邀請/}).click();
  await page.getByRole('button',{name:'接受邀請',exact:true}).click();
  await page.getByRole('dialog').getByText('team@example.test').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/個人選單/}).first().click();
  await page.getByRole('menuitem',{name:/測試共用專案/}).click();
  await page.getByRole('dialog').getByText('team@example.test').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#r-people').getByRole('button',{name:'找隊友',exact:true}).click();
  const partners = page.locator('#wb-matching');
  await partners.getByText('符合技能：Arduino',{exact:true}).waitFor();
  assert.equal(await partners.getByLabel('每週至少可投入幾小時').inputValue(),'2');
  await partners.getByLabel('需要的技能').fill('財務分析');
  await partners.getByRole('button',{name:'搜尋開放合作的同學'}).click();
  const financeCard = partners.getByRole('listitem').filter({has:page.getByText('財務分析',{exact:true})});
  assert.ok(await financeCard.getByRole('button',{name:'條件不符'}).isDisabled());
  for(const width of [1280, 390]){
    await page.setViewportSize({width,height:850});
    const tops = await financeCard.locator('.mt-skill-time span').evaluateAll(spans=>spans.map(s=>s.getBoundingClientRect().top));
    assert.equal(tops.length,2);
    assert.ok(Math.abs(tops[0]-tops[1])<2,'技能和每週時數應在同一列');
  }
  await page.setViewportSize({width:1280,height:850});
  await partners.getByLabel('需要的技能').fill('Arduino');
  await partners.getByRole('button',{name:'搜尋開放合作的同學'}).click();
  await partners.getByRole('button',{name:'刊登招募到布告欄'}).waitFor();
  await partners.getByRole('button',{name:'邀請合作'}).click();
  const inviteDialog = page.getByRole('dialog',{name:/邀請 /});
  for (const width of [390,1280]){
    await page.setViewportSize({width,height:850});
    const box = await inviteDialog.boundingBox();
    const field = await inviteDialog.getByLabel('邀請訊息').boundingBox();
    const send = await inviteDialog.getByRole('button',{name:'送出邀請'}).boundingBox();
    assert.ok(field.x>=box.x && field.x+field.width<=box.x+box.width && send.y>=field.y+field.height);
  }
  await page.getByRole('dialog').getByRole('button',{name:'送出邀請'}).click();
  await partners.getByRole('button',{name:'等待對方回覆'}).waitFor();
  await partners.getByRole('button',{name:'接受申請'}).click();
  await partners.getByText('已接受',{exact:true}).waitFor();
  assert.equal(application.status,'accepted');
  assert.equal(inbox[0].status,'accepted');
  await partners.getByRole('button',{name:'收起找隊友'}).click();
  const courseCard = page.locator('#r-learn .wb-item').filter({hasText:course.name});
  assert.deepEqual(await courseCard.locator('dd').allTextContents(), ['115 學年度第 1 學期', '教師甲、教師乙', '週五 08:00–09:50', 'I-002']);
  await courseCard.getByRole('button', {name:'查看資料'}).click();
  await page.getByRole('dialog').getByText('上課時間：週五 08:00–09:50').waitFor();
  await page.getByRole('button', {name:'返回工作台'}).click();
  await page.getByRole('button', {name:'改用方案 B',exact:true}).click();
  await page.locator('.wb-msg.me').filter({hasText:'我想改用方案 B'}).waitFor();
  await page.locator('.generation-message').waitFor();
  finishRevision();
  const review = page.getByRole('region', {name:'待套用的路徑'});
  await review.getByText('新增 1 步', {exact:true}).waitFor();
  assert.equal(await review.getByText('逐項記錄量測結果').isVisible(), false);
  await review.getByText('查看步驟變更').click();
  await review.getByText('新增第 3 步 · 確認尺寸').click();
  await review.getByText('逐項記錄量測結果').waitFor();
  assert.equal(project.proposal.targetApproach,'durable');
  await page.reload();
  await review.getByRole('button', {name:'確認套用'}).click();
  await page.locator('.wb-msg.ai').getByText('已套用新路徑。',{exact:true}).waitFor();
  await page.reload();
  await page.getByRole('button',{name:'改用方案 A',exact:true}).waitFor();
  for (const [index, teacher] of teachers.entries()) {
    const card = page.locator('#r-people .wb-item').filter({ hasText: teacher.name });
    if (index) await card.getByRole('button', { name: teacher.name }).click();
    await card.getByRole('button', { name: '寫詢問信' }).click();
    await card.getByRole('button', { name: '更短', exact: true }).click();
    const text = '請教您 & 測試 #' + index;
    await card.getByLabel('內容（可直接修改）').fill(text);
    const gmail = new URL(await card.getByRole('link', { name: '在 Gmail 開啟' }).getAttribute('href'));
    assert.equal(gmail.origin, 'https://mail.google.com');
    assert.equal(gmail.searchParams.get('to'), index ? '' : 'teacher+lab@example.test');
    assert.equal(gmail.searchParams.get('su'), teacher.name);
    assert.equal(gmail.searchParams.get('body'), text);
    if (index) await card.getByText(/未列出公開信箱/).waitFor();
    await card.getByRole('button', { name: '收起', exact: true }).click();
  }
  await page.reload();
  const savedMail = page.locator('#r-people .wb-item').first();
  await savedMail.getByRole('button',{name:'繼續編輯詢問信'}).click();
  assert.equal(await savedMail.getByLabel('內容（可直接修改）').inputValue(),'請教您 & 測試 #0');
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
  const composerInput = page.getByLabel('輸入給 AI 的訊息');
  await composerInput.fill('下一個問題的草稿');
  await page.getByRole('button',{name:'重試',exact:true}).click();
  await page.locator('.wb-msg.ai').last().getByText('規格來自課程說明',{exact:false}).first().waitFor();
  assert.equal(await composerInput.inputValue(),'下一個問題的草稿');
  await page.evaluate(() => {
    location.hash = 'explore';
  });
  await page.getByRole('button', { name: '確認方向並產生路徑', exact: true }).click();
  await page.getByRole('heading', { name: '詢問 AI' }).waitFor();
  assert.equal(count, 1);
  assert.ok(asked);
  assert.ok(modelCalls >= 4);
  await page.getByRole('button', {name:'瀏覽校園軟體'}).click();
  const software = page.getByRole('dialog', {name:'中央大學校園軟體'});
  await software.getByText('研究與應用', {exact:true}).click();
  const matlab = software.getByRole('listitem').filter({has: page.getByRole('heading', {name:'MATLAB', exact:true})});
  assert.equal(await matlab.getByRole('link', {name:'查看來源'}).getAttribute('href'), 'https://software.ncu.edu.tw/softwareList');
  await matlab.getByRole('button', {name:'詢問 AI'}).click();
  await page.getByRole('button', {name:'MATLAB ×'}).waitFor();
  await page.getByRole('button', {name:'這項資源怎麼用？'}).click();
  await page.getByText('請至中大軟體清單確認 MATLAB 授權。', {exact:true}).waitFor();
  const menuButton = page.getByRole('button', {name:/個人選單/}).first();
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'刊登到布告欄',exact:true}).click();
  await page.getByRole('button',{name:'前往布告欄查看',exact:true}).click();
  const withdraw=page.getByRole('button',{name:'撤下刊登'});
  page.once('dialog',dialog=>dialog.dismiss());
  await withdraw.click();
  assert.equal(listing.published,true);
  page.once('dialog',dialog=>dialog.accept());
  await withdraw.click();
  await withdraw.waitFor({state:'detached'});
  assert.equal(listing.published,false);
  assert.equal(project.id,listing.project_id);
  await page.reload();
  await page.getByText('找不到符合條件的專案',{exact:true}).waitFor();
  await menuButton.click();
  await page.getByRole('menuitem', {name:'刪除專案…'}).click();
  const remove = page.getByRole('menuitem',{name:/^刪除「/});
  page.once('dialog', dialog=>dialog.dismiss());
  await remove.click();
  assert.ok(project);
  page.once('dialog', dialog=>dialog.accept());
  await remove.click();
  await page.waitForURL('**/#project-plan');
  assert.equal(project, undefined);
  await page.reload();
  await menuButton.click();
  await page.getByRole('menuitem',{name:/測試共用專案/}).waitFor();
  assert.equal(await page.getByRole('menuitem',{name:'刪除專案…'}).count(),0);
  assert.deepEqual(errors, []);
  console.log(
    'PASS: attachment text reaches model requests, editing keeps project identity, stable steps and resource merge.',
  );
} finally {
  await browser.close();
}
