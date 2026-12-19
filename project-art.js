// Project media stays in the owner's existing RLS-protected project row.
export const artControls=['method','corner','fit','detail','balance','visibility','signStyle']

function position(value,limit=1){
  if(!value) return null
  const {x,y,scale}=value
  if(![x,y,scale].every(Number.isFinite) || Math.abs(x)>limit || Math.abs(y)>limit || scale<=0 || scale>2.5)
    throw Error('Invalid saved image position.')
  return {x,y,scale}
}

export function raster(src){
  if(typeof src!=='string' || !/^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklG)[A-Za-z0-9+/]+={0,2}$/.test(src))
    throw Error('Invalid saved image.')
  return src
}

function info(data){
  const result={bounds:position(data?.bounds)}
  if(result.bounds && (result.bounds.scale>1 || Math.max(Math.abs(result.bounds.x),Math.abs(result.bounds.y))+result.bounds.scale/2>.501))
    throw Error('Invalid saved frame.')
  for(const key of ['qrStyle','scene']) if(typeof data?.[key]==='string') result[key]=data[key].slice(0,3200)
  return result
}

export function artData(raw){
  const data={
    prompt:typeof raw.prompt==='string'?raw.prompt.slice(0,1600):'',
    style:['bold','mono'].includes(raw.style)?raw.style:'colour',
    useAI:!!raw.useAI,showOriginal:!!raw.showOriginal,baseDesign:!!raw.baseDesign,invert:!!raw.invert,
    photoPosition:position(raw.photoPosition,20000),signPosition:position(raw.signPosition)
  }
  for(const key of artControls) if(typeof raw[key]==='string') data[key]=raw[key].slice(0,3200)
  for(const key of ['source','generated','imported']){
    if(!raw[key]) continue
    data[key]={src:raster(raw[key].src)}
    if(key!=='imported') data[key].frameInfo=info(raw[key].frameInfo)
  }
  if(data.useAI && !data.source && !data.generated && !data.imported) throw Error('Missing project artwork.')
  return data
}

function asImage(image,side){
  const canvas=document.createElement('canvas')
  const width=image.naturalWidth || image.width,height=image.naturalHeight || image.height
  const factor=Math.min(1,side/Math.max(width,height))
  canvas.width=Math.max(1,Math.round(width*factor))
  canvas.height=Math.max(1,Math.round(height*factor))
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  return canvas
}

const encoded=new WeakMap()
export function captureImage(image){
  if(!image) return
  if(image.src?.startsWith('data:image/') && !image.src.startsWith('data:image/svg')) return image.src
  if(encoded.has(image)) return encoded.get(image)
  const canvas=image.toDataURL?image:asImage(image,2048)
  let src=canvas.toDataURL('image/png')
  // Camera scans can be much larger as PNG than the original upload.
  if(src.length>10500000) src=canvas.toDataURL('image/webp',.97)
  encoded.set(image,src)
  return src
}

export function smallPreview(image){
  if(!image || image.hidden || !image.complete || !image.naturalWidth) return
  try{return asImage(image,224).toDataURL('image/png')}
  catch{return undefined} // A preview failure must never block a project save.
}

export async function decodeArt(data){
  const images={}
  await Promise.all(['source','generated','imported'].map(async key=>{
    if(!data?.[key]) return
    const image=new Image()
    image.src=data[key].src
    try{await image.decode()}catch{throw Error('Could not open a saved image. Your current design is unchanged.')}
    if(image.width>4096 || image.height>4096) throw Error('Saved image is too large.')
    if(key==='imported'){
      images[key]=asImage(image,4096)
      encoded.set(images[key],data[key].src)
    }
    else{
      image.frameInfo=data[key].frameInfo
      images[key]=image
    }
  }))
  return images
}
