import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { unlockAudio } from './audio';

/** Native shell setup for Capacitor (no-op on plain web). */
export async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    // Landscape-first UI: free vertical space for the keyboard.
    await StatusBar.hide();
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: '#f4efe6' });
    }
  } catch {
    // Status bar plugin may be unavailable in some simulators.
  }

  try {
    await SplashScreen.hide();
  } catch {
    // Ignore.
  }

  // Resume AudioContext when returning from background after a user had unlocked it.
  void CapApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      void unlockAudio();
    }
  });
}
