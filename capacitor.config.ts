import type { CapacitorConfig } from '@capacitor/core';

const config: CapacitorConfig = {
  appId: 'ee.earmemory.app',
  appName: 'EarMemory',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#f4efe6',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#f4efe6',
    },
  },
};

export default config;
