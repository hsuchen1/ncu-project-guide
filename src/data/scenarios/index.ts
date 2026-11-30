import type { Direction } from '../exploration';
import type { ScenarioId } from '../workbench';
import { hakka } from './hakka';
import { panel } from './panel';
import { pingpong } from './pingpong';
import { quiz, reaction, vote } from './resourceKit';
import type { Scenario } from './types';

export type { Applicant, Candidate, Matching, Notice, Scenario, WorkbenchTarget } from './types';

export const scenarios: Record<ScenarioId, Scenario> = { pingpong, hakka, vote, reaction, quiz, panel };
export const scenarioIds = Object.keys(scenarios) as ScenarioId[];

/** Which workbench content an explored direction opens. Unmatched ideas keep the interactive-panel example. */
export function scenarioForDirection(direction: Direction | '' | undefined): ScenarioId {
  switch (direction) {
    case 'pingpong': case 'hakka': case 'vote': case 'reaction': case 'quiz': return direction;
    default: return 'panel';
  }
}

/** Projects listed in each demo account's menu. */
export const ownerProjects: { scenario: ScenarioId; state: string }[] = [
  { scenario: 'pingpong', state: '進行中・一年計畫' },
  { scenario: 'hakka', state: '進行中・找隊友' },
  { scenario: 'vote', state: '進行中・兩週活動' },
  { scenario: 'panel', state: '進行中' },
];
