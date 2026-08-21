import pkg from '../package.json';

export const SITE = {
  name: 'TB–ARCADE',
  version: pkg.version,
  url: 'https://games.tysonbarnes.co.uk',
  title: 'TB–ARCADE — Six Microgames for Dead Time',
  description: 'Six fast browser games designed for mobile. No account, no ads, offline ready.'
} as const;
