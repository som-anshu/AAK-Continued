/**
 * Source registry and provenance helpers.
 *
 * Every rule in registry/rules.json must cite one of these source ids. The
 * license field is copied from the upstream repository as observed during
 * research (see research/SOURCES.md for the evidence).
 */

export const SOURCES = [
  {
    id: 'independent-research',
    name: 'AAK-Continued independent research',
    url: 'https://github.com/',
    license: 'GPL-3.0-only',
    redistributable: true,
    notes: 'Rules written from first principles against controlled fixtures.',
  },
  {
    id: 'aak-original',
    name: 'Anti-Adblock Killer (reek/anti-adblock-killer)',
    url: 'https://github.com/reek/anti-adblock-killer',
    license: 'CC-BY-SA-4.0',
    redistributable: true,
    notes: 'Share-alike: adapted rules keep CC BY-SA 4.0 attribution in filters/NOTICE.',
  },
  {
    id: 'ffa',
    name: 'Fuck Fuckadblock (bogachenkove/fuckfuckadblock)',
    url: 'https://github.com/bogachenkove/fuckfuckadblock',
    license: 'MIT',
    redistributable: true,
    notes: 'Archived upstream in 2025; only individually reviewed rules are reused.',
  },
  {
    id: 'aak-cont',
    name: 'AAK-Cont (xuhaiyang1234/AAK-Cont, GitLab)',
    url: 'https://gitlab.com/xuhaiyang1234/AAK-Cont',
    license: 'GPL-3.0-only',
    redistributable: true,
    notes: 'GPL-3.0. Consulted for architecture and userscript ideas; no wholesale import.',
  },
  {
    id: 'nanocore',
    name: 'NanoCore / Nano Defender (NanoAdblocker/NanoCore)',
    url: 'https://github.com/NanoAdblocker/NanoCore',
    license: 'GPL-3.0-only',
    redistributable: true,
    notes: 'Archived 2020. Used as a historical reference only.',
  },
  {
    id: 'ubo-docs',
    name: 'uBlock Origin documentation',
    url: 'https://github.com/gorhill/uBlock/wiki',
    license: 'GPL-3.0-only',
    redistributable: false,
    notes: 'Syntax reference; no content is copied.',
  },
];

export const SOURCE_IDS = new Set(SOURCES.map((source) => source.id));

export function getSource(id) {
  return SOURCES.find((source) => source.id === id) ?? null;
}

export function validateSources(ids) {
  const errors = [];
  for (const id of ids) {
    if (!SOURCE_IDS.has(id)) errors.push(`unknown source id: ${id}`);
  }
  return errors;
}
