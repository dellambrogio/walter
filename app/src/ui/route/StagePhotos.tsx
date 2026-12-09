import { useEffect, useRef, useState, type ReactNode } from 'react'
import { fetchPhotos, type Photo } from '../../data_providers/wikimedia/api'
import type { StageInfo } from '../../data_providers/myswitzerland/api'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { Section } from '../sections/Section'

/** One photo of the carousel, from either source, with what is needed to credit it */
type Slide = {
  key: string
  src: string // shown in the carousel
  large: string // shown in the lightbox
  alt: string
  title: string
  credit: ReactNode
  at: LonLat | null // where it was taken, for the pin on the map
}

type Props = {
  stageId: string
  info: StageInfo | null // MySwitzerland: its credited photo comes first
  onHover: (at: LonLat | null) => void
}

/** A folding "Photos" section with a carousel of the stage's photos: Switzerland Tourism's (when credited), then
 *  Wikimedia Commons, start to end. A mountain silhouette while they load or when the stage has none. */
export function StagePhotos({ stageId, info, onHover }: Props) {
  const [wiki, setWiki] = useState<{ id: string; photos: Photo[] | null } | null>(null)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchPhotos(stageId, controller.signal)
      .then((photos) => setWiki({ id: stageId, photos }))
      .catch((e: Error) => e.name !== 'AbortError' && setWiki({ id: stageId, photos: null }))
    return () => controller.abort()
  }, [stageId])
  useEffect(() => () => onHover(null), [onHover]) // no pin left on the map after the panel closes

  const loading = wiki?.id !== stageId
  const slides: Slide[] = [
    ...(info?.image ? [tourismSlide(info.image, info.url)] : []),
    ...(!loading && wiki.photos ? wiki.photos.map(commonsSlide) : []),
  ]
  // The pin follows the photo shown while the pointer is on it: on entering, and on Next / Prev under it
  const shown = slides.length ? slides[Math.min(index, slides.length - 1)] : null
  const [lon, lat] = shown?.at ?? [null, null]
  useEffect(() => {
    if (hovered) onHover(lon === null || lat === null ? null : [lon, lat])
  }, [hovered, lon, lat, onHover])
  if (slides.length === 0)
    return (
      <Section title="Photos" extra={loading && <Spinner />}>
        <div className="carousel" aria-busy={loading}>
          <div className="carousel-frame carousel-placeholder">
            <MountainSilhouette />
          </div>
          <p className="carousel-credit">
            {loading ? 'Looking for photos…' : wiki.photos ? 'No photos near this stage yet' : 'Photos unavailable (Wikimedia Commons not reachable)'}
          </p>
        </div>
      </Section>
    )

  const i = Math.min(index, slides.length - 1)
  const slide = slides[i]
  const go = (step: number) => setIndex((i + step + slides.length) % slides.length)

  return (
    <Section title="Photos" extra={loading && <Spinner />}>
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
        {open && <Lightbox slides={slides} index={i} onIndex={setIndex} onClose={() => setOpen(false)} />}
      </section>
    </Section>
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

  return (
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
      <button className="lightbox-close" onClick={onClose} aria-label="Close photo">
        ×
      </button>
    </div>
  )
}
