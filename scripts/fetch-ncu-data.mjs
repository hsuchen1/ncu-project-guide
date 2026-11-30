// Snapshot real NCU teachers (iTeacher) and current-semester courses (課程查詢系統) into src/data/ncu/snapshot.json.
// Query method follows chang456789/ncu-songguo api/_lib/ncu.js: public pages only, ≥1.1 s between requests,
// iTeacher needs the home page session + _token, course search needs a session switched to Chinese.
// Usage: node scripts/fetch-ncu-data.mjs   (re-run each semester; the site itself stays static)
import { mkdirSync, writeFileSync } from 'node:fs';

const GAP_MS = 1100;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const decode = s => String(s || '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const text = s => decode(String(s || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t\r]+/g, ' ').replace(/\n\s*/g, '\n').trim();
const clean = v => String(v || '').replace(/\s+/g, ' ').trim();

function session() {
  const jar = new Map();
  let last = 0;
  async function request(url, opts = {}) {
    const wait = last + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    const headers = { 'user-agent': 'ncu-project-guide data snapshot script', 'accept-language': 'zh-TW,zh;q=0.9', ...(opts.headers || {}) };
    if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    const response = await fetch(url, { ...opts, headers, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    for (const cookie of response.headers.getSetCookie?.() || []) { const m = /^([^=;\s]+)=([^;]*)/.exec(cookie); if (m) jar.set(m[1], m[2]); }
    if (!response.ok) throw new Error(`${url} → ${response.status}`);
    return response;
  }
  return { request, text: async (url, opts) => (await request(url, opts)).text() };
}

function semester(now = new Date()) {
  const t = new Date(now.getTime() + 8 * 3600e3);
  const y = t.getUTCFullYear(), m = t.getUTCMonth() + 1;
  const year = m >= 8 ? y - 1911 : y - 1912, term = m >= 8 || m === 1 ? 1 : 2;
  return { year, term, code: `${year}-${term}` };
}

// ---------- teachers ----------
const ITEACHER = 'https://cis.ncu.edu.tw/iTeacher';
const teacherQueries = {
  // 桌球發球機: mechanisms, motor control, robotics, sports science
  pingpong: ['機構', '馬達控制', '機器人', '機電整合', '運動科學'],
  // 客語導讀系統: Hakka language, speech, NLP
  hakka: ['客語', '客家文化', '語音辨識', '自然語言處理'],
  // Arduino + Raspberry Pi kits and the interactive panel
  kit: ['物聯網', '人機互動', '嵌入式系統'],
};
async function fetchTeachers() {
  const s = session();
  const home = await s.text(`${ITEACHER}/`);
  const token = (/"_token"\s*:\s*"([^"]+)"/.exec(home) || [])[1];
  if (!token) throw new Error('iTeacher 沒有 _token');
  const byQuery = {};
  const people = new Map();
  for (const [group, queries] of Object.entries(teacherQueries)) for (const q of queries) {
    const response = await s.request(`${ITEACHER}/cardList`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8', 'x-requested-with': 'XMLHttpRequest' },
      body: new URLSearchParams({ q, page: '1', _token: token }).toString(),
    });
    const json = await response.json();
    const list = (Array.isArray(json.data) ? json.data : []).slice(0, 8).map(entry => {
      const info = entry.info || {};
      return { id: info.PersonalNoEncode, name: clean(info.Cname), dept: clean(info.DisplayUnitCname), title: clean(info.TitleCname),
        keywords: (entry.keywords || []).map(clean).filter(Boolean).slice(0, 8), profile: `${ITEACHER}/home/${info.PersonalNoEncode}` };
    }).filter(person => person.name && /^0x[0-9a-f]{32}$/.test(person.id || ''));
    byQuery[q] = { group, total: Number(json.total) || list.length, ids: list.map(person => person.id) };
    for (const person of list) if (!people.has(person.id)) people.set(person.id, person);
    console.log(`iTeacher「${q}」→ ${list.length} / ${json.total}`);
  }
  // Public e-mail lives on the profile page; fetch it only for the first three hits of each query.
  const wanted = new Set(Object.values(byQuery).flatMap(entry => entry.ids.slice(0, 3)));
  for (const id of wanted) {
    try {
      const m = /href="mailto:([^"?]+)"/i.exec(await s.text(people.get(id).profile));
      people.get(id).email = m ? decode(m[1]).trim() : '';
    } catch { people.get(id).email = ''; }
  }
  return { byQuery, people: Object.fromEntries(people) };
}

