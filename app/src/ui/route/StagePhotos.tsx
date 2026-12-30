import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { fetchPhotos, type Photo } from '../../data_providers/wikimedia/api'
import { MapillaryLogo } from './MapillaryLogo'
import { fetchStreetPhotos, LICENCE, type StreetPhoto } from '../../data_providers/mapillary/api'
import type { StageInfo } from '../../data_providers/myswitzerland/api'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { Section } from '../sections/Section'
import { CloseIcon } from '../shared/CloseIcon'

/** One photo of the carousel, from either source, with what is needed to credit it */
type Slide = {
  key: string
  src: string // shown in the carousel
  large: string // shown in the lightbox
  alt: string
  title: string
  credit: ReactNode
  at: LonLat | null // where it was taken, for the pin on the map
  bearing: number | null // the way the camera faced (Mapillary's), for the pin's arrow
  position: number // along the stage (0-1), to merge the sources start to end
}

/** Where the photo shown was taken, and which way it looks when known: the pin on the map */
export type PhotoPoint = { at: LonLat; bearing: number | null }

/** A photo with a place, for its icon on the map */
export type MapPhoto = { key: string; at: LonLat; title: string }

type Props = {
  stageId: string
  info: StageInfo | null // MySwitzerland: its credited photo comes first
  onHover: (point: PhotoPoint | null) => void
  onPhotos: (photos: MapPhoto[]) => void // those with a place, for their icons on the map ([] when it closes)
  pick: { key: string } | null // an icon clicked on the map: that photo, enlarged
  carousel?: boolean // the Photos section in the panel; without, only the icons on the map (a click opens the photo)
}

/** A folding "Photos" section with a carousel of the stage's photos: Switzerland Tourism's (when credited), then
 *  Wikimedia Commons' and Mapillary's street-level ones taken on the trail, together start to end. A mountain
 *  silhouette while they load or when the stage has none. Without `carousel`, no section: the photos are only
 *  their icons on the map, each opening its photo enlarged. */
export function StagePhotos({ stageId, info, onHover, onPhotos, pick, carousel = true }: Props) {
  const [wiki, setWiki] = useState<{ id: string; photos: Photo[] | null } | null>(null)
  const [street, setStreet] = useState<{ id: string; photos: StreetPhoto[] } | null>(null)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchPhotos(stageId, controller.signal)
      .then((photos) => setWiki({ id: stageId, photos }))
      .catch((e: Error) => e.name !== 'AbortError' && setWiki({ id: stageId, photos: null }))
    // Optional, like the line's weather: without Mapillary the carousel has Commons' photos alone
    fetchStreetPhotos(stageId, controller.signal)
      .then((photos) => setStreet({ id: stageId, photos }))
      .catch(() => setStreet({ id: stageId, photos: [] }))
    return () => controller.abort()
  }, [stageId])
  useEffect(() => () => onHover(null), [onHover]) // no pin left on the map after the panel closes
  useEffect(() => () => onPhotos([]), [onPhotos]) // nor icons

  const loading = wiki?.id !== stageId
  const streetPhotos = street?.id === stageId ? street.photos : []
  const slides: Slide[] = [
    ...(info?.image ? [tourismSlide(info.image, info.url)] : []),
    ...[...(!loading && wiki.photos ? wiki.photos.map(commonsSlide) : []), ...streetPhotos.map(streetSlide)].sort((a, b) => a.position - b.position),
  ]
  // Their icons on the map, each time the photos found change
  const placed = slides.filter((s): s is Slide & { at: LonLat } => s.at !== null)
  const placedKeys = placed.map((s) => s.key).join('\n')
  useEffect(() => {
    onPhotos(placed.map((s) => ({ key: s.key, at: s.at, title: s.title })))
  }, [placedKeys, onPhotos]) // eslint-disable-line react-hooks/exhaustive-deps -- placed is new each render; its keys say when it changes
  // An icon clicked on the map: open that photo (once per click, while rendering: no effect needed)
  const [picked, setPicked] = useState(pick)
  if (pick !== picked) {
    setPicked(pick)
    const at = pick ? slides.findIndex((s) => s.key === pick.key) : -1
    if (at >= 0) {
      setIndex(at)
      setOpen(true)
    }
  }
  // The pin follows the photo shown while the pointer is on it: on entering, and on Next / Prev under it
  const shown = slides.length ? slides[Math.min(index, slides.length - 1)] : null
  const [lon, lat] = shown?.at ?? [null, null]
  const bearing = shown?.bearing ?? null
  useEffect(() => {
    if (hovered) onHover(lon === null || lat === null ? null : { at: [lon, lat], bearing })
  }, [hovered, lon, lat, bearing, onHover])
  // No section: only the photo an icon opened, enlarged
  if (!carousel) {
    const at = Math.min(index, slides.length - 1)
    return open && slides.length ? <Lightbox slides={slides} index={at} onIndex={setIndex} onClose={() => setOpen(false)} /> : null
  }
  // In a fragment like the carousel's below, so it's the same Section to React: opened while the photos load, it
  // stays open when they come
  if (slides.length === 0)
    return (
      <>
        <Section title="Photos" extra={loading && <Spinner />} defaultOpen={false}>
          <div className="carousel" aria-busy={loading}>
            <div className="carousel-frame carousel-placeholder">
              <MountainSilhouette />
            </div>
            <p className="carousel-credit">
              {loading ? 'Looking for photos…' : wiki.photos ? 'No photos near this stage yet' : 'Photos unavailable (Wikimedia Commons not reachable)'}
            </p>
          </div>
        </Section>
      </>
    )

  const i = Math.min(index, slides.length - 1)
  const slide = slides[i]
  const go = (step: number) => setIndex((i + step + slides.length) % slides.length)

  return (
    <>
      <Section title="Photos" extra={loading && <Spinner />} defaultOpen={false}>
        <section className="carousel" aria-roledescription="carousel" aria-label="Photos of the stage">
          <div
            className="carousel-frame"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => {
              setHovered(false)
              onHover(null)
            }}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const dx = touchX.current === null ? 0 : e.changedTouches[0].clientX - touchX.current
              touchX.current = null
              if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
            }}
          >
            <button className="carousel-photo" onClick={() => setOpen(true)} title={`${slide.title} (click to enlarge)`}>
              <img key={slide.key} src={slide.src} alt={slide.alt} />
            </button>
            {slides.length > 1 && (
              <>
                <button className="carousel-nav prev" onClick={() => go(-1)} aria-label="Previous photo">
                  ‹
                </button>
                <button className="carousel-nav next" onClick={() => go(1)} aria-label="Next photo">
                  ›
                </button>
                <span className="carousel-count" aria-live="polite">
                  {i + 1}/{slides.length}
                </span>
              </>
            )}
            {/* the next photo, loaded ahead so it shows at once */}
            {slides.length > 1 && <link rel="prefetch" as="image" href={slides[(i + 1) % slides.length].src} />}
          </div>
          <p className="carousel-credit">{slide.credit}</p>
        </section>
      </Section>
      {/* outside the section: an icon on the map opens it even with Photos folded */}
      {open && <Lightbox slides={slides} index={i} onIndex={setIndex} onClose={() => setOpen(false)} />}
    </>
  )
}

