// Accept only ordinary HTTPS destinations. Check again when serving a scan,
// including for rows written directly through the database API.
export function destination(input) {
  const raw = String(input ?? '').trim()
  const invalid = () => { throw Error('Enter a public HTTPS website, such as https://example.com/menu.') }
  if (!raw || /[\s\\\u0000-\u001f\u007f]/.test(raw)) invalid()
  let url
  try { url = new URL(/^https:\/\//i.test(raw) ? raw : 'https://' + raw) }
  catch { invalid() }
  const host = url.hostname
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      url.href.length > 2048 || host.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]+$/.test(host) ||
      /\.(?:local|localhost|internal|lan|home|invalid)$/.test(host) ||
      (/(^|\.)makeitqr\.com$/.test(host) && url.pathname !== '/')) invalid()
  return url.href
}
