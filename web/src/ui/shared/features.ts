// Features switched off for now while the UI is reworked. The code stays; flip a flag to bring one back.
export const FEATURES = {
  drawHike: true, // Draw new hike, in the My Hikes drawer (off with My Hikes: it's drawn from its list)
  panorama: true, // Panorama, in the dock's App menu: a panel onto the view from a point, a second map at eye level
  myHikes: true, // My Hikes, the saved ones: their drawer on the right, map layer, opening them, export/import in Settings
  clone: false, // Clone to My Hikes, in a stage's mini dock, and its switch in the activity editor
  preview: true, // the Flyover: a route flown along in 3D, from its panel
  myLocation: false, // My location, a button among the map's: where you are, on the map
  photos: true, // the photo carousel of the selected stage (Switzerland Tourism, Wikimedia Commons)
}
