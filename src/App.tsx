import { useCallback, useState } from 'react';
import { getInstrumentForLevel, type InstrumentId } from './audio/instruments';
import type { AuthSession } from './auth';
import { loadSession } from './auth';
import { AwardsCollection } from './components/AwardsCollection';
import { Controls } from './components/Controls';
import { FeedbackBanner } from './components/FeedbackBanner';
import { FigureKeyboard } from './components/FigureKeyboard';
import { HarmonyLesson } from './components/HarmonyLesson';
import { Intro } from './components/Intro';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { LevelBadge } from './components/LevelBadge';
import { MenuAccount } from './components/MenuAccount';
import { PianoKeyboard } from './components/PianoKeyboard';
import { RankingsUnlockNotice } from './components/RankingsUnlockNotice';
import { RegisterScreen } from './components/RegisterScreen';
import { Registration } from './components/Registration';
import { RemoveAdsButton } from './components/RemoveAdsButton';
import { StatusBar } from './components/StatusBar';
import { SuccessRewardModal } from './components/SuccessRewardModal';
import { TournamentHud } from './components/TournamentHud';
import { TournamentLobby } from './components/TournamentLobby';
import { Tutorial } from './components/Tutorial';
import {
  canUseFoundationListenReplay,
  FOUNDATION_FREE_LISTEN_REPLAYS,
} from './game/economy';
import { getBandLabel, getLevelConfig } from './game/levelRules';
import { loadLifetimeCredits } from './game/storage';
import { useGameMachine } from './game/useGameMachine';
import { t } from './i18n';
import { adsBannerEnabled } from './monetization';
import { isRegistered, loadRegistration } from './registration';
import { canEnterTournament, useTournament } from './tournament';

function instrumentName(id: InstrumentId): string {
  const strings = t();
  if (id === 'violin') return strings.instrumentViolin;
  if (id === 'clarinet') return strings.instrumentClarinet;
  if (id === 'vibraphone') return strings.instrumentVibraphone;
  return strings.instrumentPiano;
}

