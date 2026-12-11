/**
 * Collectible awards: keyboard themes + composer/jazz portraits.
 *
 * Classical: every 3 cleared levels from L3 (3, 6, 9, …) — see composerCards.ts
 * Jazz: every 5 levels from tetrad gate (280).
 */

import type { MotifNote } from '../audio/motifs';
import { ADVANCED } from './levelRules';
import { COMPOSER_CARDS } from './composerCards';

export type KeyboardThemeId =
  | 'classic'
  | 'figurenote'
  | 'clarinet'
  | 'vibraphone'
  | 'harmony'
  | 'jazz';

export type PortraitKind = 'classical' | 'jazz';

export interface KeyboardTheme {
  id: KeyboardThemeId;
  title: string;
  /** 0 = available from the start. */
  unlockLevel: number;
}

export interface PortraitAward {
  id: string;
  kind: PortraitKind;
  title: string;
  years: string;
  unlockLevel: number;
  imageSrc: string;
  /** Optional educational fact (classical cards). */
  fact?: string;
  /** Optional work label for the listen button. */
  workTitle?: string;
  /** Optional short synthesized motif (≤30s). */
  motif?: readonly MotifNote[];
  /** Optional PD recording clip (≤30s), e.g. /awards/audio/beethoven.mp3 */
  audioSrc?: string;
}

export interface NewlyGrantedAwards {
  themes: KeyboardTheme[];
  portraits: PortraitAward[];
}

export const KEYBOARD_THEMES: readonly KeyboardTheme[] = [
  { id: 'classic', title: 'Klassikaline', unlockLevel: 0 },
  { id: 'figurenote', title: 'Figuurnoodid', unlockLevel: 24 },
  { id: 'clarinet', title: 'Klarnetipuit', unlockLevel: 24 },
  { id: 'vibraphone', title: 'Vibrafon', unlockLevel: 35 },
  { id: 'harmony', title: 'Harmoonia', unlockLevel: ADVANCED.triad },
  { id: 'jazz', title: 'Jazz-öö', unlockLevel: ADVANCED.tetrad },
] as const;

/** Classical composers — every 3 levels from L3, with fact + motif. */
export const CLASSICAL_PORTRAITS: readonly PortraitAward[] = COMPOSER_CARDS.map(
  (card) => ({
    id: card.id,
    kind: 'classical' as const,
    title: card.title,
    years: card.years,
    unlockLevel: card.unlockLevel,
    imageSrc: card.imageSrc,
    fact: card.fact,
    workTitle: card.workTitle,
    motif: card.motif,
    audioSrc: card.audioSrc ?? `/awards/audio/${card.id}.mp3`,
  }),
);

