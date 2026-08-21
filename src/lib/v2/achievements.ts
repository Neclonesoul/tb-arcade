import type { GameId } from '@/games/registry';
import type { GameRecordV2, ProgressionState } from './model';

type Criterion =
  | { type: 'total-runs'; value: number }
  | { type: 'distinct-days'; value: number }
  | { type: 'all-games' }
  | { type: 'records'; value: number }
  | { type: 'daily'; value: number }
  | { type: 'weekly'; value: number }
  | { type: 'game-runs'; game: GameId; value: number }
  | { type: 'game-score'; game: GameId; value: number }
  | { type: 'game-perfects'; game: GameId; value: number }
  | { type: 'game-mastery'; game: GameId; value: number };

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  arc: number;
  criterion: Criterion;
}

const general: readonly AchievementDefinition[] = [
  { id: 'first-contact', title: 'FIRST CONTACT', description: 'Complete your first run.', arc: 60, criterion: { type: 'total-runs', value: 1 } },
  { id: 'dead-time', title: 'DEAD TIME', description: 'Complete 25 runs.', arc: 90, criterion: { type: 'total-runs', value: 25 } },
  { id: 'pocket-machine', title: 'POCKET MACHINE', description: 'Complete 100 runs.', arc: 180, criterion: { type: 'total-runs', value: 100 } },
  { id: 'arcade-regular', title: 'ARCADE REGULAR', description: 'Play on seven different days.', arc: 140, criterion: { type: 'distinct-days', value: 7 } },
  { id: 'all-systems', title: 'ALL SYSTEMS', description: 'Play all six games.', arc: 120, criterion: { type: 'all-games' } },
  { id: 'record-maker', title: 'RECORD MAKER', description: 'Set ten personal records.', arc: 120, criterion: { type: 'records', value: 10 } },
  { id: 'daily-signal', title: 'DAILY SIGNAL', description: 'Complete one daily challenge.', arc: 90, criterion: { type: 'daily', value: 1 } },
  { id: 'seven-days', title: 'SEVEN DAYS', description: 'Complete seven daily challenges.', arc: 180, criterion: { type: 'daily', value: 7 } },
  { id: 'arcade-six', title: 'ARCADE SIX', description: 'Complete a weekly challenge.', arc: 220, criterion: { type: 'weekly', value: 1 } }
];

const gameNames: Record<GameId, string> = { 'void-drop': 'VOID', reactor: 'CORE', signal: 'SIGNAL', 'stack-01': 'STACK', 'lane-90': 'LANE', orbit: 'ORBIT' };
const scoreTargets: Record<GameId, readonly [number, number]> = {
  'void-drop': [1000, 4000], reactor: [1800, 5000], signal: [9, 18], 'stack-01': [18, 35], 'lane-90': [50, 200], orbit: [7, 25]
};

const gameAchievements: AchievementDefinition[] = (Object.keys(gameNames) as GameId[]).flatMap((game) => {
  const name = gameNames[game];
  const targets = scoreTargets[game];
  return [
    { id: `${game}-online`, title: `${name} ONLINE`, description: `Complete a ${name} run.`, arc: 50, criterion: { type: 'game-runs', game, value: 1 } },
    { id: `${game}-operator`, title: `${name} OPERATOR`, description: `Complete 20 ${name} runs.`, arc: 100, criterion: { type: 'game-runs', game, value: 20 } },
    { id: `${game}-threshold`, title: `${name} THRESHOLD`, description: `Reach the first ${name} performance threshold.`, arc: 100, criterion: { type: 'game-score', game, value: targets[0] } },
    { id: `${game}-deep`, title: `${name} DEEP`, description: `Reach the advanced ${name} threshold.`, arc: 180, criterion: { type: 'game-score', game, value: targets[1] } },
    { id: `${game}-precision`, title: `${name} PRECISION`, description: `Record 20 perfect events in ${name}.`, arc: 140, criterion: { type: 'game-perfects', game, value: 20 } },
    { id: `${game}-master`, title: `${name} MASTER`, description: `Reach mastery 8 in ${name}.`, arc: 240, criterion: { type: 'game-mastery', game, value: 8 } }
  ];
});

export const achievements: readonly AchievementDefinition[] = [...general, ...gameAchievements];

export interface AchievementFacts { progression: ProgressionState; games: Partial<Record<GameId, GameRecordV2>> }

function met(criterion: Criterion, facts: AchievementFacts): boolean {
  const records = Object.values(facts.games);
  switch (criterion.type) {
    case 'total-runs': return records.reduce((sum, record) => sum + record.plays, 0) >= criterion.value;
    case 'distinct-days': return facts.progression.playDates.length >= criterion.value;
    case 'all-games': return records.filter((record) => record.plays > 0).length === 6;
    case 'records': return facts.progression.records >= criterion.value;
    case 'daily': return facts.progression.dailyCompletions.length >= criterion.value;
    case 'weekly': return facts.progression.weeklyCompletions.length >= criterion.value;
    case 'game-runs': return (facts.games[criterion.game]?.plays ?? 0) >= criterion.value;
    case 'game-score': return (facts.games[criterion.game]?.best ?? 0) >= criterion.value;
    case 'game-perfects': return (facts.games[criterion.game]?.perfects ?? 0) >= criterion.value;
    case 'game-mastery': return (facts.games[criterion.game]?.mastery ?? 0) >= criterion.value;
  }
}

export function evaluateAchievements(facts: AchievementFacts): string[] {
  const current = new Set(facts.progression.unlockedAchievements);
  return achievements.filter((definition) => !current.has(definition.id) && met(definition.criterion, facts)).map((definition) => definition.id);
}

export function achievementById(id: string): AchievementDefinition | undefined { return achievements.find((item) => item.id === id); }
