export {
  playNote,
  playSequence,
  playHarmony,
  playEventSequence,
  unlockAudio,
  playUnlocked,
  setMasterVolume,
  getMasterVolume,
  type PlayNoteOptions,
  type PlaySequenceOptions,
  type HarmonyVoice,
  type PlayEventSequenceOptions,
  type InstrumentId,
} from './engine';

export {
  getInstrumentForLevel,
  getInstrumentPreset,
  getUnlockedInstruments,
  pickDistinctGroupInstruments,
  type InstrumentPreset,
} from './instruments';
