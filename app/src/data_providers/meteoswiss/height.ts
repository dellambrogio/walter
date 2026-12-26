const LAPSE_C_PER_M = 0.0065 // standard atmosphere: 0.65 °C colder per 100 m up
const round1 = (v: number) => Math.round(v * 10) / 10

/** A forecast point's temperature at another height, °C */
export const atHeight = (t: number | null, pointM: number, heightM: number) => (t === null ? null : round1(t - LAPSE_C_PER_M * (heightM - pointM)))
