import { useState } from 'react';
import { t } from '../i18n';
import type { RegistrationFormInput } from '../registration';

export type { RegistrationFormInput };

interface RegistrationProps {
  initialName?: string;
  submitting?: boolean;
  error?: string | null;
  onSubmit: (input: RegistrationFormInput) => void;
}

export function Registration({
  initialName = '',
  submitting = false,
  error = null,
  onSubmit,
}: RegistrationProps) {
  const strings = t();
  const [displayName, setDisplayName] = useState(initialName);
  const [geoConsent, setGeoConsent] = useState(false);
  const [createAccount, setCreateAccount] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const nameOk = createAccount
    ? displayName.trim().length >= 2
    : displayName.trim().length > 0;
  const accountOk =
    !createAccount ||
    (email.includes('@') && password.trim().length >= 8);
  const canSubmit = nameOk && accountOk && !submitting;

  return (
    <section className="registration" aria-label={strings.registrationTitle}>
      <h2 className="tutorial-heading">{strings.registrationTitle}</h2>
      <p className="tutorial-body">{strings.registrationLead}</p>

      <label className="tournament-field">
        <span>{strings.registrationName}</span>
        <input
          type="text"
          maxLength={24}
          autoComplete="nickname"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          disabled={submitting}
        />
      </label>

      <fieldset className="registration-consent">
        <legend className="visually-hidden">{strings.registrationGeoLegend}</legend>
        <label className="registration-check">
          <input
            type="checkbox"
            checked={geoConsent}
            onChange={(e) => setGeoConsent(e.target.checked)}
            disabled={submitting}
          />
          <span>{strings.registrationGeoConsent}</span>
        </label>
        <ul className="registration-purposes">
          <li>{strings.registrationPurposeResearch}</li>
          <li>{strings.registrationPurposeRankings}</li>
        </ul>
        <p className="registration-geo-note">{strings.registrationGeoNote}</p>
        <p className="registration-geo-note">{strings.registrationRankingsWhen}</p>
      </fieldset>

      <fieldset className="registration-consent">
        <legend className="visually-hidden">{strings.registrationAccountLegend}</legend>
        <label className="registration-check">
          <input
            type="checkbox"
            checked={createAccount}
            onChange={(e) => setCreateAccount(e.target.checked)}
            disabled={submitting}
          />
          <span>{strings.registrationCreateAccount}</span>
        </label>
        <p className="registration-geo-note">{strings.registrationCreateAccountHint}</p>

        {createAccount ? (
          <>
            <label className="tournament-field">
              <span>{strings.authEmail}</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
            </label>
            <label className="tournament-field">
              <span>{strings.authPassword}</span>
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                minLength={8}
                required
              />
            </label>
          </>
        ) : null}
      </fieldset>

      {error ? <p className="tournament-warn">{error}</p> : null}

      <div className="tutorial-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!canSubmit}
          onClick={() =>
            onSubmit({
              displayName: displayName.trim(),
              geoConsent,
              createAccount,
              email: email.trim(),
              password,
            })
          }
        >
          {submitting
            ? strings.registrationSaving
            : createAccount
              ? strings.registrationSubmitWithAccount
              : strings.registrationSubmit}
        </button>
      </div>
    </section>
  );
}
