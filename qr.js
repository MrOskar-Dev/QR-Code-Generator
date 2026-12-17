import QRCode from 'qrcode'

const escapeField = s => s.replace(/([\\;,])/g,'\\$1').replace(/\r\n?|\n/g,'\\n')
function phoneNumber(raw, international=false) {
  const number = raw.trim().replace(/[\s().-]/g,'').replace(/^00/,'+')
  if (!/^\+?\d{3,15}$/.test(number)) throw Error('Enter a valid phone number.')
  if (international && !/^\+?[1-9]\d{6,14}$/.test(number))
    throw Error('Include the country code, for example +44 7700 900123.')
  return number
}
const networks = {
  Instagram:'https://www.instagram.com/', Facebook:'https://www.facebook.com/',
  LinkedIn:'https://www.linkedin.com/in/', TikTok:'https://www.tiktok.com/@',
  YouTube:'https://www.youtube.com/@', X:'https://x.com/'
}

function calendarDate(value) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) ||
      !Number.isFinite(Date.parse(value+'Z')) || new Date(value+'Z').toISOString().slice(0,16)!==value)
    throw Error('Choose a valid start and end time.')
  return value.replace(/[-:]/g,'')+'00'
}

// Keep the event identity stable while the user adjusts the design.
const created = new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
const session = crypto.getRandomValues(new Uint32Array(1))[0].toString(36)

