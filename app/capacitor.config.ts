import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'ch.heywalter.app',
  appName: 'Walter',
  webDir: '../android/offline', // the only page in the app itself, for when the site can't be reached
  android: {
    path: '../android',
    backgroundColor: '#0e0e0e',
  },
  server: {
    url: 'https://heywalter.ch', // the live site, so a deploy updates the app too
    errorPath: 'index.html',
    androidScheme: 'https',
  },
}

export default config