export default function App() {
  const {
    state,
    inputLocked,
    goIdle,
    openCollection,
    openTournament,
    openRanking,
    applyCreditsDelta,
    trySpendCredits,
    setActiveTheme,
    startFreePlay,
    startLevel,
    playLevelSequence,
    listenAgainSequence,
    advanceAfterSuccess,
    advanceTutorial,
    completeHarmonyLesson,
    submitRegistration,
    dismissRankingsNotice,
    openAuth,
    startRegistration,
    handleKeyPress,
  } = useGameMachine();

  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    loadSession(),
  );

  const onCreditsDelta = useCallback(
    (delta: number) => applyCreditsDelta(delta),
    [applyCreditsDelta],
  );
  const tournament = useTournament(onCreditsDelta);
  const strings = t();
  const registration = loadRegistration();

  const inRegistration = state.phase === 'registration';
  const inAuth = state.mode === 'auth';
  const inRanking = state.mode === 'ranking';
  const inTournament = state.mode === 'tournament';
  const tourneyMatch =
    inTournament &&
    (tournament.view.phase === 'match' || tournament.view.phase === 'result');
  const tourneySetup =
    inTournament &&
    tournament.view.phase !== 'match' &&
    tournament.view.phase !== 'result';

  const showLevel = state.mode === 'level';
  const showProgress =
    showLevel && state.sequence.length > 0 && state.phase !== 'practice';
  const showIntro = state.phase === 'idle';
  const inTutorial = state.phase === 'tutorial' && state.tutorialStep != null;
  const inHarmonyLesson =
    state.phase === 'harmony-lesson' && state.harmonyLesson != null;
  const inCollection = state.phase === 'collection';
  const showStatus =
    state.phase !== 'tutorial' &&
    state.phase !== 'harmony-lesson' &&
    state.phase !== 'collection' &&
    state.phase !== 'registration' &&
    !inAuth &&
    !inRanking &&
    !tourneyMatch &&
    (state.mode === 'level' || state.phase === 'idle' || inTournament);
  const levelConfig = showLevel ? getLevelConfig(state.level) : null;
  const usePiano =
    (showLevel && levelConfig?.keyboardMode === 'piano') ||
    state.mode === 'harmony-lesson' ||
    Boolean(tourneyMatch && tournament.view.phase === 'match');
  const figurenoteWhites = Boolean(levelConfig?.figurenoteWhites);
  const foundationBlacks = figurenoteWhites;
  const activeInstrument = showLevel
    ? getInstrumentForLevel(state.level)
    : 'piano';

  const openKeysForKeyboard =
    tourneyMatch && tournament.view.phase === 'match'
      ? tournament.view.openKeys
      : state.mode === 'level'
        ? state.openKeys
        : state.mode === 'free-play' || state.phase === 'tutorial'
          ? null
          : state.mode === 'harmony-lesson'
            ? null
            : [];

  const onKey =
    tourneyMatch && tournament.view.phase === 'match'
      ? tournament.handleKeyPress
      : handleKeyPress;
  const keyboardLocked =
    tourneyMatch && tournament.view.phase === 'match'
      ? tournament.inputLocked
      : inputLocked;

  const leaveTournament = () => {
    const phase = tournament.view.phase;
    if (
      tournament.view.stake > 0 &&
      (phase === 'connecting' || phase === 'lobby' || phase === 'countdown')
    ) {
      applyCreditsDelta(tournament.view.stake);
    }
    tournament.leave();
    goIdle();
  };

  const joinTournament = () => {
    if (!trySpendCredits(tournament.view.stake)) return;
    void tournament.join(tournament.view.stake, tournament.view.displayName);
  };

  const onAuthSuccess = (session: AuthSession) => {
    setAuthSession(session);
    openRanking();
  };

  const showKeyboard =
    !showIntro &&
    !inRegistration &&
    !inAuth &&
    !inRanking &&
    !inHarmonyLesson &&
    !inCollection &&
    !tourneySetup &&
    tournament.view.phase !== 'result' &&
    !(inTournament && tournament.view.phase === 'idle');

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>{strings.appTitle}</h1>
        <p className="app-subtitle">{strings.appSubtitle}</p>
        {!inCollection && !inRegistration && !inAuth ? (
          <LevelBadge level={state.level} bestLevel={state.bestLevel} mode={state.mode} />
        ) : null}
        {showStatus ? (
          <StatusBar
            lives={state.lives}
            credits={state.credits}
            lastCreditGain={
              state.phase === 'success' || state.phase === 'campaign-complete'
                ? state.lastSequenceCreditGain
                : state.lastCreditGain
            }
            creditsBeforeGain={
              state.phase === 'success' || state.phase === 'campaign-complete'
                ? Math.max(0, state.credits - state.lastSequenceCreditGain)
                : null
            }
            animateCredits={
              state.phase === 'success' || state.phase === 'campaign-complete'
            }
            showLives={state.mode === 'level' || state.phase === 'game-over'}
          />
        ) : null}
      </header>

      {inRegistration ? (
        <Registration
          initialName={registration.displayName}
          submitting={state.registrationBusy}
          error={state.registrationError}
          onSubmit={(input) =>
            void submitRegistration(input, (session) => {
              setAuthSession(session);
            })
          }
        />
      ) : null}

      {inAuth ? (
        <RegisterScreen
          lifetimeCredits={loadLifetimeCredits()}
          bestLevel={state.bestLevel}
          onSuccess={onAuthSuccess}
          onBack={goIdle}
        />
      ) : null}

      {inRanking && authSession ? (
        <LeaderboardPanel
          session={authSession}
          onSessionChange={(s) => {
            setAuthSession(s);
            if (!s) goIdle();
          }}
          onBack={goIdle}
          onOpenTournament={openTournament}
        />
      ) : null}

      {inRanking && !authSession ? (
        <RegisterScreen
          lifetimeCredits={loadLifetimeCredits()}
          bestLevel={state.bestLevel}
          onSuccess={onAuthSuccess}
          onBack={goIdle}
        />
      ) : null}

      {showIntro ? (
        <>
          <Intro />
          <MenuAccount
            registration={registration}
            authSession={authSession}
            portraitCount={state.unlockedPortraitIds.length}
            onLogin={openAuth}
            onRegister={startRegistration}
            onLogout={() => {
              setAuthSession(null);
            }}
            onOpenCollection={
              isRegistered() ? openCollection : undefined
            }
          />
          <RemoveAdsButton />
        </>
      ) : null}

      {inCollection ? (
        <AwardsCollection
          unlockedThemeIds={state.unlockedThemeIds}
          unlockedPortraitIds={state.unlockedPortraitIds}
          activeThemeId={state.activeThemeId}
          onSelectTheme={setActiveTheme}
          onBack={goIdle}
        />
      ) : null}

      {inTutorial ? (
        <Tutorial
          step={state.tutorialStep!}
          keysTried={state.tutorialKeysTried}
          onNext={() => void advanceTutorial()}
          onBack={goIdle}
        />
      ) : null}

      {inHarmonyLesson ? (
        <HarmonyLesson
          kind={state.harmonyLesson!}
          onComplete={() => void completeHarmonyLesson()}
          onBack={goIdle}
        />
      ) : null}

      {tourneySetup || (inTournament && tournament.view.phase === 'idle') ? (
        <TournamentLobby
          view={tournament.view}
          credits={state.credits}
          onDisplayName={tournament.setDisplayName}
          onStake={tournament.setStake}
          onJoin={joinTournament}
          onBack={leaveTournament}
        />
      ) : null}

      {tourneyMatch ? (
        <TournamentHud view={tournament.view} onBack={leaveTournament} />
      ) : null}

      {!inRegistration &&
      !inAuth &&
      !inRanking &&
      !inTutorial &&
      !inHarmonyLesson &&
      !inCollection &&
      !inTournament ? (
        <FeedbackBanner
          phase={state.phase}
          openKeyCount={state.openKeys.length}
          sequenceLength={state.sequence.length}
          instrumentName={instrumentName(activeInstrument)}
          voices={levelConfig?.voices ?? 1}
          bandLabel={showLevel ? getBandLabel(state.level) : ''}
          orderedChord={levelConfig?.orderedChord ?? false}
          reverseAnswer={levelConfig?.reverseAnswer ?? false}
        />
      ) : null}

      {showKeyboard ? (
        usePiano ? (
          <PianoKeyboard
            onPress={onKey}
            highlightIds={
              tourneyMatch && tournament.view.phase === 'match'
                ? tournament.view.highlightIds
                : state.highlightIds
            }
            disabled={keyboardLocked}
            openKeys={openKeysForKeyboard}
            progressIndex={
              tourneyMatch && tournament.view.phase === 'match'
                ? tournament.view.inputIndex
                : showProgress
                  ? state.inputIndex
                  : 0
            }
            sequenceLength={
              tourneyMatch && tournament.view.phase === 'match'
                ? tournament.view.sequence.length
                : showProgress
                  ? state.sequence.length
                  : 0
            }
            chordBuffer={
              tourneyMatch && tournament.view.phase === 'match'
                ? tournament.view.chordBuffer
                : state.chordBuffer
            }
            themeId={state.activeThemeId}
            figurenoteWhites={figurenoteWhites}
            foundationBlacks={foundationBlacks}
            octaveCount={
              tourneyMatch ? 3 : (levelConfig?.octaveCount ?? 1)
            }
            level={state.level}
          />
        ) : (
          <FigureKeyboard
            onPress={onKey}
            highlightIds={state.highlightIds}
            disabled={keyboardLocked}
            openKeys={openKeysForKeyboard}
            progressIndex={showProgress ? state.inputIndex : 0}
            sequenceLength={showProgress ? state.sequence.length : 0}
            chordBuffer={state.chordBuffer}
          />
        )
      ) : null}

      {!inRegistration &&
      !inAuth &&
      !inRanking &&
      !inHarmonyLesson &&
      !inCollection &&
      !inTournament ? (
        <Controls
          phase={state.phase}
          tournamentUnlocked={canEnterTournament(state.bestLevel)}
          onStart={() => void startLevel()}
          onFreePlay={() => void startFreePlay()}
          onCollection={isRegistered() ? openCollection : undefined}
          onRanking={openRanking}
          onTournament={openTournament}
          onPlaySequence={playLevelSequence}
          onListenAgain={listenAgainSequence}
          showListenAgain={canUseFoundationListenReplay(state.level)}
          listenReplayCount={state.listenReplayCount}
          freeListenReplays={FOUNDATION_FREE_LISTEN_REPLAYS}
          onBack={goIdle}
        />
      ) : null}

      {state.phase === 'success' || state.phase === 'campaign-complete' ? (
        <SuccessRewardModal
          sequenceCreditGain={state.lastSequenceCreditGain}
          lifeRestored={state.lifeRestored}
          awardToast={state.awardToast}
          unlockedPortraitId={state.lastUnlockedPortraitId}
          campaignComplete={state.phase === 'campaign-complete'}
          onContinue={advanceAfterSuccess}
          onBackToMenu={goIdle}
        />
      ) : null}

      {showIntro && adsBannerEnabled() ? (
        <aside className="ad-banner-slot" aria-label={strings.adsBannerLabel}>
          <span>{strings.adsBannerLabel}</span>
        </aside>
      ) : null}

      {state.showRankingsNotice ? (
        <RankingsUnlockNotice
          hasGeo={Boolean(
            (registration.geoConsent && registration.countryCode) ||
              (authSession?.user.geoConsent && authSession.user.countryCode),
          )}
          onDismiss={dismissRankingsNotice}
        />
      ) : null}
    </div>
  );
}
