import { useEffect, useState } from 'react'
import { fetchStageInfo, type StageInfo } from '../../data_providers/myswitzerland/api'

/** The stage's description and credited photo (Switzerland Tourism), null while loading or when there is none */
export function useStageInfo(id: string): StageInfo | null {
  const [info, setInfo] = useState<{ id: string; info: StageInfo | null } | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetchStageInfo(id, controller.signal)
      .then((found) => setInfo({ id, info: found }))
      .catch(() => {}) // aborted: another stage opened
    return () => controller.abort()
  }, [id])
  return info?.id === id ? info.info : null
}
