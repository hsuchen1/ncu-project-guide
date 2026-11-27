import assert from 'node:assert/strict';
import { mockProfile } from '../src/data/mockProfile.ts';
import { isHttpUrl, parseProfile, profileCompletion, validateProfile } from '../src/profile/profile.ts';

const clone = () => structuredClone(mockProfile);
assert.deepEqual(validateProfile(clone()), {});
assert.equal(profileCompletion(clone()).percent, 100);
const minimal = { ...clone(), grade: '', contact: '', bio: '', tools: [], equipment: [], software: [], experiences: [], portfolio: [], links: [], notes: '', weeklyHours: '', startDate: '', endDate: '', collaboration: '' };
assert.equal(profileCompletion(minimal).percent, 100, 'Optional/private details must not lower completion');
assert.equal(profileCompletion({ ...minimal, skills: [], interests: [] }).percent, 67);
assert.equal(profileCompletion({ ...minimal, name: '', department: '', email: '', availability: '', skills: [], interests: [] }).percent, 0);
for (const invalid of [null, [], {}, 'invalid', { ...clone(), skills: 'React' }, { ...clone(), experiences: [{}] }, { ...clone(), startDate: '2026-02-31' }, { ...clone(), endDate: '2025-01-01' }]) assert.equal(parseProfile(invalid), null);
for (const url of ['javascript:alert(1)', 'data:text/html,hello', 'file:///tmp/demo', 'ftp://example.com', 'https://account:password@example.com']) assert.equal(isHttpUrl(url), false);
for (const url of ['https://example.com/demo', 'http://example.com']) assert.equal(isHttpUrl(url), true);
assert.equal(parseProfile({ ...clone(), password: 'never-persist', unknownField: true }).password, undefined);
assert.ok(validateProfile({ ...clone(), links: [{ id: 'bad-link', label: 'Demo', url: 'javascript:alert(1)' }] })['link-bad-link']);
console.log('PASS: required fields, optional-data independence, completion, corrupt profiles, calendar dates, date order, safe URLs and storage whitelist.');
