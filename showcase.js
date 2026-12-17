import {themes,wraps} from './wraps.js'

// The printed card leaves room for the paws and the full QR quiet zone.
export function registerViolet(src) {
  const Violet = {x:170,y:224,size:254,art:`<image width="600" height="600" href="${src}"/>`}
  themes.Featured = {Violet}
  wraps.Violet = Violet
}

export const examples = [
  {name:'Violet',theme:'Featured',ink:'#34105b',shape:'Rounded',tint:'#ead9ff'},
  {name:'Coffee',theme:'Food',ink:'#512616',shape:'Flow',tint:'#fff0de'},
  {name:'Rocket',theme:'Space',ink:'#162466',shape:'Square',tint:'#dfedff'},
  {name:'Fox',theme:'Animals',ink:'#66210d',shape:'Rounded',tint:'#ffebe4'}
]
export const exampleSettings = item => ({
  wrapper:item.name,shape:item.shape,ink:item.ink,paper:'#ffffff',motif:'None',
  mask:'auto',eyes:'Soft',frame:'None'
})
