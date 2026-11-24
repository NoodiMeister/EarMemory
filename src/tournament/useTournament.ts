import { useCallback, useEffect, useRef, useState } from 'react';
import { playEventSequence, playUnlocked, unlockAudio } from '../audio/engine';
import { getInstrumentForLevel } from '../audio/instruments';
import { getLevelConfig } from '../game/levelRules';
import type { SequenceEvent } from '../game/types';
import { getNoteById } from '../notation/figurenotes';
import { BotTournamentSession } from './botSession';
import { getOrCreatePlayerId, loadDisplayName, saveDisplayName } from './identity';
import { applyWrongPenalty, scoreForCorrectEvent } from './scoring';
import { generateTournamentSequence, tournamentOpenKeys } from './sequence';
import {
  TOURNAMENT_STAKE_OPTIONS,
  type ClientMessage,
  type ServerMessage,
  type TournamentPhase,
  type TournamentPlayer,
  type TournamentResult,
  type TournamentStake,
} from './types';
import { getTournamentWsUrl, TournamentWsClient } from './wsClient';

export interface TournamentViewState {
  phase: TournamentPhase;
  mode: 'online' | 'demo' | null;
  players: TournamentPlayer[];
  pot: number;
  countdownMs: number | null;
  roomId: string | null;
  sequence: SequenceEvent[];
  openKeys: string[];
  inputIndex: number;
  chordBuffer: string[];
  highlightIds: string[];
  score: number;
  matchListening: boolean;
  result: TournamentResult | null;
  error: string | null;
  displayName: string;
  stake: TournamentStake;
  stakeOptions: readonly TournamentStake[];
}

type Transport = {
  send: (msg: ClientMessage) => void;
  dispose: () => void;
  onMessage: (listener: (msg: ServerMessage) => void) => () => void;
};

const HIGHLIGHT_MS = 420;

const initialView = (): TournamentViewState => ({
  phase: 'idle',
  mode: null,
  players: [],
  pot: 0,
  countdownMs: null,
  roomId: null,
  sequence: [],
  openKeys: tournamentOpenKeys(),
  inputIndex: 0,
  chordBuffer: [],
  highlightIds: [],
  score: 0,
  matchListening: false,
  result: null,
  error: null,
  displayName: loadDisplayName(),
  stake: 0,
  stakeOptions: TOURNAMENT_STAKE_OPTIONS,
});

