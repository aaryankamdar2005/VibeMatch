import { createAvatar } from '@dicebear/core';
import { avataaars } from '@dicebear/collection';

/**
 * 10 Snapchat / Bitmoji-style human avatars generated locally with DiceBear `avataaars`.
 * Zero external image requests — renders as crisp isolated SVG data URIs in both
 * React components and Leaflet divIcon map markers (avoids SVG <defs> ID collisions).
 */
const AVATAR_SPECS = [
  {
    id: 'fox',
    label: 'Maya',
    seed: 'maya-vibe-01',
    backgroundColor: ['b6e3f4'],
  },
  {
    id: 'cat',
    label: 'Leo',
    seed: 'leo-vibe-02',
    backgroundColor: ['c0aede'],
  },
  {
    id: 'panda',
    label: 'Zoya',
    seed: 'zoya-vibe-03',
    backgroundColor: ['ffdfbf'],
  },
  {
    id: 'owl',
    label: 'Dev',
    seed: 'dev-vibe-04',
    backgroundColor: ['d1d4f9'],
  },
  {
    id: 'astro',
    label: 'Riya',
    seed: 'riya-vibe-05',
    backgroundColor: ['ffd5dc'],
  },
  {
    id: 'robot',
    label: 'Kai',
    seed: 'kai-vibe-06',
    backgroundColor: ['b8f2e6'],
  },
  {
    id: 'ghost',
    label: 'Tara',
    seed: 'tara-vibe-07',
    backgroundColor: ['fde4a6'],
  },
  {
    id: 'bear',
    label: 'Omar',
    seed: 'omar-vibe-08',
    backgroundColor: ['c7e9c0'],
  },
  {
    id: 'frog',
    label: 'Nina',
    seed: 'nina-vibe-09',
    backgroundColor: ['f5c6ec'],
  },
  {
    id: 'wolf',
    label: 'Sam',
    seed: 'sam-vibe-10',
    backgroundColor: ['a8d8ff'],
  },
];

export const AVATAR_OPTIONS = AVATAR_SPECS.map((spec) => {
  const dataUri = createAvatar(avataaars, {
    seed: spec.seed,
    backgroundColor: spec.backgroundColor,
    backgroundType: ['solid'],
    size: 64,
    radius: 50,
  }).toDataUri();

  return {
    id: spec.id,
    label: spec.label,
    dataUri,
  };
});

export const AVATAR_MAP = AVATAR_OPTIONS.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});

export function getAvatarSvgString(avatarId, size = 30) {
  const item = AVATAR_MAP[avatarId];
  if (!item) return null;
  return `<img src="${item.dataUri}" alt="" width="${size}" height="${size}" style="display:block;width:100%;height:100%;object-fit:cover;border-radius:999px" />`;
}
