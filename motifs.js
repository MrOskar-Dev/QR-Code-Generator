// The same vector paths supply the picker icons and the ink-density masks.
const wing = 'M49 47Q35 17 5 12Q2 39 19 55Q7 78 29 85Q40 89 50 62Z M13 23Q29 28 39 44Q21 42 13 23Z M25 66Q34 55 40 60Q27 82 25 66Z'
const vectors = {
  Sleigh:'M4 22Q19 13 30 28L40 43H64Q75 43 79 31L87 35Q83 61 68 65H28L14 31L4 32Z M27 66H36V77H27Z M62 66H71V77H62Z M6 76H78Q92 76 87 62L95 59Q105 85 77 86H14Z',
  Butterfly: '<path fill-rule="evenodd" d="'+wing+'"/><path transform="translate(100 0) scale(-1 1)" fill-rule="evenodd" d="'+wing+'"/><ellipse cx="50" cy="53" rx="4" ry="22"/><path d="M50 38L41 22M50 38L59 22" fill="none" stroke="currentColor" stroke-width="4"/>',
  Moon: 'M70 6A46 46 0 1 0 94 70A39 39 0 0 1 70 6Z',
  Bolt: 'M44 3H80L58 39H87L23 98L40 59H13Z',
  Tree: 'M50 2L80 38H68L90 62H74L96 82H58V98H42V82H4L26 62H10L32 38H20Z',
  Cat: 'M10 47L8 6L36 24Q50 20 64 24L92 6L90 47C112 107-12 107 10 47Z M23 50Q41 47 42 62Q25 65 23 50Z M77 50Q59 47 58 62Q75 65 77 50Z M42 69H58L50 78Z',
  Music: 'M27 20L88 5V72A16 14 0 1 1 76 58V31L39 41V82A16 14 0 1 1 27 68Z',
  Flower: 'M50 15C74-19 99 16 82 33C111 33 102 72 80 68C100 93 56 112 50 83C44 112 0 93 20 68C-2 72-11 33 18 33C1 16 26-19 50 15Z M65 50A15 15 0 1 1 35 50A15 15 0 1 1 65 50Z',
  Crown: 'M2 20L28 42L50 8L72 42L98 20L86 72H14Z M15 79H85V91H15Z'
}
const stencils = new Map()
export function addPictures(picker) {
  for (const [name,vector] of Object.entries(vectors)) {
    if (name==='Sleigh') continue
    const paths = vector.startsWith('<') ? vector : '<path fill-rule="evenodd" d="'+vector+'"/>'
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.motif = name
    button.innerHTML = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">'+paths+'</svg>'+name
    picker.append(button)
  }
}

export function stencilFor(name) {
  if (!Object.hasOwn(vectors,name)) return null
  if (!stencils.has(name)) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 300
    const ctx = canvas.getContext('2d')
    ctx.scale(3,3)
    if (name === 'Butterfly') {
      const path = new Path2D(wing)
      ctx.fill(path,'evenodd')
      ctx.translate(100,0)
      ctx.scale(-1,1)
      ctx.fill(path,'evenodd')
      ctx.beginPath()
      ctx.ellipse(50,53,4,22,0,0,Math.PI*2)
      ctx.fill()
      ctx.lineWidth = 4
      ctx.stroke(new Path2D('M50 38L41 22M50 38L59 22'))
    } else ctx.fill(new Path2D(vectors[name]),'evenodd')
    const pixels = ctx.getImageData(0,0,300,300).data
    stencils.set(name,(x,y) => {
      if (Math.abs(x)>=1 || Math.abs(y)>=1) return false
      const i = Math.floor((1+y)*150)*300 + Math.floor((1+x)*150)
      return pixels[i*4+3]>=128
    })
  }
  return stencils.get(name)
}
