/** The phone's layout: the cards at the bottom, over the map */
export const sheetLayout = (): boolean => typeof matchMedia === 'function' && matchMedia('(max-width: 720px)').matches
