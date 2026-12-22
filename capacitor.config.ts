import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.pathflow.ai',
  appName: 'PathFlow AI',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: 'LIGHT',
      backgroundColor: '#FAF5EB',
    },
    LocalNotifications: {
      iconColor: '#4f46e5',
    },
  },
};

export default config;
