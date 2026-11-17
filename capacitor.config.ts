import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.karobarjadeed.restaurantsaas',
  appName: 'Karobar Jadeed POS & QR Menu',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
};

export default config;
