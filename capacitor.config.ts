import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wearcast.app',
  appName: 'WearCast',
  webDir: 'build',
  plugins: {
    SystemBars: {
      insetsHandling: 'native',
      hidden: false
    }
  }
};

export default config;