/** Instead of a photo while they load, or when the stage has none: two peaks with snow and a sun */
function MountainSilhouette() {
  return (
    <svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle className="sun" cx="226" cy="58" r="16" />
      <path className="far" d="M0 200V128l52-40 34 22 58-62 54 50 28-18 74 52v68z" />
      <path className="near" d="M0 200v-38l70-58 46 34 64-70 70 66 50-22v88z" />
      <path className="snow" d="m180 68-20 22 12-4 10 9 9-11 13 4zM70 104l-16 13 10-2 7 6 7-7 9 2z" />
    </svg>
  )
}

/** Beside the title while Wikimedia Commons is still being asked */
function Spinner() {
  return <span className="spinner" role="status" aria-label="Loading photos" />
}

function tourismSlide(image: NonNullable<StageInfo['image']>, page: string | null): Slide {
  return {
    key: image.url,
    src: image.url,
    large: image.url,
    alt: 'The stage, photo by Switzerland Tourism',
    title: `© ${image.credit}`,
    credit: (
      <>
        © {image.credit} ·{' '}
        {page ? (
          <a href={page} target="_blank" rel="noreferrer">
            MySwitzerland ↗
          </a>
        ) : (
          'MySwitzerland'
        )}
      </>
    ),
    at: null,
    bearing: null,
    position: -1,
  }
}

function commonsSlide(p: Photo): Slide {
  return {
    key: p.page,
    src: p.thumb,
    large: p.large,
    alt: p.description || p.title,
    title: p.title,
    credit: (
      <>
        {p.author} ·{' '}
        {p.licence_url ? (
          <a href={p.licence_url} target="_blank" rel="noreferrer">
            {p.licence}
          </a>
        ) : (
          p.licence
        )}{' '}
        ·{' '}
        <a href={p.page} target="_blank" rel="noreferrer">
          Wikimedia Commons ↗
        </a>
      </>
    ),
    at: [p.lon, p.lat],
    bearing: null,
    position: p.position,
  }
}

function streetSlide(p: StreetPhoto): Slide {
  return {
    key: p.page,
    src: p.thumb,
    large: p.large,
    alt: `On the trail, ${p.taken}`,
    title: `On the trail, ${p.taken}`,
    credit: (
      <>
        {p.author} ·{' '}
        <a href={LICENCE.url} target="_blank" rel="noreferrer">
          {LICENCE.name}
        </a>{' '}
        ·{' '}
        <a href={p.page} target="_blank" rel="noreferrer">
          <MapillaryLogo /> ↗
        </a>
      </>
    ),
    at: [p.lon, p.lat],
    bearing: p.bearing,
    position: p.position,
  }
}

function Lightbox({ slides, index, onIndex, onClose }: {
  slides: Slide[]
  index: number
  onIndex: (i: number) => void
  onClose: () => void
}) {
  const slide = slides[index]
  const go = (step: number) => onIndex((index + step + slides.length) % slides.length)

  useEffect(() => {
    // Capture phase, so Escape closes the photo and not the whole stage panel
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
      else return
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  // In the page, not in the panel: on a phone the panel is a sheet, below the filters and the drawers' tabs
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={slide.title} onClick={onClose}>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={slide.large} alt={slide.alt} />
        <figcaption>
          <strong>{slide.title}</strong>
          {slide.alt !== slide.title && <span>{slide.alt}</span>}
          <span className="muted">
            {slide.credit} · {index + 1} / {slides.length}
          </span>
        </figcaption>
      </figure>
      {slides.length > 1 && (
        <>
          <button className="lightbox-nav prev" onClick={(e) => (e.stopPropagation(), go(-1))} aria-label="Previous photo">
            ‹
          </button>
          <button className="lightbox-nav next" onClick={(e) => (e.stopPropagation(), go(1))} aria-label="Next photo">
            ›
          </button>
        </>
      )}
      <button className="lightbox-close pill" onClick={onClose} aria-label="Close photo">
        <CloseIcon />
      </button>
    </div>,
    document.body,
  )
}
