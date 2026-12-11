import type { AuthSession } from '../auth';
import { logoutAccount } from '../auth';
import type { PlayerAvatarConfig } from '../game/avatar';
import { t } from '../i18n';
import { getCountry } from '../ranking';
import type { PlayerRegistration } from '../registration';
import { isRegistered } from '../registration';
import { PlayerAvatar } from './PlayerAvatar';

interface MenuAccountProps {
  registration: PlayerRegistration;
  authSession: AuthSession | null;
  avatarConfig: PlayerAvatarConfig;
  portraitCount?: number;
  onLogin: () => void;
  onRegister: () => void;
  onLogout: () => void;
  onOpenCollection?: () => void;
  onOpenSettings?: () => void;
}

export function MenuAccount({
  registration,
  authSession,
  avatarConfig,
  portraitCount = 0,
  onLogin,
  onRegister,
  onLogout,
  onOpenCollection,
  onOpenSettings,
}: MenuAccountProps) {
  const strings = t();
  const registered = isRegistered();
  const countryCode =
    authSession?.user.countryCode ||
    (registration.geoConsent ? registration.countryCode : null) ||
    '';
  const country = countryCode ? getCountry(countryCode) : undefined;
  const displayName =
    authSession?.user.displayName ||
    registration.displayName ||
    '';
  const name = displayName.trim() || strings.playerGuest;

  return (
    <section className="menu-account" aria-label={strings.menuAccountLabel}>
      {registered || authSession ? (
        <div className="menu-account-info">
          <div className="menu-account-identity">
            <PlayerAvatar name={name} avatarConfig={avatarConfig} size="md" />
            <div className="menu-account-identity-text">
              <p className="menu-account-name">
                <span className="menu-account-label">{strings.menuPlayer}</span>
                {name}
              </p>
              <p className="menu-account-country">
                <span className="menu-account-label">{strings.menuCountry}</span>
                {country?.nameEt ??
                  (countryCode || strings.menuCountryUnknown)}
              </p>
              {registered ? (
                <p className="menu-account-awards">
                  <span className="menu-account-label">{strings.menuAwards}</span>
                  {strings.menuAwardsCount.replace(
                    '{n}',
                    String(portraitCount),
                  )}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : (
        <p className="menu-account-lead">
          {strings.menuAccountGuest}
          <span className="menu-account-demo-note">{strings.menuDemoNoPersist}</span>
        </p>
      )}

      <div className="menu-account-actions">
        {!registered ? (
          <button type="button" className="btn btn-secondary" onClick={onRegister}>
            {strings.menuOpenRegistration}
          </button>
        ) : null}
        {registered && onOpenSettings ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onOpenSettings}
          >
            {strings.menuOpenSettings}
          </button>
        ) : null}
        {registered && onOpenCollection ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onOpenCollection}
          >
            {strings.menuOpenCollection}
          </button>
        ) : null}
        {authSession ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              logoutAccount();
              onLogout();
            }}
          >
            {strings.authLogout}
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={onLogin}>
            {strings.menuCreateOrLoginAccount}
          </button>
        )}
      </div>
    </section>
  );
}
