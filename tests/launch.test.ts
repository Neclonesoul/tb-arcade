import { describe, expect, it } from 'vitest';
import { runOptionsFromUrl } from '@/lib/v2/launch';

describe('ranked launch boundary', () => {
  it('accepts only bounded matching mode configuration', () => { const options = runOptionsFromUrl('void-drop', new URL('https://games.tysonbarnes.co.uk/games/void-drop/?mode=daily-descent&seed=1a2b3c4d&challenge=daily%3A2026-08-21&expires=2026-08-22T00%3A00%3A00Z')); expect(options).toMatchObject({ mode: 'daily-descent', ranked: true, seed: '1a2b3c4d' }); });
  it('falls back to classic when a mode belongs to another game', () => { expect(runOptionsFromUrl('orbit', new URL('https://games.tysonbarnes.co.uk/games/orbit/?mode=meltdown'))).toEqual({ mode: 'classic' }); });
  it('allows unranked practice without pretending it is official', () => { expect(runOptionsFromUrl('signal', new URL('https://games.tysonbarnes.co.uk/games/signal/?mode=burst'))).toMatchObject({ mode: 'burst', ranked: false }); });
});
