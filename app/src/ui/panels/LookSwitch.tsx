import { none, type Look } from './look'
import type { PlacePhotos } from './usePlacePhotos'

/** A viewpoint's switch, full screen (its panel has it in the mini dock): Photos greyed out without any */
export function LookSwitch({ look, photos, onLook }: { look: Look; photos: PlacePhotos; onLook: (look: Look) => void }) {
  return (
    <div className="segmented look-switch" role="radiogroup" aria-label="Panorama or photos">
      <button type="button" role="radio" aria-checked={look === 'panorama'} onClick={() => onLook('panorama')}>
        Panorama
      </button>
      <button type="button" role="radio" aria-checked={look === 'photos'} disabled={none(photos)} onClick={() => onLook('photos')}
        title={photos === 'failed' ? 'Photos unavailable (Wikimedia Commons not reachable)' : none(photos) ? 'No photos taken here on Wikimedia Commons yet' : undefined}>
        {photos === 'failed' ? 'Photos unavailable' : none(photos) ? 'No photos' : 'Photos'}
      </button>
    </div>
  )
}
