// What a connection goes with, as small icons in the order they come, each once: the SBB's logo for the trains, PostBus's for its own buses,
// a plain one for other buses, a lift, a boat, a tram

import { Bus, CableCar, Ship, TramFront } from 'lucide-react'
import type { Trip } from '../../data_providers/sbb/api'
import { PostLogo } from './PostLogo'
import { rideKinds, type RideWith } from './legs'
import { SbbLogo } from './SbbLogo'

const ICONS: Record<Exclude<RideWith, 'SBB' | 'PostBus'>, typeof Bus> = { bus: Bus, lift: CableCar, boat: Ship, tram: TramFront }

export const RideIcons = ({ trip }: { trip: Trip }) => (
  <span className="ride-icons" aria-hidden="true">
    {rideKinds(trip).map((kind) => {
      if (kind === 'SBB') return <SbbLogo key={kind} width={26} height={16} />
      if (kind === 'PostBus') return <PostLogo key={kind} size={18} />
      const Icon = ICONS[kind]
      return <Icon key={kind} size={18} />
    })}
  </span>
)