export function payload(kind, fields) {
  if (['phone','sms','whatsapp'].includes(kind)) {
    const raw = fields[kind] || ''
    const body = (fields[kind+'Body'] || '').trim()
    if (!raw.trim() && !body) return ''
    const phone = phoneNumber(raw,kind==='whatsapp')
    if (kind==='phone') return 'tel:'+phone
    const wa = kind==='whatsapp'
    return (wa ? 'https://wa.me/'+phone.replace(/^\+/,'') : 'sms:'+phone) +
      (body ? (wa ? '?text=' : '?body=')+encodeURIComponent(body) : '')
  }
  if (kind==='location') {
    const place = fields.place.trim()
    return place ? 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place) : ''
  }
  if (kind==='social') {
    const id = fields.profile.trim().replace(/^@/,'')
    if (!id) return ''
    if (/^https?:\/\//i.test(id)) return payload('link',{url:id})
    if (!/^[\p{L}\p{N}_.-]+$/u.test(id) || /^\.+$/.test(id)) throw Error('Enter a username or a full profile URL.')
    return networks[fields.network]+encodeURIComponent(id)
  }
  if (kind==='payment') {
    const link = (fields.paymentUrl || '').trim()
    if (!link) return ''
    try {
      if (!/^https:\/\//i.test(link) || /[\s\\]/.test(link)) throw Error()
      const url = new URL(link)
      if (url.username || url.password || !url.hostname.includes('.') ||
          (url.pathname==='/' && !url.search && !url.hash)) throw Error()
      return url.href
    } catch {
      throw Error('Paste the full HTTPS payment link from your provider.')
    }
  }
  if (kind==='reviews') {
    const link = payload('link',{url:fields.reviewUrl})
    if (!link) return ''
    const url = new URL(link)
    if (url.protocol!=='https:' || !/(^|\.)(google\.com|google\.co\.uk|google\.pl|g\.page|goo\.gl|share\.google)$/.test(url.hostname) ||
        (url.pathname==='/' && !url.search))
      throw Error('Paste the Google review link from your Business Profile.')
    return link
  }
  if (kind==='vcard') {
    const [first,last,org,tel,email,web] = ['first','last','company','contactPhone','contactEmail','contactWeb'].map(k=>(fields[k]||'').trim())
    if (!first && !last && !org && !tel && !email && !web) return ''
    if (!first && !last && !org) throw Error('Enter a name or company.')
    if (email) payload('email',{address:email})
    return ['BEGIN:VCARD','VERSION:3.0','N:'+escapeField(last||(!first?org:''))+';'+escapeField(first)+';;;',
      'FN:'+escapeField([first,last].filter(Boolean).join(' ')||org),
      org && 'ORG:'+escapeField(org), tel && 'TEL;TYPE=CELL:'+phoneNumber(tel),
      email && 'EMAIL:'+escapeField(email),web && 'URL:'+payload('link',{url:web}),'END:VCARD'].filter(Boolean).join('\r\n')
  }
  if (kind==='event') {
    const {eventName='',start,end,venue=''} = fields
    if (!eventName.trim() && !start && !end && !venue.trim()) return ''
    if (!eventName.trim()) throw Error('Enter the event name.')
    const from = calendarDate(start), to = calendarDate(end)
    if (to<=from) throw Error('The event must end after it starts.')
    const hash = Array.from(eventName+venue+to).reduce((n,c)=>(Math.imul(n,31)+c.codePointAt(0))>>>0,0)
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MakeItQR//EN','BEGIN:VEVENT',
      'UID:'+from+'-'+session+'-'+hash.toString(36)+'@qr.studio','DTSTAMP:'+created,
      'SUMMARY:'+escapeField(eventName.trim()),'DTSTART:'+from,'DTEND:'+to,
      venue.trim() && 'LOCATION:'+escapeField(venue.trim()),'END:VEVENT','END:VCALENDAR'].filter(Boolean).join('\r\n')
  }
  if (kind === 'link') {
    const value = fields.url.trim()
    if (!value) return ''
    try {
      const url = new URL(/^[a-z]+:\/\//i.test(value) ? value : 'https://' + value)
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
        (!url.hostname.includes('.') && url.hostname !== 'localhost' && !url.hostname.includes(':'))) throw Error()
      return url.href
    } catch {
      throw Error('Enter a valid website address, such as example.com.')
    }
  }
  if (kind === 'text') return fields.message.trim() ? fields.message : ''
  if (kind === 'email') {
    const address = fields.address.trim()
    if (!address && !fields.subject && !fields.body) return ''
    if (!/^[^\s@?#,;:]+@[^\s@?#,;:]+\.[^\s@?#,;:]+$/.test(address)) throw Error('Enter a valid email address.')
    const query = ['subject', 'body'].filter(key => fields[key])
      .map(key => key + '=' + encodeURIComponent(fields[key])).join('&')
    return 'mailto:' + address.replaceAll('%', '%25') + (query ? '?' + query : '')
  }
  const escape = value => value.replace(/[\\;,":]/g, '\\$&')
  if (!fields.ssid && !fields.password) return ''
  if (!fields.ssid) throw Error('Enter your network name.')
  const secured = fields.security !== 'nopass'
  if (secured && !fields.password) throw Error('Enter the Wi-Fi password.')
  return 'WIFI:T:' + fields.security + ';S:' + escape(fields.ssid) +
    (secured ? ';P:' + escape(fields.password) : '') + ';;'
}

function luminance(hex) {
  return hex.slice(1).match(/../g).reduce((sum, part, i) => {
    const x = parseInt(part, 16) / 255
    return sum + [0.2126, 0.7152, 0.0722][i] * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
  }, 0)
}

export function colourWarning(ink, paper, end = ink) {
  if (ink === paper && end === paper) return 'The code is invisible because the colours are identical.'
  const background = luminance(paper)
  const a = luminance(ink), b = luminance(end)
  if (Math.min(a,b) > background)
    return 'Light codes on dark backgrounds may be harder to scan. Test with a phone.'
  if ((background + .05) / (Math.max(a,b) + .05) < 4.5)
    return 'Low contrast may make this code hard to scan. Test with a phone.'
  return ''
}

export function makeSVG(value, ink, paper, pixels, logo, position) {
  let modules
  try {
    modules = QRCode.create(value, { errorCorrectionLevel: logo ? 'H' : 'M' }).modules
  } catch {
    throw Error('Too much data for one QR code. Shorten the content and try again.')
  }
  const n = modules.size
  const side = n + 8 // Four clear modules on every edge.
  let path = ''
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n;) {
      if (!modules.get(y, x)) { x++; continue }
      const start = x
      while (x < n && modules.get(y, x)) x++
      path += 'M' + (start + 4) + ' ' + (y + 4) + 'h' + (x - start) + 'v1H' + (start + 4) + 'Z'
    }
  }
  const badge = logoBadge(modules, logo, position && {x:position.x*side,y:position.y*side})
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + pixels + '" height="' + pixels +
    '" viewBox="0 0 ' + side + ' ' + side + '"><rect width="100%" height="100%" fill="' +
    paper + '"/><path shape-rendering="crispEdges" fill="' + ink + '" d="' + path + '"/>' + badge + '</svg>'
}

export function logoBadge(modules, logo, offset={x:0,y:0}) {
  const n = modules.size
  let badge = ''
  if (logo) {
    // Keep alignment patterns clear, including those at the centre of larger codes.
    const width = Math.floor(n * .1) * 2 + 1
    const middle = (n - width) / 2
    let best = Infinity
    for (let y = 0; y <= n - width; y++) {
      outer: for (let x = 0; x <= n - width; x++) {
        const d = (x - middle - offset.x) ** 2 + (y - middle - offset.y) ** 2
        if (d >= best) continue
        for (let i = y; i < y + width; i++)
          for (let j = x; j < x + width; j++)
            if (modules.isReserved(i, j)) continue outer
        best = d
        badge = '<rect x="' + (x+4) + '" y="' + (y+4) + '" width="' + width + '" height="' + width +
          '" fill="white"/><image x="' + (x+4.5) + '" y="' + (y+4.5) + '" width="' + (width-1) +
          '" height="' + (width-1) + '" href="' + logo + '"/>'
      }
    }
    if (!badge) throw Error('Remove the logo or shorten the content to keep the QR readable.')
  }
  return badge
}
