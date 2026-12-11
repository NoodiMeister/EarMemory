import { useState } from 'react';
import {
  AVATAR_GENDERS,
  AVATAR_STYLES,
  type AvatarGender,
  type AvatarStyle,
  type PlayerAvatarConfig,
} from '../game/avatar';
import { t } from '../i18n';
import { getCountry } from '../ranking';
import type { PlayerRegistration } from '../registration';
import { PlayerAvatar } from './PlayerAvatar';

interface SettingsProps {
  avatarConfig: PlayerAvatarConfig;
  registration: PlayerRegistration;
  displayName: string;
  portraitCount: number;
  onSaveAvatar: (config: PlayerAvatarConfig) => void;
  onBack: () => void;
}

function styleLabel(
  style: AvatarStyle,
  strings: ReturnType<typeof t>,
): string {
  switch (style) {
    case 'classical':
      return strings.avatarStyleClassical;
    case 'baroque':
      return strings.avatarStyleBaroque;
    case 'rock':
      return strings.avatarStyleRock;
    case 'metal':
      return strings.avatarStyleMetal;
    case 'techno':
      return strings.avatarStyleTechno;
    case 'indie':
      return strings.avatarStyleIndie;
    case 'folk':
      return strings.avatarStyleFolk;
  }
}

function genderLabel(
  gender: AvatarGender,
  strings: ReturnType<typeof t>,
): string {
  return gender === 'boy' ? strings.avatarGenderBoy : strings.avatarGenderGirl;
}

export function Settings({
  avatarConfig,
  registration,
  displayName,
  portraitCount,
  onSaveAvatar,
  onBack,
}: SettingsProps) {
  const strings = t();
  const [draft, setDraft] = useState<PlayerAvatarConfig>(avatarConfig);
  const name = displayName.trim() || strings.playerGuest;
  const countryCode = registration.geoConsent
    ? registration.countryCode
    : null;
  const country = countryCode ? getCountry(countryCode) : undefined;

  const setGender = (gender: AvatarGender) => {
    const next = { ...draft, gender };
    setDraft(next);
    onSaveAvatar(next);
  };

  const setStyle = (style: AvatarStyle) => {
    const next = { ...draft, style };
    setDraft(next);
    onSaveAvatar(next);
  };

  return (
    <section className="settings" aria-label={strings.settingsTitle}>
      <h2 className="tutorial-heading">{strings.settingsTitle}</h2>
      <p className="tutorial-body">{strings.settingsLead}</p>

      <div className="settings-avatar-editor">
        <div className="settings-avatar-preview" aria-hidden="true">
          <PlayerAvatar name={name} avatarConfig={draft} size="lg" />
        </div>

        <fieldset className="settings-fieldset">
          <legend>{strings.avatarGenderLegend}</legend>
          <div className="settings-choice-row" role="group">
            {AVATAR_GENDERS.map((gender) => (
              <button
                key={gender}
                type="button"
                className={`settings-choice${
                  draft.gender === gender ? ' is-selected' : ''
                }`}
                aria-pressed={draft.gender === gender}
                onClick={() => setGender(gender)}
              >
                {genderLabel(gender, strings)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="settings-fieldset">
          <legend>{strings.avatarStyleLegend}</legend>
          <div className="settings-choice-row settings-choice-row--wrap" role="group">
            {AVATAR_STYLES.map((style) => (
              <button
                key={style}
                type="button"
                className={`settings-choice${
                  draft.style === style ? ' is-selected' : ''
                }`}
                aria-pressed={draft.style === style}
                onClick={() => setStyle(style)}
              >
                {styleLabel(style, strings)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="settings-user-traits" aria-label={strings.settingsUserTraits}>
        <h3 className="settings-user-traits-title">{strings.settingsUserTraits}</h3>
        <div className="settings-user-card">
          <PlayerAvatar name={name} avatarConfig={draft} size="md" />
          <div className="settings-user-meta">
            <p className="settings-user-name">
              <span className="menu-account-label">{strings.menuPlayer}</span>
              {name}
            </p>
            <p className="settings-user-detail">
              <span className="menu-account-label">{strings.menuCountry}</span>
              {country?.nameEt ??
                (countryCode || strings.menuCountryUnknown)}
            </p>
            <p className="settings-user-detail">
              <span className="menu-account-label">{strings.menuAwards}</span>
              {strings.menuAwardsCount.replace('{n}', String(portraitCount))}
            </p>
            <p className="settings-user-detail">
              <span className="menu-account-label">{strings.avatarIdentity}</span>
              {`${genderLabel(draft.gender, strings)} · ${styleLabel(draft.style, strings)}`}
            </p>
          </div>
        </div>
      </div>

      <button type="button" className="btn btn-ghost" onClick={onBack}>
        {strings.backToMenu}
      </button>
    </section>
  );
}
