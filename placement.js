// Locate the temporary colour patch or a square QR facsimile on an imported design.
function square(x,y,side,n) {
  const size=Math.min(n,Math.ceil(side)+2)
  const start=v=>Math.max(0,Math.min(n-size,Math.round(v-size/2)))
  return {x:(start(x)+size/2)/n-.5,y:(start(y)+size/2)/n-.5,scale:size/n}
}

export function findPatch(data,n) {
  const mask=new Uint8Array(n*n)
  for (let i=0;i<mask.length;i++) {
    const [r,g,b,a]=[data[i*4],data[i*4+1],data[i*4+2],data[i*4+3]]
    mask[i]=a>190 && r>175 && b>165 && g<105 && Math.abs(r-b)<85
  }
  const queue=new Int32Array(n*n)
  let best=null,largest=0
  for (let start=0;start<mask.length;start++) {
    if (!mask[start]) continue
    let end=0,left=n,right=0,top=n,bottom=0
    function take(i) {
      if (mask[i]) { mask[i]=0; queue[end++]=i }
    }
    take(start)
    for (let j=0;j<end;j++) {
      const i=queue[j], x=i%n, y=Math.floor(i/n)
      left=Math.min(left,x); right=Math.max(right,x)
      top=Math.min(top,y); bottom=Math.max(bottom,y)
      if (x) take(i-1)
      if (x<n-1) take(i+1)
      take(i-n); take(i+n)
    }
    const w=right-left+1,h=bottom-top+1
    if (end>largest && Math.min(w,h)>=n*.09 && Math.min(w,h)>.88*Math.max(w,h) && end>.86*w*h) {
      best=square(left+w/2,top+h/2,Math.max(w,h),n)
      largest=end
    }
  }
  return best
}

// Three matching finder rings identify the printed area even when the
// illustration has no decodable data. Both light and dark rings are accepted.
export function findPrintedArea(data,n) {
  const ring=[]
  const grey=new Uint8Array(n*n)
  for (let i=0;i<grey.length;i++)
    grey[i]=data[4*i+3]<128?255:(data[4*i]+2*data[4*i+1]+data[4*i+2])/4
  for (let r=6;r<n*.105;r++) {
    const inner=Math.round(r*.59), outer=Math.round(r*.87)
    for(let y=r;y<n-r;y++) for(let x=r;x<n-r;x++) {
      const p=y*n+x
      const polarity=grey[p]>128?1:-1
      if ((grey[p]-grey[p+inner])*polarity<60 || (grey[p]-grey[p-inner])*polarity<60) continue
      let matches=0
      for(const d of [1,-1,n,-n,n+1,n-1,1-n,-1-n]) {
        if ((grey[p+outer*d]-grey[p+inner*d])*polarity>50 &&
            (grey[p+Math.floor(r*.28)*d]-grey[p+inner*d])*polarity>45) matches++
      }
      if (matches>=7) ring.push({x,y,r,polarity,matches})
      if (ring.length>300) return null
    }
  }
  for(const a of ring) {
    const similar=ring.filter(b=>b.polarity===a.polarity && Math.abs(b.r-a.r)<=a.r*.25)
    for(const b of similar) {
      const dx=b.x-a.x
      if (Math.abs(a.y-b.y)>a.r*.4 || dx<5*a.r || dx>17*a.r) continue
      const c=similar.find(c=>Math.abs(c.x-a.x)<a.r*.4 && Math.abs(c.y-a.y-dx)<a.r*.55)
      if (c) return square((a.x+b.x)/2,(a.y+c.y)/2,Math.max(dx,c.y-a.y)+2.65*Math.max(a.r,b.r,c.r),n)
    }
  }
  return null
}
