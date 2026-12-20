// Features switched off for now while the UI is reworked. The code stays; flip a flag to bring one back.
export const FEATURES = {
  drawHike: false, // Draw new hike, in the dock's My Hikes (off with My Hikes: it's drawn from its list)
  panorama: true, // Panorama, in the dock's App menu: a panel onto the view from a point, a second map at eye level
  myHikes: false, // My Hikes, the saved ones: map layer, opening them, export/import in Settings; off for now, the dock
  // keeping to 5 icons (the hiking day, Time, Weather, Webcams, Shadow)
  preview: true, // Preview: a route's day played along in 3D, from its panel
  photos: true, // the photo carousel of the selected stage (Switzerland Tourism, Wikimedia Commons)
}
