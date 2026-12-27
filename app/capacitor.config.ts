import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'ch.heywalter.app',
  appName: 'Walter',
  webDir: '../android/build/web', // built by `just android`, apart from dist: it reads the live site's data
  android: {
    path: '../android',
    backgroundColor: '#0e0e0e',
  },
  server: {
    androidScheme: 'https',
  },
}

export default config
