// Favourites: the stages starred in their panel (stageMarks.ts)
import { stageMarks } from './stageMarks'

export const { load: loadFavourites, set: setFavourite, onChange: onFavouritesChange } = stageMarks('walter.favourites')
