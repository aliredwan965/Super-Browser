import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aliredwan.superbroswer',
  appName: 'Super Broswer',
  webDir: 'dist',
  android: {
    backgroundColor: '#121417',
    allowMixedContent: true,
    webContentsDebuggingEnabled: true,
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#121417',
    },
  },
};

export default config;
