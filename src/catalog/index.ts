export type { CatalogEvent, CatalogMelody, MusicalStyle } from './types';
export { MUSICAL_STYLES } from './types';
export {
  CAMPAIGN_MELODIES,
  CLASSICAL_MELODIES,
  FOLK_MELODIES,
  melodiesByStyle,
} from './melodies';
export {
  getDominantStyle,
  getStyleForLevel,
  getStyleWeights,
  pickStyle,
  stylesWithPositiveWeight,
  type StyleWeights,
} from './styles';
export {
  clampSequenceToOpenKeys,
  melodyFitsOpenKeys,
  pitchesWithinOpenKeys,
  pitchSetMidiSpan,
  sequenceFullyInRange,
} from './validate';
export {
  pickCatalogMelody,
  queryCatalogMelodies,
  renderCatalogMelody,
  trySelectCatalogSequence,
} from './select';
