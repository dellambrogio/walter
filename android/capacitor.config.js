/** @type {import('@capacitor/cli').CapacitorConfig} */
module.exports = {
  appId: 'ch.heywalter.app',
  appName: 'Walter',
  webDir: 'offline', // only for an app without the site's files (Site.java), when the site can't be reached
  android: {
    path: '.',
    backgroundColor: '#0e0e0e',
  },
  server: {
    url: 'https://heywalter.ch', // answered from the phone (Site.java), which gets what a deploy changes
    errorPath: 'index.html',
    androidScheme: 'https',
  },
}
