import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wooplio.app',
  appName: 'Wooplio',
  webDir: '../../dist',
  backgroundColor: '#110F0E',
  server: {
    // Load live production Mobile Controller & Host Remote directly so OTA updates ship instantly.
    // To bundle offline assets instead, comment out `url` and run `npm run sync`.
    url: 'https://wooplio.app/play',
    cleartext: false,
    allowNavigation: ['wooplio.app', 'www.wooplio.app', 'wooplio.com', 'www.wooplio.com', 'accounts.google.com']
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#110F0E',
    preferredContentMode: 'mobile',
    scheme: 'wooplio'
  },
  android: {
    backgroundColor: '#110F0E',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      backgroundColor: '#110F0E',
      androidSplashResourceName: 'splash',
      showSpinner: false
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#110F0E',
      overlaysWebView: false
    }
  }
};

export default config;
