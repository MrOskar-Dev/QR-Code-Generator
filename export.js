export async function prepareExport(design, format, size, render) {
  if (format === 'svg') return {blob:new Blob([design], {type:'image/svg+xml'})}
  for (const width of [size, size / 2, size / 4]) {
    let canvas
    try {
      canvas = await render(design, width)
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      if (blob?.size) return {blob,width}
    } catch (error) {
      if (width === size / 4) throw error
    } finally {
      if (canvas) canvas.width = canvas.height = 0
    }
  }
  throw Error('PNG export failed')
}

export async function renderPNG(design, width) {
  if (typeof design === 'function') return design(width)
  // Rasterise the original vector at the requested size, including on a memory retry.
  const svg = design.replace(/width="[0-9]+" height="[0-9]+"/, 'width="'+width+'" height="'+width+'"')
  const image = new Image()
  await new Promise((resolve,reject)=>{
    image.onload = resolve
    image.onerror = reject
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  })
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = width
  try {
    canvas.getContext('2d').drawImage(image,0,0,width,width)
    return canvas
  } catch (error) {
    canvas.width = canvas.height = 0
    throw error
  }
}
