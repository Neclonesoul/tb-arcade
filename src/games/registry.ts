export const gameIds = ['void-drop', 'reactor', 'signal', 'stack-01', 'lane-90', 'orbit'] as const;
export type GameId = (typeof gameIds)[number];

export interface GameMeta {
  readonly id: GameId;
  readonly number: string;
  readonly title: string;
  readonly mechanic: string;
  readonly description: string;
  readonly unit: string;
  readonly accent: string;
  readonly version: string;
}

export const games: readonly GameMeta[] = [
  { id: 'void-drop', number: '01', title: 'VOID DROP', mechanic: 'Tap left or right. Avoid everything.', description: 'Fall through an endless structure. Thread the gaps and survive the descent.', unit: 'M', accent: '#7df9d0', version: '1.0.0' },
  { id: 'reactor', number: '02', title: 'REACTOR', mechanic: 'Tap inside the safe zone.', description: 'Stabilise an increasingly volatile control system with precise timing.', unit: 'STABLE', accent: '#ffbf69', version: '1.0.0' },
  { id: 'signal', number: '03', title: 'SIGNAL', mechanic: 'Watch the transmission. Repeat it.', description: 'Receive and reproduce a growing sequence of visual signals.', unit: 'SEQ', accent: '#9cb8ff', version: '1.0.0' },
  { id: 'stack-01', number: '04', title: 'STACK//01', mechanic: 'Tap to place. Build higher.', description: 'Align moving sections and build a precision structure.', unit: 'LEVEL', accent: '#f299ff', version: '1.0.0' },
  { id: 'lane-90', number: '05', title: 'LANE/90', mechanic: "Move lanes. Don't hit anything.", description: 'Read the road, change lanes and keep moving north.', unit: 'KM', accent: '#ff876f', version: '1.0.0' },
  { id: 'orbit', number: '06', title: 'ORBIT', mechanic: 'Tap to thrust. Stay in orbit.', description: 'Hold a fragile satellite inside the safe orbital band.', unit: 'ORBITS', accent: '#78d4ff', version: '1.0.0' }
] as const;

export function getGame(id: string): GameMeta | undefined {
  return games.find((game) => game.id === id);
}
