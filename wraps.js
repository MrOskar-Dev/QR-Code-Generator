import { illustratedThemes } from './illustrations.js'

const mirror = part => part + `<g transform="translate(600 0) scale(-1 1)">${part}</g>`
const sparkle = (x,y,s,fill) => `<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" stroke="none" d="M0-26Q3-3 21 0Q3 3 0 26Q-3 3-21 0Q-3-3 0-26"/>`

function pet(cat) {
  const fur = cat ? '#91a5c4' : '#ffbc60'
  const shade = cat ? '#64799c' : '#d47937'
  const line = cat ? '#252644' : '#47263a'
  const ears = cat
    ? `<path fill="${fur}" d="M166 116Q149 16 172 13Q192 8 256 58L236 113Z"/><path fill="#ff999f" stroke="none" d="M180 83L177 33Q212 48 224 65Z"/>`
    : `<path fill="${shade}" d="M215 58Q168 35 138 80C108 120 88 174 124 196Q154 213 183 172L213 93Z"/><path stroke="#ffad65" stroke-width="9" d="M164 74Q132 98 122 142"/>`
  const eyes = `<ellipse fill="${line}" cx="232" cy="124" rx="15" ry="19"/><circle stroke="none" cx="227" cy="117" r="7" fill="white"/><path d="M215 86Q226 77 237 83" stroke-width="6"/><ellipse fill="#ff9081" stroke="none" cx="204" cy="156" rx="21" ry="10"/>`
  const feet = `<path fill="${fur}" d="M170 424Q96 382 77 450C54 535 101 566 174 523Z"/><path fill="#fff8ec" d="M162 494C120 452 65 477 65 518Q62 550 115 549H167Z"/><path stroke-width="5" d="M87 543Q82 527 91 520M112 548Q107 529 117 524"/>`
  const paw = `<g transform="translate(-21 0)"><path fill="#fff8ec" d="M142 253C76 234 77 332 121 331Q155 332 155 311Q172 297 157 281Q161 261 142 253Z"/><path stroke-width="5" d="M157 281Q151 275 140 276M155 311Q145 304 136 306"/></g>`
  return `<g stroke="${line}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" fill="none">
    <ellipse cx="300" cy="554" rx="258" ry="25" fill="#e3e6f1" stroke="none"/>
    <path fill="${fur}" d="M424 453Q518 436 512 349C510 303 565 313 562 363Q563 479 444 508Z"/>
    <path fill="#fff8ec" d="M510 394Q514 368 512 349C510 303 565 313 562 363L559 392L541 380L531 398Z"/>
    <path fill="${fur}" d="M154 267Q300 71 446 267L483 457H117Z"/>
    ${mirror(feet)}${mirror(ears)}
    <path fill="${fur}" d="M164 136Q172 28 300 28Q428 28 436 136C451 211 390 239 300 237C210 239 149 211 164 136Z"/>
    ${cat ? '<path stroke="#64799c" stroke-width="13" d="M300 35V68M267 40L275 59M333 40L325 59"/>' : '<path stroke="none" fill="#fff8ec" d="M275 34Q300 30 325 34C296 91 345 114 335 170H265C255 114 304 91 275 34Z"/>'}
    <path stroke="none" fill="#fff8ec" d="M300 136C215 125 209 215 258 222H342C391 215 385 125 300 136Z"/>
    ${mirror(eyes)}
    ${cat ? mirror('<path stroke-width="5" d="M192 166L130 154M194 180L136 192"/>') : ''}
    <path fill="${cat?'#ff96a3':line}" d="M279 153C277 137 323 137 321 153Q300 186 279 153Z"/>
    <path stroke="white" stroke-width="4" d="M288 151L296 149"/>
    <path d="M300 167V190"/>
    <rect x="134" y="201" width="332" height="364" rx="13" fill="#f4daba"/>
    <rect x="134" y="201" width="332" height="355" rx="13" fill="white"/>
    <path fill="#fff8ec" d="M247 180C249 218 283 220 300 189C317 220 351 218 353 180" stroke-width="7"/>
    ${mirror(paw)}
    <path fill="#ff6578" stroke-width="6" d="M503 110C450 69 493 42 508 72C536 42 560 91 503 110Z"/>
    ${sparkle(75,198,1,'#ffb429')}${sparkle(525,224,.8,'#ffb429')}${sparkle(83,77,.72,'#fa788a')}
  </g>`
}

