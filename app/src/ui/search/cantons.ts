// The results list's Group by canton (its switch is in ResultsHead's menu): each stage's canton comes with the bundle (data/export/cantons.py)

import type { StageSummary } from '../../data_providers/swissmobility/api'

export type GroupBy = 'none' | 'canton'

/** The cantons' names in English, by their abbreviation */
export const CANTONS: Record<string, string> = {
  ZH: 'Zürich', BE: 'Bern', LU: 'Lucerne', UR: 'Uri', SZ: 'Schwyz', OW: 'Obwalden', NW: 'Nidwalden', GL: 'Glarus',
  ZG: 'Zug', FR: 'Fribourg', SO: 'Solothurn', BS: 'Basel-Stadt', BL: 'Basel-Landschaft', SH: 'Schaffhausen',
  AR: 'Appenzell Ausserrhoden', AI: 'Appenzell Innerrhoden', SG: 'St. Gallen', GR: 'Graubünden', AG: 'Aargau',
  TG: 'Thurgau', TI: 'Ticino', VD: 'Vaud', VS: 'Valais', NE: 'Neuchâtel', GE: 'Geneva', JU: 'Jura',
}

export const ABROAD = 'Outside Switzerland'

export type Group = { key: string; name: string; stages: StageSummary[] }

/** The stages by canton, the cantons by name and the stages abroad last; each group keeps the list's order */
export function groupByCanton(stages: StageSummary[]): Group[] {
  const groups = new Map<string, Group>()
  for (const s of stages) {
    const key = s.canton ?? ''
    let group = groups.get(key)
    if (!group) groups.set(key, (group = { key, name: s.canton ? (CANTONS[s.canton] ?? s.canton) : ABROAD, stages: [] }))
    group.stages.push(s)
  }
  return [...groups.values()].sort((a, b) => (a.key === '' ? 1 : 0) - (b.key === '' ? 1 : 0) || a.name.localeCompare(b.name, 'de'))
}
