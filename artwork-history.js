const key='makeitqr.activeArtwork'
let opening
function database() {
  if (!opening) opening=new Promise((resolve,reject)=>{
    const request=indexedDB.open('makeitqr-artwork',1)
    request.onupgradeneeded=()=>{
      for (const name of ['images','tiles']) request.result.createObjectStore(name)
    }
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>resolve(request.result)
  })
  return opening
}

async function transaction(write,action) {
  const db=await database()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['images','tiles'],write?'readwrite':'readonly')
    tx.onabort=()=>reject(tx.error)
    const result=action(tx.objectStore('images'),tx.objectStore('tiles'))
    tx.oncomplete=()=>resolve(result?.result)
  })
}

// Only the generated artwork is persisted. The current QR payload is always
// supplied by the editor when the user reopens an illustration.
export function artworkHistory(onWarning) {
  const temporary=new Map()
  const tiles=new Map()
  const warn=()=>onWarning('Storage unavailable. New artwork is only available in this tab. Download it before leaving.')
  return {
    async list(){
      try {
        const rows=await transaction(false,(_,index)=>index.getAll())
        for (const row of rows) tiles.set(row.id,row)
      } catch { warn() }
      return tiles
    },
    active(){
      try { return localStorage.getItem(key) } catch { return null }
    },
    select(id){
      try {
        if (id) localStorage.setItem(key,id)
        else localStorage.removeItem(key)
      } catch { if (id) warn() }
    },
    async save(image,{src,qrStyle,mode,bounds}) {
      const id=crypto.randomUUID(), created=Date.now()
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=128
      const ctx=canvas.getContext('2d')
      ctx.drawImage(image,0,0,128,128)
      if (bounds) {
        const {x,y,scale}=bounds
        ctx.fillStyle='white'
        ctx.fillRect(Math.floor((.5+x-scale/2)*128),Math.floor((.5+y-scale/2)*128),Math.ceil(scale*128)+1,Math.ceil(scale*128)+1)
      }
      const tile={id,created,thumb:canvas.toDataURL('image/png')}
      const record={id,src,qrStyle,mode,bounds}
      try {
        await transaction(true,(images,index)=>{
          images.put(record,id)
          index.put(tile,id)
        })
      } catch { temporary.set(id,record); warn() }
      tiles.set(id,tile)
      return id
    },
    async load(id){
      return temporary.get(id) || transaction(false,images=>images.get(id))
    },
    async remove(id){
      if (!temporary.delete(id)) await transaction(true,(images,index)=>{
        images.delete(id)
        index.delete(id)
      })
      if (this.active()===id) this.select(null)
      tiles.delete(id)
    }
  }
}
