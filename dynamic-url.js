// Check the original spelling before URL can silently repair missing slashes,
// strip control characters or discard an empty credentials section.
export function website(input, {allowHttp=false}={}) {
  const invalid = () => { throw Error('Enter a valid website address, such as example.com.') }
  if (typeof input !== 'string' || /[\p{Cc}\\]/u.test(input)) invalid()
  const raw = input.trim()
  if (!raw || /\s/.test(raw)) invalid()
  const explicit = /^https?:\/\//i.test(raw)
  const authority = raw.replace(/^https?:\/\//i,'').split(/[/?#]/,1)[0]
  const hostWithPort = /^(?:localhost|[^:]+\.[^:]+):[0-9]+$/i.test(authority)
  if (!authority || /[@%]/.test(authority) || authority.endsWith(':') ||
      (!explicit && !hostWithPort && /^[a-z][a-z0-9+.-]*:/i.test(raw))) invalid()
  let url
  try { url = new URL(explicit ? raw : 'https://' + raw) }
  catch { invalid() }
  const host = url.hostname
  if (url.protocol !== 'https:' && !(allowHttp && url.protocol === 'http:')) invalid()
  if (host !== 'localhost' && !host.startsWith('[') &&
      (host.length > 253 || !host.includes('.') ||
       !host.split('.').every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)))) invalid()
  return url
}

// Managed redirects and payments require a public-looking HTTPS hostname.
export function publicWebsite(input) {
  const invalid = () => { throw Error('Enter a public HTTPS website, such as https://example.com/menu.') }
  let url
  try { url = website(input) } catch {
    if (typeof input !== 'string') invalid()
    const raw = input.trim()
    if (/^http:\/\//i.test(raw)) throw Error('This link uses HTTP. Enter an address that starts with https:// instead.')
    if (/^(?:https:\/\/)?[^/?#]*@/i.test(raw)) throw Error('Remove the login details and @ before the website name.')
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^https:/i.test(raw))
      throw Error('Only HTTPS links are supported. Paste a website address starting with https://.')
    invalid()
  }
  const host = url.hostname
  if (url.port) throw Error('Use an HTTPS link with the standard port (443).')
  if (url.href.length > 2048) throw Error('This link is too long. Use a shorter website address.')
  if (host.startsWith('[') || /^[0-9.]+$/.test(host))
    throw Error('Use a public website name instead of an IP address.')
  if (host === 'localhost' ||
      /\.(?:local|localhost|internal|lan|home|invalid)$/.test(host) ||
      /(^|\.)home\.arpa$/.test(host))
    throw Error('This address is for a local network. Enter a public HTTPS website.')
  if (!/\.[a-z][a-z0-9-]+$/.test(host)) invalid()
  return url
}

export function destination(input) {
  const url = publicWebsite(input)
  if (/(^|\.)makeitqr\.com$/.test(url.hostname) && url.pathname !== '/')
    throw Error('Enter the final website address instead of a MakeItQR link.')
  return url.href
}
