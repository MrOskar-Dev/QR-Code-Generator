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

// Each illustration has its own printable square on the 600-unit artboard.
export const aiFrames = [
  ['Dragon','A baby dragon in the clouds, holding a sign in its golden claws.',202,234,214,'#064733'],
  ['Moonwalk','An astronaut standing on the moon with Earth in the distance.',180,197,238,'#181c48'],
  ['Latte','An overhead view of a caramel latte with a square of white foam.',146,145,294,'#4c2210'],
  ['Roses','A wedding invitation with watercolour roses and a fine gold border.',154,144,310,'#52223a'],
  ['Arcade','A neon arcade at sunset with a pink and electric blue frame.',142,143,316,'#32105b'],
  ['Sunny','A happy golden retriever holding a sign under a blue sky.',180,248,242,'#442613']
].map(([name,prompt,x,y,size,ink])=>({name,prompt,x,y,size,ink,theme:'AI frames',shape:'Rounded'}))

export function registerFrames(source) {
  const frames = {}
  for (const {name,x,y,size} of aiFrames) {
    frames[name]={x,y,size,art:`<image width="600" height="600" href="${source(name)}"/>`}
  }
  themes['AI frames']=frames
  Object.assign(wraps,frames)
}
