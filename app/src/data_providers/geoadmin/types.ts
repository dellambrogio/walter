// What comes out of the geo.admin.ch API: the hiking trail closures and detours at a point

/** A closed trail, or the detour around one, as the cantons report it to SchweizMobil (in English) */
export type Closure = {
  kind: 'closure' | 'detour'
  title: string // where: "Taminaschlucht"
  reason: string | null // "Rockfall", "Other"…
  duration: string | null // "01.12.2026 – 30.04.2027", "until further notice"
  description: string | null
  provider: string | null // who reported it: "SwitzerlandMobility / Cantonal office"
  url: string | null // more information, often the canton's page
  file: string | null // a document (PDF) about it
}
