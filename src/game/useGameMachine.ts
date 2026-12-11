import { useCallback, useEffect, useRef, useState } from 'react';
import { playEventSequence, playUnlocked, unlockAudio } from '../audio/engine';
import { getInstrumentForLevel } from '../audio/instruments';
import { getNoteById } from '../notation/figurenotes';
import {
  awardsForClearedLevel,
  awardsUnlockedByBestLevel,
  formatAwardToast,
  isValidThemeId,
  type KeyboardThemeId,
  type NewlyGrantedAwards,
} from './awards';
import {
  canUseFoundationListenReplay,
  CREDITS_PER_CORRECT_NOTE,
  isFreeListenReplay,
  LIFE_CREDIT_COST,
  MAX_LIVES,
  clampLives,
} from './economy';
import { onLocalLevelCleared, prepareAds } from '../monetization';
import {
  ADVANCED,
  getLevelConfig,
  isMaxLevel,
  MAX_LEVEL,
  requiredHarmonyLesson,
} from './levelRules';
import { generateSequenceFromKeys, pickOpenKeys, playbackOrder } from './sequence';
import {
  beatMsFromBpm,
  buildPracticeSequence,
  DEFAULT_PRACTICE,
  practiceOpenKeys,
  type PracticeSettings,
} from './practice';
import {
  AuthError,
  isLoggedIn,
  registerAccount,
  syncProfile,
  type AuthSession,
} from '../auth';
import {
  completeRegistration,
  isRegistered,
  saveRankingsNoticeSeen,
  shouldShowRankingsNotice,
  type RegistrationFormInput,
} from '../registration';
import type { PlayerAvatarConfig } from './avatar';
import {
  addLifetimeCredits,
  loadActiveThemeId,
  loadAvatarConfig,
  loadBestLevel,
  loadCredits,
  loadHarmonyLessonDone,
  loadLifetimeCredits,
  loadTutorialDone,
  loadUnlockedPortraitIds,
  loadUnlockedThemeIds,
  persistSessionProgress,
  saveActiveThemeId,
  saveAvatarConfig,
  saveBestLevel,
  saveCredits,
  saveHarmonyLessonDone,
  saveTutorialDone,
  saveUnlockedPortraitIds,
  saveUnlockedThemeIds,
} from './storage';
import { canEnterTournament, TOURNAMENT_UNLOCK_LEVEL } from '../tournament';
import type {
  GameState,
  HarmonyLessonKind,
  PendingAction,
  SequenceEvent,
  TutorialStep,
} from './types';

const HIGHLIGHT_MS = 420;

function syncAwardsFromBestLevel(bestLevel: number): {
  themeIds: Set<string>;
  portraitIds: Set<string>;
} {
  const themeIds = loadUnlockedThemeIds();
  const portraitIds = loadUnlockedPortraitIds();
  const earned = awardsUnlockedByBestLevel(bestLevel);
  for (const theme of earned.themes) themeIds.add(theme.id);
  for (const portrait of earned.portraits) portraitIds.add(portrait.id);
  saveUnlockedThemeIds(themeIds);
  saveUnlockedPortraitIds(portraitIds);
  return { themeIds, portraitIds };
}

function grantAwardsForLevel(
  level: number,
  themeIds: Set<string>,
  portraitIds: Set<string>,
): NewlyGrantedAwards {
  const fresh = awardsForClearedLevel(level);
  const newly: NewlyGrantedAwards = { themes: [], portraits: [] };
  for (const theme of fresh.themes) {
    if (!themeIds.has(theme.id)) {
      themeIds.add(theme.id);
      newly.themes.push(theme);
    }
  }
  for (const portrait of fresh.portraits) {
    if (!portraitIds.has(portrait.id)) {
      portraitIds.add(portrait.id);
      newly.portraits.push(portrait);
    }
  }
  if (newly.themes.length > 0 || newly.portraits.length > 0) {
    saveUnlockedThemeIds(themeIds);
    saveUnlockedPortraitIds(portraitIds);
  }
  return newly;
}

function resolveActiveTheme(
  stored: string,
  unlocked: Set<string>,
): KeyboardThemeId {
  if (isValidThemeId(stored) && unlocked.has(stored)) return stored;
  return 'classic';
}

