// Snapshot real NCU teachers (iTeacher) and current-semester courses (課程查詢系統) into src/data/ncu/snapshot.json.
// Query method follows chang456789/ncu-songguo api/_lib/ncu.js: public pages only, ≥1.1 s between requests,
// iTeacher needs the home page session + _token, course search needs a session switched to Chinese.
// Usage: node scripts/fetch-ncu-data.mjs   (re-run each semester; the site itself stays static)
import { mkdirSync, writeFileSync } from 'node:fs';
import { session, semester, teacherSearch, courseSearch, decode, ITEACHER, COURSE_BASE } from '../supabase/functions/_shared/ncu-search.mjs';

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
  const search = await teacherSearch(s);
  const byQuery = {};
  const people = new Map();
  for (const [group, queries] of Object.entries(teacherQueries)) for (const q of queries) {
    const { list, total } = await search(q);
    byQuery[q] = { group, total, ids: list.map(person => person.id) };
    for (const person of list) if (!people.has(person.id)) people.set(person.id, person);
    console.log(`iTeacher「${q}」→ ${list.length} / ${total}`);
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
const courseQueries = {
  pingpong: ['機器人', '機構', '自動控制', '機械設計', '電子學', 'Arduino', '實作'],
  hakka: ['客語', '客家', '語音', '自然語言', 'Python'],
  kit: ['物聯網', '嵌入式', '網路程式', '互動', '設計思考', '系統分析與設計'],
};
async function fetchCourses(sem) {
  const s = session();
  const search = await courseSearch(s, sem);
  const byQuery = {};
  for (const [group, queries] of Object.entries(courseQueries)) for (const q of queries) {
    byQuery[q] = { group, courses: await search(q) };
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