export function useTournament(onCreditsDelta: (delta: number) => void) {
  const [view, setView] = useState<TournamentViewState>(initialView);
  const transportRef = useRef<Transport | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);
  const eventStartedAtRef = useRef<number>(0);
  const highlightTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const scoreRef = useRef(0);
  const creditsAppliedRef = useRef(false);

  const clearHighlight = useCallback(() => {
    if (highlightTimerRef.current != null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
  }, []);

  const flashKeys = useCallback(
    (ids: string[]) => {
      clearHighlight();
      setView((s) => ({ ...s, highlightIds: ids }));
      highlightTimerRef.current = window.setTimeout(() => {
        setView((s) => ({ ...s, highlightIds: [] }));
        highlightTimerRef.current = null;
      }, HIGHLIGHT_MS);
    },
    [clearHighlight],
  );

  const stopPlayback = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const disposeTransport = useCallback(() => {
    unsubRef.current?.();
    unsubRef.current = null;
    transportRef.current?.dispose();
    transportRef.current = null;
    stopPlayback();
    clearHighlight();
  }, [clearHighlight, stopPlayback]);

  useEffect(() => () => disposeTransport(), [disposeTransport]);

  const playMatchSequence = useCallback(
    async (sequence: SequenceEvent[]) => {
      stopPlayback();
      await unlockAudio();
      const controller = new AbortController();
      abortRef.current = controller;
      setView((s) => ({
        ...s,
        phase: 'match',
        matchListening: true,
        inputIndex: 0,
        chordBuffer: [],
      }));

      const timing = getLevelConfig(280);
      const events = sequence.map((ev) =>
        ev.noteIds.map((id, i) => ({
          frequencyHz: getNoteById(id)?.frequencyHz ?? 440,
          instrument: ev.instruments[i] ?? getInstrumentForLevel(280),
        })),
      );
      const durationsMs = sequence.map((ev) =>
        Math.max(80, Math.round((ev.durationBeats ?? 1) * timing.beatMs)),
      );

      try {
        await playEventSequence({
          events,
          durationsMs,
          noteDurationMs: timing.noteDurationMs,
          onEventStart: () => {
            // Listen phase is ear-only — no key highlight hints.
          },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          eventStartedAtRef.current = performance.now();
          setView((s) => ({
            ...s,
            matchListening: false,
            highlightIds: [],
            chordBuffer: [],
          }));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setView((s) => ({
          ...s,
          matchListening: false,
          error: 'Esitus katkes',
        }));
      }
    },
    [flashKeys, stopPlayback],
  );

  const handleServerMessage = useCallback(
    (msg: ServerMessage, mode: 'online' | 'demo') => {
      if (msg.type === 'lobby_update') {
        setView((s) => ({
          ...s,
          phase: msg.countdownMs != null ? 'countdown' : 'lobby',
          mode,
          players: msg.players,
          pot: msg.pot,
          countdownMs: msg.countdownMs,
          roomId: msg.roomId,
          error: null,
        }));
        return;
      }
      if (msg.type === 'match_start') {
        scoreRef.current = 0;
        creditsAppliedRef.current = false;
        const sequence =
          msg.sequence.length > 0
            ? msg.sequence
            : generateTournamentSequence(msg.seed, msg.level || 280);
        setView((s) => ({
          ...s,
          phase: 'match',
          mode,
          sequence,
          pot: msg.pot,
          score: 0,
          inputIndex: 0,
          chordBuffer: [],
          result: null,
        }));
        void playMatchSequence(sequence);
        return;
      }
      if (msg.type === 'leaderboard') {
        setView((s) => ({ ...s, players: msg.players }));
        return;
      }
      if (msg.type === 'match_result') {
        const result: TournamentResult = {
          pot: msg.pot,
          winnerId: msg.winnerId,
          winnerName: msg.winnerName,
          creditDelta: msg.creditDelta,
          rankings: msg.rankings,
          mode,
        };
        setView((s) => ({
          ...s,
          phase: 'result',
          result,
          players: msg.rankings,
          matchListening: false,
        }));
        if (!creditsAppliedRef.current && msg.creditDelta !== 0) {
          creditsAppliedRef.current = true;
          onCreditsDelta(msg.creditDelta);
        }
        return;
      }
      if (msg.type === 'error') {
        setView((s) => ({ ...s, phase: 'error', error: msg.message }));
      }
    },
    [onCreditsDelta, playMatchSequence],
  );

  const setDisplayName = useCallback((name: string) => {
    saveDisplayName(name);
    setView((s) => ({ ...s, displayName: loadDisplayName() }));
  }, []);

  const setStake = useCallback((stake: TournamentStake) => {
    setView((s) => ({ ...s, stake }));
  }, []);

  const join = useCallback(
    async (stake: TournamentStake, displayName: string) => {
      disposeTransport();
      saveDisplayName(displayName);
      scoreRef.current = 0;
      creditsAppliedRef.current = false;
      setView({
        ...initialView(),
        phase: 'connecting',
        stake,
        displayName: loadDisplayName(),
      });

      const playerId = getOrCreatePlayerId();
      const name = loadDisplayName();
      const wsUrl = getTournamentWsUrl();

      const startBot = () => {
        const bot = new BotTournamentSession();
        const unsub = bot.onMessage((m) => handleServerMessage(m, 'demo'));
        unsubRef.current = () => {
          unsub();
          bot.dispose();
        };
        transportRef.current = bot;
        bot.send({ type: 'join', playerId, name, stake });
        setView((s) => ({ ...s, phase: 'lobby', mode: 'demo' }));
      };

      if (!wsUrl) {
        startBot();
        return;
      }

      try {
        const client = new TournamentWsClient(wsUrl);
        await client.connect();
        const unsub = client.onMessage((m) => handleServerMessage(m, 'online'));
        unsubRef.current = unsub;
        transportRef.current = client;
        client.send({ type: 'join', playerId, name, stake });
        setView((s) => ({ ...s, phase: 'lobby', mode: 'online' }));
      } catch {
        startBot();
      }
    },
    [disposeTransport, handleServerMessage],
  );

  const leave = useCallback(() => {
    transportRef.current?.send({ type: 'leave' });
    disposeTransport();
    setView(initialView());
  }, [disposeTransport]);

  const handleKeyPress = useCallback(
    (noteId: string) => {
      const current = viewRef.current;
      if (current.phase !== 'match' || current.matchListening) return;
      if (current.result) return;

      const note = getNoteById(noteId);
      if (!note) return;
      if (!current.openKeys.includes(noteId)) return;

      const event = current.sequence[current.inputIndex];
      if (!event) return;

      flashKeys([noteId]);
      const voiceIndex = event.noteIds.indexOf(noteId);
      const instrument =
        voiceIndex >= 0
          ? (event.instruments[voiceIndex] ?? getInstrumentForLevel(280))
          : getInstrumentForLevel(280);
      playUnlocked({ frequencyHz: note.frequencyHz, instrument });

      const wrong =
        !event.noteIds.includes(noteId) || current.chordBuffer.includes(noteId);

      if (wrong) {
        const nextScore = applyWrongPenalty(scoreRef.current);
        scoreRef.current = nextScore;
        transportRef.current?.send({ type: 'progress', score: nextScore });
        const nextIndex = current.inputIndex + 1;
        eventStartedAtRef.current = performance.now();
        setView((s) => ({
          ...s,
          score: nextScore,
          inputIndex: nextIndex,
          chordBuffer: [],
        }));
        if (nextIndex >= current.sequence.length) {
          transportRef.current?.send({ type: 'finish', score: nextScore });
        }
        return;
      }

      const nextBuffer = [...current.chordBuffer, noteId];
      if (nextBuffer.length < event.noteIds.length) {
        setView((s) => ({ ...s, chordBuffer: nextBuffer }));
        return;
      }

      const elapsed = performance.now() - eventStartedAtRef.current;
      const gain = scoreForCorrectEvent(elapsed);
      const nextScore = scoreRef.current + gain;
      scoreRef.current = nextScore;
      transportRef.current?.send({ type: 'progress', score: nextScore });

      const nextIndex = current.inputIndex + 1;
      eventStartedAtRef.current = performance.now();
      setView((s) => ({
        ...s,
        score: nextScore,
        inputIndex: nextIndex,
        chordBuffer: [],
      }));
      if (nextIndex >= current.sequence.length) {
        transportRef.current?.send({ type: 'finish', score: nextScore });
      }
    },
    [flashKeys],
  );

  const inputLocked =
    view.phase !== 'match' ||
    view.matchListening ||
    view.result != null ||
    (view.sequence.length > 0 && view.inputIndex >= view.sequence.length);

  return {
    view,
    inputLocked,
    setDisplayName,
    setStake,
    join,
    leave,
    handleKeyPress,
  };
}
