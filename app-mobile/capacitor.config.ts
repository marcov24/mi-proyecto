import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gunjop.buenaventura',
  appName: 'App Mobile',
  webDir: 'dist',
  server: {
    url: 'https://buenaventura.gunjop.com',
    cleartext: true,
    androidScheme: 'https'
  },
};

export default config;
