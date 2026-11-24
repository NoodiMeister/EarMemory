import { useState } from 'react';
import {
  AuthError,
  loginAccount,
  registerAccount,
  type AuthSession,
} from '../auth';
import { loadRegistration } from '../registration';
import { captureGeoOnce } from '../registration/geo';
import { saveDisplayName } from '../tournament/identity';
import { t } from '../i18n';

interface RegisterScreenProps {
  lifetimeCredits: number;
  bestLevel: number;
  onSuccess: (session: AuthSession) => void;
  onBack: () => void;
}

export function RegisterScreen({
  lifetimeCredits,
  bestLevel,
  onSuccess,
  onBack,
}: RegisterScreenProps) {
  const strings = t();
  const prior = loadRegistration();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [displayName, setDisplayName] = useState(prior.displayName || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [geoConsent, setGeoConsent] = useState(prior.geoConsent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') {
        const session = await loginAccount({ email, password });
        saveDisplayName(session.user.displayName);
        onSuccess(session);
        return;
      }

      let countryCode = '';
      if (geoConsent) {
        if (prior.geoCapturedOnce && prior.countryCode) {
          countryCode = prior.countryCode;
        } else {
          const geo = await captureGeoOnce();
          countryCode = geo?.countryCode ?? '';
        }
      }

      const session = await registerAccount(
        {
          email,
          password,
          displayName,
          countryCode,
          geoConsent,
        },
        { lifetimeCredits, bestLevel },
      );
      saveDisplayName(session.user.displayName);
      onSuccess(session);
    } catch (err) {
      if (err instanceof AuthError) setError(err.message);
      else setError(strings.authUnknownError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-panel" aria-label={strings.authTitle}>
      <h2 className="tutorial-heading">{strings.authTitle}</h2>
      <p className="tutorial-body">{strings.authLead}</p>

      <div className="auth-tabs">
        <button
          type="button"
          className={`btn btn-ghost${mode === 'register' ? ' is-active' : ''}`}
          onClick={() => setMode('register')}
        >
          {strings.authRegisterTab}
        </button>
        <button
          type="button"
          className={`btn btn-ghost${mode === 'login' ? ' is-active' : ''}`}
          onClick={() => setMode('login')}
        >
          {strings.authLoginTab}
        </button>
      </div>

      <form
        className="auth-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {mode === 'register' ? (
          <>
            <label className="tournament-field">
              <span>{strings.authDisplayName}</span>
              <input
                type="text"
                maxLength={24}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                minLength={2}
              />
            </label>

            <fieldset className="registration-consent">
              <legend className="visually-hidden">{strings.registrationGeoLegend}</legend>
              <label className="registration-check">
                <input
                  type="checkbox"
                  checked={geoConsent}
                  onChange={(e) => setGeoConsent(e.target.checked)}
                  disabled={
                    busy || Boolean(prior.geoConsent && prior.countryCode)
                  }
                />
                <span>{strings.registrationGeoConsent}</span>
              </label>
              <ul className="registration-purposes">
                <li>{strings.registrationPurposeResearch}</li>
                <li>{strings.registrationPurposeRankings}</li>
              </ul>
              <p className="registration-geo-note">{strings.registrationGeoNote}</p>
              {prior.geoConsent && prior.countryCode ? (
                <p className="registration-geo-note">
                  {strings.authGeoAlreadyCaptured.replace(
                    '{country}',
                    prior.countryCode,
                  )}
                </p>
              ) : null}
            </fieldset>
          </>
        ) : null}

        <label className="tournament-field">
          <span>{strings.authEmail}</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="tournament-field">
          <span>{strings.authPassword}</span>
          <input
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
        </label>

        {error ? <p className="tournament-warn">{error}</p> : null}

        <div className="tutorial-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {mode === 'register' ? strings.authRegisterSubmit : strings.authLoginSubmit}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            {strings.backToMenu}
          </button>
        </div>
      </form>
    </section>
  );
}