/** Jazz artists — every 5 levels from tetrad gate (280). */
export const JAZZ_PORTRAITS: readonly PortraitAward[] = [
  { id: 'armstrong', kind: 'jazz', title: 'Louis Armstrong', years: '1901–1971', unlockLevel: 280, imageSrc: '/awards/jazz/armstrong.svg', fact: 'Armstrongi trompet ja hääl tegid jazzist maailmamuusika.' },
  { id: 'ellington', kind: 'jazz', title: 'Duke Ellington', years: '1899–1974', unlockLevel: 285, imageSrc: '/awards/jazz/ellington.svg', fact: 'Ellington kirjutas tuhandeid lugusid big bandile — „Take the A Train“ on klassika.' },
  { id: 'holiday', kind: 'jazz', title: 'Billie Holiday', years: '1915–1959', unlockLevel: 290, imageSrc: '/awards/jazz/holiday.svg', fact: 'Holiday muutis fraasi ja emotsiooni — üks laul võis kõlada nagu terviklik lugu.' },
  { id: 'parker', kind: 'jazz', title: 'Charlie Parker', years: '1920–1955', unlockLevel: 295, imageSrc: '/awards/jazz/parker.svg', fact: 'Parker ehk „Bird“ oli bebopi sabakuul — kiirus, harmoonia, uued teed.' },
  { id: 'gillespie', kind: 'jazz', title: 'Dizzy Gillespie', years: '1917–1993', unlockLevel: 300, imageSrc: '/awards/jazz/gillespie.svg', fact: 'Gillespie ühendas bebopi ja Afrokuba rütmid — trompet kõveraks painutatud naeratusega.' },
  { id: 'davis', kind: 'jazz', title: 'Miles Davis', years: '1926–1991', unlockLevel: 305, imageSrc: '/awards/jazz/davis.svg', fact: 'Davis muutis jazzi korduvalt: cool, modal, fusion — alati üks samm ees.' },
  { id: 'coltrane', kind: 'jazz', title: 'John Coltrane', years: '1926–1967', unlockLevel: 310, imageSrc: '/awards/jazz/coltrane.svg', fact: 'Coltrane otsis saksofonil „hinge“: „A Love Supreme“ on vaimne tipp.' },
  { id: 'monk', kind: 'jazz', title: 'Thelonious Monk', years: '1917–1982', unlockLevel: 315, imageSrc: '/awards/jazz/monk.svg', fact: 'Monki nurgeline klaver ja peatumised õpetasid, et vaikus on ka muusika.' },
  { id: 'mingus', kind: 'jazz', title: 'Charles Mingus', years: '1922–1979', unlockLevel: 320, imageSrc: '/awards/jazz/mingus.svg', fact: 'Mingus ühendas gospelit, bluusi ja modernismi — bass kui orkestri süda.' },
  { id: 'fitzgerald', kind: 'jazz', title: 'Ella Fitzgerald', years: '1917–1996', unlockLevel: 325, imageSrc: '/awards/jazz/fitzgerald.svg', fact: 'Ella „First Lady of Song“ — skatt ja intonatsioon, mida kutsuti „täiuslikuks“.' },
  { id: 'peterson', kind: 'jazz', title: 'Oscar Peterson', years: '1925–2007', unlockLevel: 330, imageSrc: '/awards/jazz/peterson.svg', fact: 'Petersoni klaverivirtuoosus ühendas swingt ja klassikalist tehnikat.' },
  { id: 'blakey', kind: 'jazz', title: 'Art Blakey', years: '1919–1990', unlockLevel: 335, imageSrc: '/awards/jazz/blakey.svg', fact: 'Blakey Jazz Messengers oli kool: paljud legendid kasvasid tema trummirütmis.' },
  { id: 'rollins', kind: 'jazz', title: 'Sonny Rollins', years: '1930–', unlockLevel: 340, imageSrc: '/awards/jazz/rollins.svg', fact: 'Rollins on saksofoni „koloss“ — pikad soolod, mis kõlavad nagu jutustus.' },
  { id: 'evans', kind: 'jazz', title: 'Bill Evans', years: '1929–1980', unlockLevel: 345, imageSrc: '/awards/jazz/evans.svg', fact: 'Evansi trio muutis klaveritrio dialoogiks — pehme harmoonia, sügav ruum.' },
  { id: 'hancock', kind: 'jazz', title: 'Herbie Hancock', years: '1940–', unlockLevel: 350, imageSrc: '/awards/jazz/hancock.svg', fact: 'Hancock liikus post-bopist elektroonikani — „Chameleon“ avas funk-jazzi ukse.' },
  { id: 'corea', kind: 'jazz', title: 'Chick Corea', years: '1941–2021', unlockLevel: 355, imageSrc: '/awards/jazz/corea.svg', fact: 'Corea ühendas jazzi, ladina rütme ja klassikat — Return to Forever tõi fusioni.' },
  { id: 'jarrett', kind: 'jazz', title: 'Keith Jarrett', years: '1945–', unlockLevel: 360, imageSrc: '/awards/jazz/jarrett.svg', fact: 'Jarretti sooloklaveri improvisatsioonid (nt Köln) on peaaegu meditatiivsed kontserdid.' },
  { id: 'marsalis', kind: 'jazz', title: 'Wynton Marsalis', years: '1961–', unlockLevel: 365, imageSrc: '/awards/jazz/marsalis.svg', fact: 'Marsalis tõi jazzi Lincoln Centerisse ja õpetas uut põlvkonda traditsiooni kaudu.' },
  { id: 'shorter', kind: 'jazz', title: 'Wayne Shorter', years: '1933–2023', unlockLevel: 370, imageSrc: '/awards/jazz/shorter.svg', fact: 'Shorteri kompositsioonid (Weather Report, Miles) on jazzi „luule“.' },
  { id: 'jones', kind: 'jazz', title: 'Quincy Jones', years: '1933–2024', unlockLevel: 375, imageSrc: '/awards/jazz/jones.svg', fact: 'Quincy ühendas jazzi, popi ja produkteerimise — sild stuudio ja lava vahel.' },
] as const;

export const ALL_PORTRAITS: readonly PortraitAward[] = [
  ...CLASSICAL_PORTRAITS,
  ...JAZZ_PORTRAITS,
];

const THEME_BY_ID = new Map(KEYBOARD_THEMES.map((t) => [t.id, t]));
const PORTRAIT_BY_ID = new Map(ALL_PORTRAITS.map((p) => [p.id, p]));

export function getThemeById(id: string): KeyboardTheme | undefined {
  return THEME_BY_ID.get(id as KeyboardThemeId);
}

export function getPortraitById(id: string): PortraitAward | undefined {
  return PORTRAIT_BY_ID.get(id);
}

export function isValidThemeId(id: string): id is KeyboardThemeId {
  return THEME_BY_ID.has(id as KeyboardThemeId);
}

/** Awards whose unlock level equals the cleared level. */
export function awardsForClearedLevel(level: number): NewlyGrantedAwards {
  const n = Math.floor(level);
  return {
    themes: KEYBOARD_THEMES.filter((t) => t.unlockLevel === n && t.unlockLevel > 0),
    portraits: ALL_PORTRAITS.filter((p) => p.unlockLevel === n),
  };
}

/** All awards that should be unlocked given a best cleared level. */
export function awardsUnlockedByBestLevel(bestLevel: number): NewlyGrantedAwards {
  const n = Math.max(0, Math.floor(bestLevel));
  return {
    themes: KEYBOARD_THEMES.filter((t) => t.unlockLevel > 0 && t.unlockLevel <= n),
    portraits: ALL_PORTRAITS.filter((p) => p.unlockLevel <= n),
  };
}

export function formatAwardToast(granted: NewlyGrantedAwards): string | null {
  const names = [
    ...granted.themes.map((t) => t.title),
    ...granted.portraits.map((p) => p.title),
  ];
  if (names.length === 0) return null;
  if (names.length === 1) return `Uus auhind: ${names[0]}`;
  return `Uued auhinnad: ${names.join(', ')}`;
}

/** Note letter class for figurenote-coloured white keys (C–B / C5). */
export function figurenoteLetterClass(noteId: string): string {
  const letter = noteId.charAt(0);
  if (letter === 'C') return 'fn-c';
  if (letter === 'D') return 'fn-d';
  if (letter === 'E') return 'fn-e';
  if (letter === 'F') return 'fn-f';
  if (letter === 'G') return 'fn-g';
  if (letter === 'A') return 'fn-a';
  if (letter === 'B') return 'fn-b';
  return '';
}
