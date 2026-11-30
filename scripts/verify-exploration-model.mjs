import assert from 'node:assert/strict';
import { answer, createRequirement, PANEL_EXAMPLE, requirementChoices } from '../src/data/exploration.ts';
import { mockProfile } from '../src/data/mockProfile.ts';

let arm = createRequirement('我想做一個機械手臂。', mockProfile);
assert.equal(arm.direction, '');
assert.ok(arm.resources.some(resource => resource.source === '個人檔案帶入'));
assert.equal(requirementChoices(arm).goal.length, 3);
arm = answer(arm, 'outcome', '搬移原型');
arm = answer(arm, 'goal', '將物品搬移到指定位置');
assert.equal(arm.direction, 'manual');
assert.equal(arm.answers.outcome, '搬移原型');
assert.equal(requirementChoices(arm).goal.length, 3);

const panel = createRequirement(PANEL_EXAMPLE + '場地已有安排。');
const options = requirementChoices(panel);
assert.equal(Object.keys(options).length, 9);
assert.ok(Object.values(options).every(choices => choices.length >= 2));
assert.equal(panel.answers.budget, 'NT$1,500');
assert.equal(panel.answers.deadline, '兩週內');
assert.equal(panel.answers.venue, '已有安排，使用規則待查');
assert.ok(options.must.includes(panel.answers.must));
const updated = answer(answer(panel, 'operation', '由同學引導輪流試玩'), 'scene', '課堂桌面展示');
assert.equal(updated.answers.venue, panel.answers.venue);
assert.equal(updated.answers.operation, '由同學引導輪流試玩');
const replaced = answer(updated, 'must', '單區敲擊後亮燈');
assert.equal(replaced.answers.must, '單區敲擊後亮燈');
assert.deepEqual(replaced.explicit, [replaced.answers.must]);
assert.equal(answer(replaced, 'budget', '').answers.budget, undefined);

const resources = createRequirement('我手上有一塊控制板，有兩週時間。', undefined, '校園議題投票台');
assert.equal(resources.direction, 'vote');
assert.ok(resources.resources.some(resource => resource.label === '控制板'));
assert.match(requirementChoices(resources).goal[0], /投票/);
console.log('PASS: nine requirement fields, known values, independent editing, choosing a goal, custom values and pending values.');
