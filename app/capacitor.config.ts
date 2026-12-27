import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'ch.heywalter.app',
  appName: 'Walter',
  webDir: 'dist',
  android: {
    path: '../android',
    backgroundColor: '#0e0e0e',
  },
  server: {
    androidScheme: 'https',
  },
}

export default config
