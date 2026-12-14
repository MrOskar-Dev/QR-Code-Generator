import {downloads,handleDownload} from '../lib/downloads.mjs'

export const config = {rateLimit:{action:'rate_limit',aggregateBy:['ip'],windowSize:60,windowLimit:30}}
export default async function handler(request) {
  try { return await handleDownload(request,downloads()) }
  catch { return new Response('Download unavailable.',{status:503,headers:{'Cache-Control':'no-store'}}) }
}