// ---------- courses ----------
const COURSE_BASE = 'https://cis.ncu.edu.tw/Course/main';
const PERIOD = { 1: 8, 2: 9, 3: 10, 4: 11, Z: 12, 5: 13, 6: 14, 7: 15, 8: 16, 9: 17, A: 18, B: 19, C: 20, D: 21 };
const DAY = { Mon: '一', Tue: '二', Wed: '三', Thu: '四', Fri: '五', Sat: '六', Sun: '日' };
const hh = h => String(h).padStart(2, '0');
const courseQueries = {
  pingpong: ['機器人', '機構', '自動控制', '機械設計', '電子學', 'Arduino', '實作'],
  hakka: ['客語', '客家', '語音', '自然語言', 'Python'],
  kit: ['物聯網', '嵌入式', '網路程式', '互動', '設計思考', '系統分析與設計'],
};
function parseTimes(raw) {
  const rooms = {}, times = [];
  for (const line of raw.split('\n').map(s => s.trim()).filter(Boolean)) {
    const full = /\s\((.+)\)\s*$/.exec(line);
    const m = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun|[一二三四五六日])([0-9ZA-D]+)(?:\/([^\s(]+))?/.exec(line);
    if (!m) continue;
    const ps = [...m[2]].filter(p => p in PERIOD);
    if (!ps.length) continue;
    const room = m[3] || '';
    if (room && full) rooms[room] = full[1].trim();
    times.push({ day: DAY[m[1]] || m[1], start: `${hh(PERIOD[ps[0]])}:00`, end: `${hh(PERIOD[ps.at(-1)])}:50`, room });
  }
  return times.map(time => ({ ...time, roomName: rooms[time.room] || '' }));
}
function parseRows(html) {
  const out = [];
  for (const row of html.split(/<tr class="(?:odd|even)">/).slice(1)) {
    const cells = row.split(/<td[^>]*>/).slice(1).map(cell => cell.split('</td>')[0]);
    if (cells.length < 8) continue;
    const [serial, codeCls = ''] = text(cells[0]).split('\n');
    const [code, cls = ''] = codeCls.split('-');
    const outline = (/open_outline\('([^']+)'/.exec(row) || [])[1];
    out.push({
      serial: clean(serial), code: clean(code), cls: clean(cls), name: text(cells[1].split(/<br\s*\/?>/i)[0]),
      notice: text((/<span class="notice">([\s\S]*?)<\/span>/.exec(cells[1]) || [])[1]),
      teachers: text(cells[2]).split(/[\n、,，]/).map(s => s.trim()).filter(Boolean),
      credits: Number(text(cells[3])) || text(cells[3]), times: parseTimes(text(cells[4])),
      type: text(cells[5]), length: text(cells[6]), limit: text(cells[7]),
      outline: outline ? `https://cis.ncu.edu.tw${outline}` : null,
    });
    if (out.length >= 12) break;
  }
  return out;
}
async function fetchCourses(sem) {
  const s = session();
  await s.text(`${COURSE_BASE}/query/byKeywords`);
  await s.text(`${COURSE_BASE}/lang`);
  const byQuery = {};
  for (const [group, queries] of Object.entries(courseQueries)) for (const q of queries) {
    const params = new URLSearchParams({ keyword: q, year: String(sem.year), fall_spring: String(sem.term), selectDept: '', week: '', day: '', crs_lang_no: '0', query: 'Search' });
    let html = await s.text(`${COURSE_BASE}/query/byKeywords?${params}`);
    if (/Course Name\/Remark/.test(html) && !/課程名稱/.test(html)) { await s.text(`${COURSE_BASE}/lang`); html = await s.text(`${COURSE_BASE}/query/byKeywords?${params}`); }
    byQuery[q] = { group, courses: parseRows(html) };
    console.log(`課程「${q}」→ ${byQuery[q].courses.length}`);
  }
  return byQuery;
}

const sem = semester();
const fetchedAt = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const teachers = await fetchTeachers();
const courses = await fetchCourses(sem);
mkdirSync('src/data/ncu', { recursive: true });
writeFileSync('src/data/ncu/snapshot.json', `${JSON.stringify({
  fetchedAt, semester: sem.code,
  sources: { teachers: `${ITEACHER}/`, courses: `${COURSE_BASE}/query/byKeywords` },
  teachers, courses,
}, null, 1)}\n`);
console.log(`Wrote src/data/ncu/snapshot.json (${Object.keys(teachers.people).length} teachers, semester ${sem.code}, ${fetchedAt})`);