function initialState(): GameState {
  const bestLevel = loadBestLevel();
  const { themeIds, portraitIds } = syncAwardsFromBestLevel(bestLevel);
  const activeThemeId = resolveActiveTheme(loadActiveThemeId(), themeIds);
  const needsRegistration = !isRegistered();
  return {
    mode: needsRegistration ? 'registration' : 'idle',
    phase: needsRegistration ? 'registration' : 'idle',
    level: 1,
    openKeys: [],
    sequence: [],
    inputIndex: 0,
    chordBuffer: [],
    attemptWrongCount: 0,
    attemptCorrectNotes: 0,
    lastLivesLost: 0,
    bestLevel,
    lives: MAX_LIVES,
    listenReplayCount: 0,
    credits: loadCredits(),
    lastCreditGain: 0,
    lastSequenceCreditGain: 0,
    lifeRestored: false,
    unlockedThemeIds: [...themeIds],
    unlockedPortraitIds: [...portraitIds],
    activeThemeId,
    avatarConfig: loadAvatarConfig(),
    awardToast: null,
    lastUnlockedPortraitId: null,
    highlightIds: [],
    feedback: 'none',
    tutorialStep: null,
    tutorialKeysTried: 0,
    pendingAction: null,
    harmonyLesson: null,
    pendingLevel: null,
    practice: null,
    showRankingsNotice:
      !needsRegistration &&
      shouldShowRankingsNotice(bestLevel, TOURNAMENT_UNLOCK_LEVEL),
    registrationBusy: false,
    registrationError: null,
  };
}

