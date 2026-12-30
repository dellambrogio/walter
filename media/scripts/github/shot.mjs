// The README's 3D screenshot (media/artifacts/screenshot-3d.jpg): Via Alpina stage 11 from the north, towards the Eiger, Mönch
// and Jungfrau, from the live site in a fresh headless Chrome.
//   node media/scripts/github/shot.mjs
import { writeFileSync } from 'node:fs'
import { launch, sleep } from '../shared/cdp.mjs'
const b = await launch({ width: 1600, height: 1000, scheme: 'dark' }) // the system's dark look
await b.send('Page.navigate', { url: 'https://heywalter.ch/#stage=1.11&map=11.95/46.596/7.962/170/55&base=light&ov=trails&3d=1&activity=hiking' })
await sleep(18000)
const shot = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })
writeFileSync(new URL('../../artifacts/screenshot-3d.jpg', import.meta.url), Buffer.from(shot.data, 'base64'))
await b.close()
