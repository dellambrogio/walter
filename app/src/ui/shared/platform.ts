// Phone or computer, for what a link or button does there and how its tooltip says it: a touch screen (coarse
// pointer) is taken as a phone or tablet, where links open the apps (SBB, SchweizMobil) and Share opens the share sheet

export const isPhone = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