export function useGameMachine() {
  const [state, setState] = useState<GameState>(initialState);
  const abortRef = useRef<AbortController | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  const triedKeysRef = useRef<Set<string>>(new Set());
  stateRef.current = state;

  const clearHighlightTimer = useCallback(() => {
    if (highlightTimerRef.current != null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
  }, []);

  const flashKeys = useCallback(
    (ids: string[]) => {
      clearHighlightTimer();
      setState((s) => ({ ...s, highlightIds: ids }));
      highlightTimerRef.current = window.setTimeout(() => {
        setState((s) => ({ ...s, highlightIds: [] }));
        highlightTimerRef.current = null;
      }, HIGHLIGHT_MS);
    },
    [clearHighlightTimer],
  );

  const stopPlayback = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
      clearHighlightTimer();
    };
  }, [stopPlayback, clearHighlightTimer]);

  useEffect(() => {
    void prepareAds();
  }, []);

  const playCurrentSequence = useCallback(
    async (sequence: SequenceEvent[]) => {
      stopPlayback();
      const controller = new AbortController();
      abortRef.current = controller;

      setState((s) => ({
        ...s,
        phase: 'playing-sequence',
        feedback: 'none',
        inputIndex: 0,
        chordBuffer: [],
        lastCreditGain: 0,
    lastSequenceCreditGain: 0,
    lifeRestored: false,
      }));

      const timing = getLevelConfig(stateRef.current.level);
      const drill =
        stateRef.current.mode === 'drill' ? stateRef.current.practice : null;
      const beatMs = drill ? beatMsFromBpm(drill.bpm) : timing.beatMs;
      // sequence = answer order; playback may be reversed for elite levels.
      const heard = playbackOrder(sequence, drill ? false : timing.reverseAnswer);
      const events = heard.map((ev) =>
        ev.noteIds.map((id, i) => ({
          frequencyHz: getNoteById(id)?.frequencyHz ?? 440,
          instrument: ev.instruments[i] ?? getInstrumentForLevel(stateRef.current.level),
        })),
      );
      const durationsMs = heard.map((ev) =>
        Math.max(80, Math.round((ev.durationBeats || 1) * beatMs)),
      );

      try {
        await playEventSequence({
          events,
          durationsMs,
          noteDurationMs: drill ? beatMs : timing.noteDurationMs,
          onEventStart: () => {
            // Listen phase is ear-only — no key highlight hints.
          },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setState((s) => ({
            ...s,
            phase: 'user-input',
            highlightIds: [],
            chordBuffer: [],
          }));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setState((s) => ({ ...s, phase: 'retry', feedback: 'wrong', chordBuffer: [] }));
      }
    },
    [flashKeys, stopPlayback],
  );

  const beginFreePlay = useCallback(async () => {
    stopPlayback();
    await unlockAudio();
    setState((s) => ({
      ...s,
      mode: 'free-play',
      phase: 'free-play',
      openKeys: [],
      sequence: [],
      inputIndex: 0,
      chordBuffer: [],
      highlightIds: [],
      feedback: 'none',
      lastCreditGain: 0,
    lastSequenceCreditGain: 0,
    lifeRestored: false,
      tutorialStep: null,
      tutorialKeysTried: 0,
      pendingAction: null,
      harmonyLesson: null,
      pendingLevel: null,
    }));
  }, [stopPlayback]);

  const openPracticeSetup = useCallback(() => {
    stopPlayback();
    setState((s) => ({
      ...s,
      mode: 'drill',
      phase: 'drill-setup',
      practice: s.practice ?? DEFAULT_PRACTICE,
      sequence: [],
      openKeys: [],
      inputIndex: 0,
      chordBuffer: [],
      highlightIds: [],
      feedback: 'none',
      lastCreditGain: 0,
      lastSequenceCreditGain: 0,
      lifeRestored: false,
    }));
  }, [stopPlayback]);

  const beginDrill = useCallback(
    async (settings: PracticeSettings) => {
      stopPlayback();
      await unlockAudio();
      const openKeys = practiceOpenKeys(settings.tier);
      const sequence = buildPracticeSequence(openKeys, settings.noteCount);
      setState((s) => ({
        ...s,
        mode: 'drill',
        phase: 'practice',
        practice: settings,
        openKeys,
        sequence,
        inputIndex: 0,
        chordBuffer: [],
        attemptWrongCount: 0,
        attemptCorrectNotes: 0,
        lastLivesLost: 0,
        listenReplayCount: 0,
        highlightIds: [],
        feedback: 'none',
        lastCreditGain: 0,
        lastSequenceCreditGain: 0,
        lifeRestored: false,
        tutorialStep: null,
        tutorialKeysTried: 0,
        pendingAction: null,
        harmonyLesson: null,
        pendingLevel: null,
      }));
    },
    [stopPlayback],
  );

  const enterLevel = useCallback(
    async (level = 1, options?: { resetLives?: boolean }) => {
      stopPlayback();
      await unlockAudio();
      const config = getLevelConfig(level);
      const openKeys = pickOpenKeys(level, config.advancedPhase);
      const sequence = generateSequenceFromKeys(openKeys, config);
      setState((s) => ({
        ...s,
        mode: 'level',
        phase: 'practice',
        level,
        openKeys,
        sequence,
        inputIndex: 0,
        chordBuffer: [],
        attemptWrongCount: 0,
        attemptCorrectNotes: 0,
        lastLivesLost: 0,
        lives: options?.resetLives ? MAX_LIVES : s.lives,
        listenReplayCount: 0,
        highlightIds: [],
        feedback: 'none',
        lastCreditGain: 0,
        lastSequenceCreditGain: 0,
        lifeRestored: false,
        tutorialStep: null,
        tutorialKeysTried: 0,
        pendingAction: null,
        harmonyLesson: null,
        pendingLevel: null,
      }));
    },
    [stopPlayback],
  );

  const startHarmonyLesson = useCallback(
    (kind: HarmonyLessonKind, pendingLevel: number) => {
      stopPlayback();
      setState((s) => ({
        ...s,
        mode: 'harmony-lesson',
        phase: 'harmony-lesson',
        harmonyLesson: kind,
        pendingLevel,
        sequence: [],
        openKeys: [],
        highlightIds: [],
        chordBuffer: [],
        feedback: 'none',
      }));
    },
    [stopPlayback],
  );

  const prepareLevel = useCallback(
    async (level = 1, options?: { resetLives?: boolean }) => {
      const lesson = requiredHarmonyLesson(level);
      // Always teach triads before tetrads if somehow skipped.
      if (
        lesson === 'tetrad' &&
        !loadHarmonyLessonDone('triad')
      ) {
        startHarmonyLesson('triad', level);
        return;
      }
      if (lesson && !loadHarmonyLessonDone(lesson)) {
        startHarmonyLesson(lesson, level);
        return;
      }
      await enterLevel(level, options);
    },
    [enterLevel, startHarmonyLesson],
  );

  /** Game over: spend credits for exactly one life and stay on this level. */
  const continueWithLife = useCallback(() => {
    const current = stateRef.current;
    if (current.phase !== 'game-over') return;
    if (current.credits < LIFE_CREDIT_COST) return;
    const nextCredits = current.credits - LIFE_CREDIT_COST;
    const next: GameState = {
      ...current,
      credits: nextCredits,
      lives: 1,
      phase: 'practice',
      feedback: 'none',
      inputIndex: 0,
      chordBuffer: [],
      attemptWrongCount: 0,
      attemptCorrectNotes: 0,
      lastLivesLost: 0,
      lastCreditGain: 0,
      lastSequenceCreditGain: 0,
      lifeRestored: false,
      highlightIds: [],
      listenReplayCount: 0,
    };
    stateRef.current = next;
    saveCredits(nextCredits);
    setState(next);
  }, []);

  /** Game over: abandon the run and start level 1 with a full life bar. */
  const restartFromLevelOne = useCallback(() => {
    if (stateRef.current.phase !== 'game-over') return;
    void prepareLevel(1, { resetLives: true });
  }, [prepareLevel]);

  const completeHarmonyLesson = useCallback(async () => {
    const kind = stateRef.current.harmonyLesson;
    const nextLevel = stateRef.current.pendingLevel ?? stateRef.current.level;
    if (kind) saveHarmonyLessonDone(kind);
    // Re-run gate so triad → tetrad chains when jumping to L280+.
    await prepareLevel(nextLevel);
  }, [prepareLevel]);

  const playLevelSequence = useCallback(() => {
    const { sequence, phase } = stateRef.current;
    if (sequence.length === 0) return;
    if (phase !== 'practice' && phase !== 'retry') return;
    setState((s) => ({
      ...s,
      phase: 'listening',
      inputIndex: 0,
      chordBuffer: [],
      attemptWrongCount: 0,
      attemptCorrectNotes: 0,
      lastLivesLost: 0,
      feedback: 'none',
      lastCreditGain: 0,
      lastSequenceCreditGain: 0,
      lifeRestored: false,
      listenReplayCount: 0,
    }));
    window.setTimeout(() => {
      void playCurrentSequence(sequence);
    }, 250);
  }, [playCurrentSequence]);

  /**
   * L1–24: re-hear the same sequence.
   * First 3 replays are free; each further replay costs 1 life.
   */
  const listenAgainSequence = useCallback(() => {
    const current = stateRef.current;
    if (current.phase !== 'user-input') return;
    const isDrill = current.mode === 'drill';
    if (!isDrill && !canUseFoundationListenReplay(current.level)) return;
    if (current.sequence.length === 0) return;

    const free = isDrill || isFreeListenReplay(current.listenReplayCount);
    let nextLives = current.lives;
    if (!free) {
      nextLives = clampLives(current.lives - 1);
      if (nextLives <= 0) {
        stopPlayback();
        setState((s) => ({
          ...s,
          lives: 0,
          listenReplayCount: s.listenReplayCount + 1,
          phase: 'game-over',
          feedback: 'wrong',
          inputIndex: 0,
          chordBuffer: [],
          highlightIds: [],
          lastCreditGain: 0,
    lastSequenceCreditGain: 0,
    lifeRestored: false,
        }));
        return;
      }
    }

    const sequence = current.sequence;
    setState((s) => ({
      ...s,
      lives: nextLives,
      listenReplayCount: s.listenReplayCount + 1,
      phase: 'listening',
      inputIndex: 0,
      chordBuffer: [],
      attemptWrongCount: 0,
      attemptCorrectNotes: 0,
      highlightIds: [],
      feedback: 'none',
      lastCreditGain: 0,
      lastSequenceCreditGain: 0,
      lifeRestored: false,
    }));
    window.setTimeout(() => {
      void playCurrentSequence(sequence);
    }, 250);
  }, [playCurrentSequence, stopPlayback]);

  const finishTutorialAndContinue = useCallback(async () => {
    saveTutorialDone();
    const action = stateRef.current.pendingAction ?? 'level';
    if (action === 'free-play') {
      await beginFreePlay();
    } else {
      await prepareLevel(1, { resetLives: true });
    }
  }, [beginFreePlay, prepareLevel]);

  const startTutorial = useCallback(
    (pendingAction: PendingAction) => {
      stopPlayback();
      triedKeysRef.current = new Set();
      setState((s) => ({
        ...s,
        mode: 'tutorial',
        phase: 'tutorial',
        openKeys: [],
        sequence: [],
        inputIndex: 0,
        chordBuffer: [],
        highlightIds: [],
        feedback: 'none',
        lastCreditGain: 0,
    lastSequenceCreditGain: 0,
    lifeRestored: false,
        tutorialStep: 1,
        tutorialKeysTried: 0,
        pendingAction,
        harmonyLesson: null,
        pendingLevel: null,
      }));
    },
    [stopPlayback],
  );

  const startRegistration = useCallback(
    (pendingAction: PendingAction | null = null) => {
      stopPlayback();
      setState((s) => ({
        ...s,
        mode: 'registration',
        phase: 'registration',
        openKeys: [],
        sequence: [],
        highlightIds: [],
        feedback: 'none',
        awardToast: null,
        lastUnlockedPortraitId: null,
        tutorialStep: null,
        pendingAction,
        harmonyLesson: null,
        pendingLevel: null,
        registrationBusy: false,
        registrationError: null,
      }));
    },
    [stopPlayback],
  );

  const continueAfterRegistration = useCallback(
    async (action: PendingAction | null) => {
      if (!loadTutorialDone()) {
        startTutorial(action ?? 'level');
        return;
      }
      if (action === 'free-play') {
        await beginFreePlay();
        return;
      }
      if (action === 'level') {
        await prepareLevel(1, { resetLives: true });
        return;
      }
      setState((s) => ({
        ...s,
        mode: 'idle',
        phase: 'idle',
        pendingAction: null,
        registrationBusy: false,
        registrationError: null,
        showRankingsNotice: shouldShowRankingsNotice(
          s.bestLevel,
          TOURNAMENT_UNLOCK_LEVEL,
        ),
      }));
    },
    [beginFreePlay, prepareLevel, startTutorial],
  );

  const submitRegistration = useCallback(
    async (
      input: RegistrationFormInput,
      onAccountCreated?: (session: AuthSession) => void,
    ) => {
      setState((s) => ({
        ...s,
        registrationBusy: true,
        registrationError: null,
      }));
      try {
        const profile = await completeRegistration({
          displayName: input.displayName,
          geoConsent: input.geoConsent,
        });

        const current = stateRef.current;
        persistSessionProgress({
          credits: current.credits,
          bestLevel: current.bestLevel,
          lifetimeCredits: Math.max(
            loadLifetimeCredits(),
            current.credits,
          ),
          unlockedThemeIds: current.unlockedThemeIds,
          unlockedPortraitIds: current.unlockedPortraitIds,
          activeThemeId: current.activeThemeId,
        });

        if (input.createAccount) {
          const session = await registerAccount(
            {
              email: input.email,
              password: input.password,
              displayName: profile.displayName,
              countryCode: profile.geoConsent ? profile.countryCode ?? '' : '',
              geoConsent: profile.geoConsent,
            },
            {
              lifetimeCredits: loadLifetimeCredits(),
              bestLevel: current.bestLevel,
            },
          );
          onAccountCreated?.(session);
        }

        const action = stateRef.current.pendingAction;
        await continueAfterRegistration(action);
      } catch (err) {
        const message =
          err instanceof AuthError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Registreerimine ebaõnnestus';
        setState((s) => ({
          ...s,
          registrationBusy: false,
          registrationError: message,
        }));
      }
    },
    [continueAfterRegistration],
  );

  const dismissRankingsNotice = useCallback(() => {
    saveRankingsNoticeSeen();
    setState((s) => ({ ...s, showRankingsNotice: false }));
  }, []);

  const requestPlay = useCallback(
    (action: PendingAction) => {
      if (!isRegistered()) {
        startRegistration(action);
        return;
      }
      if (!loadTutorialDone()) {
        startTutorial(action);
        return;
      }
      if (action === 'free-play') {
        void beginFreePlay();
      } else {
        void prepareLevel(1, { resetLives: true });
      }
    },
    [beginFreePlay, prepareLevel, startRegistration, startTutorial],
  );

  const goIdle = useCallback(() => {
    stopPlayback();
    triedKeysRef.current = new Set();
    const registered = isRegistered();
    setState((s) => ({
      ...s,
      mode: registered ? 'idle' : 'registration',
      phase: registered ? 'idle' : 'registration',
      openKeys: [],
      sequence: [],
      inputIndex: 0,
      chordBuffer: [],
      lives: MAX_LIVES,
      highlightIds: [],
      feedback: 'none',
      lastCreditGain: 0,
    lastSequenceCreditGain: 0,
    lifeRestored: false,
      awardToast: null,
      lastUnlockedPortraitId: null,
      tutorialStep: null,
      tutorialKeysTried: 0,
      pendingAction: null,
      harmonyLesson: null,
      pendingLevel: null,
      registrationBusy: false,
      registrationError: null,
      showRankingsNotice: registered
        ? shouldShowRankingsNotice(s.bestLevel, TOURNAMENT_UNLOCK_LEVEL)
        : s.showRankingsNotice,
    }));
  }, [stopPlayback]);

  const openCollection = useCallback(() => {
    stopPlayback();
    setState((s) => ({
      ...s,
      mode: 'collection',
      phase: 'collection',
      openKeys: [],
      sequence: [],
      highlightIds: [],
      feedback: 'none',
      awardToast: null,
      lastUnlockedPortraitId: null,
      tutorialStep: null,
      pendingAction: null,
      harmonyLesson: null,
      pendingLevel: null,
    }));
  }, [stopPlayback]);

  const openSettings = useCallback(() => {
    stopPlayback();
    setState((s) => ({
      ...s,
      mode: 'settings',
      phase: 'settings',
      openKeys: [],
      sequence: [],
      highlightIds: [],
      feedback: 'none',
      awardToast: null,
      lastUnlockedPortraitId: null,
      tutorialStep: null,
      pendingAction: null,
      harmonyLesson: null,
      pendingLevel: null,
    }));
  }, [stopPlayback]);

  const setAvatarConfig = useCallback((config: PlayerAvatarConfig) => {
    saveAvatarConfig(config);
    setState((s) => ({ ...s, avatarConfig: config }));
  }, []);

  const openAuth = useCallback(() => {
    if (!canEnterTournament(stateRef.current.bestLevel)) return;
    stopPlayback();
    setState((s) => ({
      ...s,
      mode: 'auth',
      phase: 'auth',
      openKeys: [],
      sequence: [],
      highlightIds: [],
      feedback: 'none',
      awardToast: null,
      lastUnlockedPortraitId: null,
      tutorialStep: null,
      pendingAction: null,
      harmonyLesson: null,
      pendingLevel: null,
    }));
  }, [stopPlayback]);

  const openRanking = useCallback(() => {
    if (!canEnterTournament(stateRef.current.bestLevel)) return;
    if (!isLoggedIn()) {
      openAuth();
      return;
    }
    stopPlayback();
    setState((s) => ({
      ...s,
      mode: 'ranking',
      phase: 'ranking',
      openKeys: [],
      sequence: [],
      highlightIds: [],
      feedback: 'none',
      awardToast: null,
      lastUnlockedPortraitId: null,
      tutorialStep: null,
      pendingAction: null,
      harmonyLesson: null,
      pendingLevel: null,
    }));
  }, [openAuth, stopPlayback]);

  const openTournament = useCallback(() => {
    if (!isRegistered()) {
      startRegistration(null);
      return;
    }
    if (!canEnterTournament(stateRef.current.bestLevel)) return;
    if (!isLoggedIn()) {
      openAuth();
      return;
    }
    stopPlayback();
    const best = stateRef.current.bestLevel;
    setState((s) => ({
      ...s,
      mode: 'tournament',
      phase: 'tournament',
      openKeys: [],
      sequence: [],
      highlightIds: [],
      feedback: 'none',
      awardToast: null,
      lastUnlockedPortraitId: null,
      tutorialStep: null,
      pendingAction: null,
      harmonyLesson: null,
      pendingLevel: null,
      showRankingsNotice: shouldShowRankingsNotice(best, TOURNAMENT_UNLOCK_LEVEL)
        ? true
        : s.showRankingsNotice,
    }));
  }, [openAuth, startRegistration, stopPlayback]);

  const pushLifetimeSync = useCallback(() => {
    if (!isLoggedIn()) return;
    void syncProfile({
      lifetimeCredits: loadLifetimeCredits(),
      bestLevel: stateRef.current.bestLevel,
    });
  }, []);

  const applyCreditsDelta = useCallback((delta: number) => {
    setState((s) => {
      const next = Math.max(0, s.credits + Math.floor(delta));
      saveCredits(next);
      return {
        ...s,
        credits: next,
        lastCreditGain: delta > 0 ? delta : 0,
      };
    });
  }, []);

  const trySpendCredits = useCallback((amount: number): boolean => {
    const current = stateRef.current.credits;
    if (amount <= 0) return true;
    if (current < amount) return false;
    const next = current - amount;
    saveCredits(next);
    setState((s) => ({ ...s, credits: next, lastCreditGain: 0 }));
    return true;
  }, []);

  const setActiveTheme = useCallback((themeId: KeyboardThemeId) => {
    const current = stateRef.current;
    if (!current.unlockedThemeIds.includes(themeId)) return;
    saveActiveThemeId(themeId);
    setState((s) => ({ ...s, activeThemeId: themeId }));
  }, []);

  const advanceTutorial = useCallback(async () => {
    const current = stateRef.current;
    if (current.phase !== 'tutorial' || current.tutorialStep == null) return;

    if (current.tutorialStep === 1) {
      setState((s) => ({ ...s, tutorialStep: 2 }));
      return;
    }

    if (current.tutorialStep === 2) {
      setState((s) => ({ ...s, tutorialStep: 3 }));
      return;
    }

    if (current.tutorialStep === 3) {
      await unlockAudio();
      setState((s) => ({ ...s, tutorialStep: 4, tutorialKeysTried: 0 }));
      triedKeysRef.current = new Set();
      return;
    }

    if (current.tutorialStep === 4 && current.tutorialKeysTried > 0) {
      await finishTutorialAndContinue();
    }
  }, [finishTutorialAndContinue]);

  const advanceAfterSuccess = useCallback(() => {
    const cleared = stateRef.current.level;
    const next = Math.min(MAX_LEVEL, cleared + 1);
    if (isMaxLevel(cleared)) return;
    setState((s) => ({ ...s, awardToast: null, lastUnlockedPortraitId: null }));
    if (cleared < ADVANCED.tournaments) {
      void onLocalLevelCleared();
    }
    void prepareLevel(next);
  }, [prepareLevel]);

  /** After a failed attempt: lose lives for wrongs, new sequence, retry or game-over. */
  const settleFailedAttempt = useCallback(
    (wrongCount: number, credits?: number) => {
      const current = stateRef.current;
      const livesLost = Math.max(1, wrongCount);
      const nextLives = clampLives(current.lives - livesLost);
      const config = getLevelConfig(current.level);
      const sequence = generateSequenceFromKeys(current.openKeys, config);
      const nextCredits = credits ?? current.credits;

      if (nextLives <= 0) {
        setState((s) => ({
          ...s,
          credits: nextCredits,
          lives: 0,
          lastLivesLost: livesLost,
          attemptWrongCount: 0,
          attemptCorrectNotes: 0,
          phase: 'game-over',
          feedback: 'wrong',
          inputIndex: 0,
          chordBuffer: [],
          sequence,
          lastCreditGain: 0,
          lastSequenceCreditGain: 0,
          lifeRestored: false,
        }));
        return;
      }

      setState((s) => ({
        ...s,
        credits: nextCredits,
        lives: nextLives,
        lastLivesLost: livesLost,
        attemptWrongCount: 0,
        attemptCorrectNotes: 0,
        phase: 'retry',
        feedback: 'wrong',
        inputIndex: 0,
        chordBuffer: [],
        sequence,
        lastCreditGain: 0,
        lastSequenceCreditGain: 0,
        lifeRestored: false,
      }));
    },
    [],
  );

  /** Wrong answer: continue the round when multiple notes remain; otherwise settle. */
  const handleWrongAnswer = useCallback(() => {
    const current = stateRef.current;
    const totalNotes = current.sequence.reduce(
      (sum, ev) => sum + ev.noteIds.length,
      0,
    );
    const nextWrong = current.attemptWrongCount + 1;
    const nextIndex = current.inputIndex + 1;
    const roundFinished = nextIndex >= current.sequence.length;

    // Single-note round: fail immediately.
    if (totalNotes <= 1) {
      settleFailedAttempt(nextWrong);
      return;
    }

    if (roundFinished) {
      settleFailedAttempt(nextWrong);
      return;
    }

    setState((s) => ({
      ...s,
      attemptWrongCount: nextWrong,
      inputIndex: nextIndex,
      chordBuffer: [],
      feedback: 'wrong',
      lastCreditGain: 0,
    }));
  }, [settleFailedAttempt]);

  const finishSuccessfulAttempt = useCallback(
    (nextCredits: number, correctNotes: number) => {
      const current = stateRef.current;
      saveBestLevel(current.level);
      const clearedMax = isMaxLevel(current.level);
      const themeIds = new Set(current.unlockedThemeIds);
      const portraitIds = new Set(current.unlockedPortraitIds);
      // A replay from level 1 does not grant awards already earned.
      // A new record still unlocks that level's award.
      const isNewRecord = current.level > current.bestLevel;
      const newly = isNewRecord
        ? grantAwardsForLevel(current.level, themeIds, portraitIds)
        : { themes: [], portraits: [] };
      const toast = formatAwardToast(newly);
      const nextBest = Math.max(current.bestLevel, current.level);
      const unlockNotice = shouldShowRankingsNotice(
        nextBest,
        TOURNAMENT_UNLOCK_LEVEL,
      );
      const sequenceGain = correctNotes * CREDITS_PER_CORRECT_NOTE;
      const lifeRestored = current.lives < MAX_LIVES;
      setState((s) => ({
        ...s,
        credits: nextCredits,
        lastCreditGain: sequenceGain,
        lastSequenceCreditGain: sequenceGain,
        lifeRestored,
        lives: clampLives(current.lives + 1),
        phase: clearedMax ? 'campaign-complete' : 'success',
        feedback: 'success',
        inputIndex: current.sequence.length,
        chordBuffer: [],
        attemptWrongCount: 0,
        attemptCorrectNotes: correctNotes,
        lastLivesLost: 0,
        bestLevel: nextBest,
        unlockedThemeIds: [...themeIds],
        unlockedPortraitIds: [...portraitIds],
        awardToast: toast,
        lastUnlockedPortraitId: newly.portraits[0]?.id ?? null,
        showRankingsNotice: unlockNotice ? true : s.showRankingsNotice,
      }));
    },
    [],
  );

  const handleKeyPress = useCallback(
    (noteId: string) => {
      const note = getNoteById(noteId);
      if (!note) return;

      const current = stateRef.current;
      const instrument = getInstrumentForLevel(
        current.mode === 'level' ? current.level : 1,
      );

      if (current.phase === 'tutorial' && current.tutorialStep === 4) {
        flashKeys([noteId]);
        playUnlocked({ frequencyHz: note.frequencyHz, instrument: 'piano' });
        triedKeysRef.current.add(noteId);
        setState((s) => ({
          ...s,
          tutorialKeysTried: triedKeysRef.current.size,
        }));
        return;
      }

      if (current.phase === 'free-play') {
        flashKeys([noteId]);
        playUnlocked({ frequencyHz: note.frequencyHz, instrument: 'piano' });
        return;
      }

      if (current.phase === 'practice' || current.phase === 'retry') {
        if (!current.openKeys.includes(noteId)) return;
        flashKeys([noteId]);
        playUnlocked({ frequencyHz: note.frequencyHz, instrument });
        return;
      }

      if (current.phase !== 'user-input') return;
      if (!current.openKeys.includes(noteId)) return;

      if (current.mode === 'drill') {
        const event = current.sequence[current.inputIndex];
        if (!event) return;
        flashKeys([noteId]);
        playUnlocked({ frequencyHz: note.frequencyHz, instrument: 'piano' });
        const expected = event.noteIds[0];
        if (noteId !== expected) {
          setState((s) => ({
            ...s,
            phase: 'retry',
            feedback: 'wrong',
            inputIndex: 0,
            chordBuffer: [],
            attemptWrongCount: 0,
            highlightIds: [],
            lastCreditGain: 0,
            lastLivesLost: 0,
          }));
          return;
        }
        const nextIndex = current.inputIndex + 1;
        if (nextIndex >= current.sequence.length) {
          const settings = current.practice ?? DEFAULT_PRACTICE;
          const openKeys =
            current.openKeys.length > 0
              ? current.openKeys
              : practiceOpenKeys(settings.tier);
          setState((s) => ({
            ...s,
            phase: 'practice',
            feedback: 'success',
            sequence: buildPracticeSequence(openKeys, settings.noteCount),
            inputIndex: 0,
            chordBuffer: [],
            attemptWrongCount: 0,
            attemptCorrectNotes: 0,
            highlightIds: [],
            lastCreditGain: 0,
            lastLivesLost: 0,
            listenReplayCount: 0,
          }));
          return;
        }
        setState((s) => ({
          ...s,
          inputIndex: nextIndex,
          chordBuffer: [],
          feedback: 'correct',
          lastCreditGain: 0,
        }));
        return;
      }

      const event = current.sequence[current.inputIndex];
      if (!event) return;
      const config = getLevelConfig(current.level);

      flashKeys([noteId]);

      const voiceIndex = event.noteIds.indexOf(noteId);
      const voiceInstrument =
        voiceIndex >= 0
          ? (event.instruments[voiceIndex] ?? instrument)
          : instrument;
      playUnlocked({ frequencyHz: note.frequencyHz, instrument: voiceInstrument });

      let isWrong = false;
      if (config.orderedChord && event.noteIds.length > 1) {
        const expectedNext = event.noteIds[current.chordBuffer.length];
        isWrong = noteId !== expectedNext;
      } else {
        isWrong =
          !event.noteIds.includes(noteId) ||
          current.chordBuffer.includes(noteId);
      }

      if (isWrong) {
        handleWrongAnswer();
        return;
      }

      const nextBuffer = [...current.chordBuffer, noteId];
      const gain = CREDITS_PER_CORRECT_NOTE;
      const nextCredits = current.credits + gain;
      const nextCorrect = current.attemptCorrectNotes + 1;
      saveCredits(nextCredits);
      addLifetimeCredits(gain);
      if (isLoggedIn()) {
        window.setTimeout(() => {
          void syncProfile({
            lifetimeCredits: loadLifetimeCredits(),
            bestLevel: Math.max(current.bestLevel, current.level),
          });
        }, 400);
      }

      const chordComplete = nextBuffer.length >= event.noteIds.length;
      if (!chordComplete) {
        setState((s) => ({
          ...s,
          chordBuffer: nextBuffer,
          credits: nextCredits,
          attemptCorrectNotes: nextCorrect,
          lastCreditGain: gain,
          feedback: 'correct',
        }));
        return;
      }

      const nextIndex = current.inputIndex + 1;
      if (nextIndex >= current.sequence.length) {
        if (current.attemptWrongCount > 0) {
          // Completed the round with earlier misses — fail attempt, keep credits.
          settleFailedAttempt(current.attemptWrongCount, nextCredits);
          return;
        }
        finishSuccessfulAttempt(nextCredits, nextCorrect);
        return;
      }

      setState((s) => ({
        ...s,
        credits: nextCredits,
        attemptCorrectNotes: nextCorrect,
        lastCreditGain: gain,
        phase: 'user-input',
        feedback: 'correct',
        inputIndex: nextIndex,
        chordBuffer: [],
      }));
    },
    [flashKeys, handleWrongAnswer, settleFailedAttempt, finishSuccessfulAttempt],
  );

  const inputLocked =
    state.phase === 'playing-sequence' ||
    state.phase === 'listening' ||
    state.phase === 'success' ||
    state.phase === 'campaign-complete' ||
    state.phase === 'idle' ||
    state.phase === 'game-over' ||
    state.phase === 'harmony-lesson' ||
    state.phase === 'collection' ||
    state.phase === 'settings' ||
    state.phase === 'drill-setup' ||
    state.phase === 'tournament' ||
    state.phase === 'registration' ||
    state.phase === 'ranking' ||
    state.phase === 'auth' ||
    (state.phase === 'tutorial' && state.tutorialStep !== 4);

  return {
    state,
    inputLocked,
    goIdle,
    openCollection,
    openSettings,
    setAvatarConfig,
    openTournament,
    openRanking,
    openAuth,
    startRegistration: () => startRegistration(null),
    pushLifetimeSync,
    applyCreditsDelta,
    trySpendCredits,
    setActiveTheme,
    requestPlay,
    startFreePlay: () => requestPlay('free-play'),
    startLevel: () => requestPlay('level'),
    openPracticeSetup,
    beginDrill,
    playLevelSequence,
    listenAgainSequence,
    continueWithLife,
    restartFromLevelOne,
    advanceAfterSuccess,
    advanceTutorial,
    completeHarmonyLesson,
    submitRegistration,
    dismissRankingsNotice,
    handleKeyPress,
  };
}

export type { TutorialStep };