const cloud = `<g stroke="#214478" stroke-width="8" stroke-linecap="round">
  <circle cx="461" cy="123" r="76" fill="#ffcd50"/>
  <path stroke="#ffaf30" stroke-width="12" d="M465 17V33M548 43L533 58M571 116H554M385 35L397 50"/>
  <path fill="#bde6ff" d="M129 524C25 524-17 389 66 334Q-14 216 104 172Q117 81 214 86C245-7 395 8 413 107Q522 98 521 221C602 242 603 341 548 381Q593 517 465 526Z"/>
  <path fill="white" stroke="none" d="M130 501C24 501 8 376 79 337Q-3 223 113 181Q125 92 222 96C255 2 386 25 404 119Q517 106 510 232C584 245 594 333 536 376Q575 502 462 501Z"/>
  <path fill="none" stroke="#daf1ff" stroke-width="10" d="M237 92Q268 30 339 55M83 213Q49 237 63 279"/>
  ${sparkle(89,88,1.2,'#76bdfa')}${sparkle(47,138,.6,'#ffb629')}
  <path stroke="#83baf7" stroke-width="14" d="M157 551l-11 19M307 551l-11 19M457 551l-11 19"/>
</g>`

const bubble = `<g stroke="#28214b" stroke-width="9" stroke-linejoin="round">
  <path fill="#9382ff" d="M132 58H480Q551 58 551 132V442Q551 515 474 515H259L135 584L153 515Q60 515 60 432V132Q60 58 132 58Z"/>
  <path fill="white" d="M123 38H465Q535 38 535 110V420Q535 493 461 493H246L127 565L149 493H123Q44 493 44 417V110Q44 38 123 38Z"/>
  ${sparkle(550,49,1.22,'#ffbd39')}${sparkle(53,485,1,'#ff7991')}
</g>`

// All artwork stays outside the square allocated to the complete QR, quiet zone included.
export const themes = illustratedThemes({
  Puppy:{x:149,y:226,size:302,art:pet(false)},
  Kitten:{x:149,y:226,size:302,art:pet(true)},
  Cloud:{x:119,y:137,size:362,art:cloud},
  Speech:{x:84,y:60,size:412,art:bubble}
})
export const wraps = Object.assign({}, ...Object.values(themes))
const shades = '<g stroke="#1b2138" stroke-width="8" stroke-linecap="round"><path d="M279 115Q300 104 321 115" fill="none"/>'+mirror('<path d="M186 103Q232 94 280 103Q280 153 239 153Q195 155 186 103Z" fill="#182441"/><path d="M205 113L220 111M232 110L246 109" stroke="#97ddef" stroke-width="6"/>')+'</g>'
const beach = '<rect width="600" height="600" rx="38" fill="#a9e8ff"/><circle cx="522" cy="81" r="48" fill="#ffcc54"/><path fill="#16b7c9" d="M0 305H600V540H0Z"/><path fill="#ffdc95" stroke="#fff" stroke-width="9" d="M-8 406Q102 465 300 430T608 400V610H-8Z"/>'+mirror('<path stroke="white" fill="none" stroke-linecap="round" stroke-width="7" d="M20 342q18-10 42 0t31 0M48 378h35"/>')
export function wrapCode(name, pixels, svg, side, extras = {}) {
  const {art,x,y,size} = wraps[name]
  const inner = svg.slice(svg.indexOf('>')+1,svg.lastIndexOf('</svg>'))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}" viewBox="0 0 600 600">${extras.beach ? beach : ""}${art}${extras.shades && ["Puppy","Kitten"].includes(name) ? shades : ""}<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 ${side} ${side}">${inner}</svg></svg>`
}
