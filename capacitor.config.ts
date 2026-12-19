import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.neomusic.app',
  appName: 'neo-music',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#08080f',
  android: { allowMixedContent: false, backgroundColor: '#08080f' },
  ios: { contentInset: 'automatic', backgroundColor: '#08080f' },
};
export default config;
