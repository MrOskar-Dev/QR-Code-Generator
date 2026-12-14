import { themes } from './wraps.js'

const normal = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l').replaceAll('×','x').replace(/[^a-z0-9]+/g,' ').trim()
const frames = Object.entries(themes).flatMap(([theme,items]) =>
  Object.keys(items).map(name=>({theme,name,key:normal(name)}))).sort((a,b)=>b.key.length-a.key.length)
const aliases = {
  Puppy:'dog|pupp|retriever|pies|psiak|psa|psem|szczeni', Kitten:'cat|kitt|kot|koci',
  Bunny:'krolik|zajac|rabbit',Bear:'niedzwiedz|mis',Fox:'lis',Lion:'lew|lwa',Penguin:'pingwin',Frog:'zab',Aquarium:'ryb|fish',
  Santa:'mikolaj|christmas|swiatecz',Pines:'sosn|choink',Snowman:'balwan',Gifts:'prezent',Rudolph:'renifer|reindeer',Wreath:'wieniec',Sleigh:'sanie',
  Bonnet:'mask|hood',Tyre:'opon|tire|wheel','Side glass':'szyb|window|samochod|auto|car',Formula:'f1|bolid',
  Football:'pilk|soccer',Hoops:'koszyk|basketball',Gym:'silown',Cloud:'chmur',Rainbow:'tecz',Garden:'ogrod',Peaks:'mountain|gory',Sun:'slonc',
  Rocket:'rakiet',Astro:'astronaut',Galaxy:'galakty',Coffee:'kaw',Donuts:'paczk|donut',Birthday:'urodzin',Wedding:'slub|wesele',Balloons:'balon'
}
const motifs = {
  None:'plain|bez wzoru|bez motywu',Paw:'paw|lapk|lapa',Heart:'heart|serc',Tree:'tree|choink',Star:'star|gwiazd',
  Butterfly:'butterfl|motyl',Moon:'moon|ksiezyc',Bolt:'bolt|piorun',Music:'music|nutk|muzyk',Flower:'flower|kwiat',Crown:'crown|koron'
}
const colours = {
  blue:['blue|niebies|blekit','#112b86','#165eb0'],green:['green|zielon','#06452c','#007453'],
  red:['red|czerwon','#861326','#bc243b'],pink:['pink|rozow','#761453','#b62372'],
  purple:['purple|violet|fiolet','#321660','#6733bb'],orange:['orange|pomarancz','#842d06','#ab4b02'],
  black:['black|czarn','#101010','#101010']
}
export function describe(text) {
  const words = normal(text)
  const matches = pattern => new RegExp('(?:^| )(?:'+pattern+')[a-z]*(?: |$)').test(words)
  const exact = frames.find(f=>(' '+words+' ').includes(' '+f.key+' '))
  const alias = Object.keys(aliases).find(name=>matches(aliases[name]))
  const frame = exact || frames.find(f=>f.name===alias)
  const motif = Object.keys(motifs).find(name=>matches(motifs[name]))
  const colour = Object.keys(colours).find(name=>matches(colours[name][0]))
  const pet = ['Puppy','Kitten'].includes(frame?.name)
  const shades = pet && matches('okular|sunglass|glasses')
  const beach = !!frame && matches('plaz|beach')
  const layers = [frame?.name,shades && 'Sunglasses',beach && 'Beach',motif && motif+' pattern',colour && colour+' QR'].filter(Boolean)
  return {frame,motif,shades,beach,layers,palette:colour && colours[colour].slice(1)}
}
