// Map tiles made in a few Web Workers: a worker makes one tile at a time, the others wait in a queue. The worker is sent
// a request with an id and answers with a Response.

export type Response = { id: number; png: ArrayBuffer } | { id: number; error: string }

const POOL = Math.min(4, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2)))

/** In the worker: a square tile's pixels as a PNG */
export async function pngOf(pixels: Uint8ClampedArray<ArrayBuffer>, size: number): Promise<ArrayBuffer> {
  const canvas = new OffscreenCanvas(size, size)
  canvas.getContext('2d')!.putImageData(new ImageData(pixels, size), 0, 0)
  return (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer()
}

/** Gives the function that has a tile made; `failed`: the error's text when a worker says none */
export function workerPool<Request extends object>(start: () => Worker, failed: string) {
  type Job = { request: Request; resolve: (png: ArrayBuffer) => void; reject: (e: Error) => void; signal: AbortSignal }
  const queue: Job[] = []
  const idle: Worker[] = []
  let workers = 0
  let nextId = 1

  function run(worker: Worker) {
    let job = queue.shift()
    while (job?.signal.aborted) job = queue.shift() // tiles the map no longer wants
    if (!job) {
      idle.push(worker)
      return
    }
    const id = nextId++
    const { resolve, reject } = job
    worker.onmessage = ({ data }: MessageEvent<Response>) => {
      if (data.id !== id) return
      if ('png' in data) resolve(data.png)
      else reject(new Error(data.error))
      run(worker)
    }
    // the worker failed (its script didn't load, or it crashed): its tile and the queued ones fail (the map asks again
    // when it needs them), and a new worker starts with the next tile
    worker.onerror = (e) => {
      e.preventDefault()
      worker.terminate()
      workers--
      reject(new Error(e.message || failed))
      for (const queued of queue.splice(0)) queued.reject(new Error(e.message || failed))
    }
    worker.postMessage({ id, ...job.request })
  }

  return (request: Request, signal: AbortSignal): Promise<ArrayBuffer> =>
    new Promise((resolve, reject) => {
      // a tile the map no longer wants settles now (a queued one is then skipped), so it doesn't stay in the indicator
      const aborted = () => reject(new DOMException('Aborted', 'AbortError'))
      if (signal.aborted) return aborted()
      signal.addEventListener('abort', aborted, { once: true })
      queue.push({ request, resolve, reject, signal })
      const worker = idle.pop() ?? (workers < POOL ? (workers++, start()) : null)
      if (worker) run(worker)
    })
}
