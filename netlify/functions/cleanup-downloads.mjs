import {downloads,cleanup} from '../lib/downloads.mjs'

export const config = {schedule:'*/5 * * * *'}
export default async function handler() {
  await cleanup(downloads())
  return new Response(null,{status:204})
}
