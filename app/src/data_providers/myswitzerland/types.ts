// What comes out of Switzerland Tourism's open data for a SchweizMobil stage (myswitzerland.json in the bundle)

/** A stage's description and, when it has a copyright holder, its photo */
export type StageInfo = {
  /** Plain text, English; CC BY-SA 4.0, source SchweizMobil */
  text: string
  /** The stage on myswitzerland.com */
  url: string | null
  /** Only photos with a copyright holder (the terms forbid using the others) */
  image: { url: string; credit: string } | null
}
