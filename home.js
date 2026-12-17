import {aiFrames,exampleSettings} from './showcase.js'
import {designQR} from './designer.js'
import {makeSVG} from './qr.js'

const photos=import.meta.glob('./artwork/uses/*.webp',{eager:true,query:'?url',import:'default'})
const projects=[
  ['menu','Restaurant menu','Link to a menu','link'],
  ['business','Business card','Share contact details','vcard'],
  ['wedding','Wedding invitation','Link to an RSVP form','link'],
  ['social','Shop window','Share a social profile','social'],
  ['wifi','Guest Wi-Fi','Share a network','wifi'],
  ['event','Gig poster','Add a calendar event','event']
]
const el=id=>document.getElementById(id)
const url='https://makeitqr.com/'
const svgURL=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)

function card(parent,src,title,action,onClick) {
  const button=document.createElement('button')
  const img=new Image(500,500)
  img.alt=''
  img.loading='lazy'
  img.src=src
  const label=document.createElement('strong')
  label.textContent=title
  const link=document.createElement('span')
  link.textContent=action+' →'
  button.append(img,label,link)
  button.onclick=onClick
  el(parent).append(button)
}

export function mountHome(applyExample,openProject) {
  const slider=el('divider')
  function compare(amount) {
    slider.value=amount
    el('compare').style.setProperty('--split',amount+'%')
    slider.setAttribute('aria-valuetext',amount+'% classic, '+(100-amount)+'% illustrated')
  }
  slider.oninput=()=>compare(slider.value)
  el('showBefore').onclick=()=>compare(100)
  el('showAfter').onclick=()=>compare(0)
  el('beforeImage').src=svgURL(makeSVG(url,'#111111','#ffffff',960))
  el('jumpDemo').onclick=()=>el('frameDemo').scrollIntoView({block:'start'})
  el('quickStart').onclick=()=>el('startQR').click()
  for (const item of aiFrames) {
    const src=svgURL(designQR(url,exampleSettings(item),960).svg)
    const button=document.createElement('button')
    button.textContent=item.name
    button.setAttribute('aria-pressed','false')
    button.onclick=()=>{
      for(const option of el('demoPrompts').children) option.setAttribute('aria-pressed',option===button)
      el('demoText').textContent='“'+item.prompt+'”'
      el('afterImage').alt=item.name+' frame around a QR code for MakeItQR'
      el('afterImage').src=src
      el('demoUse').onclick=()=>applyExample(item)
      compare(0)
    }
    el('demoPrompts').append(button)
    card('frameCards',src,item.name,'Create similar',()=>applyExample(item))
  }
  el('demoPrompts').firstElementChild.click()
  compare(35)
  for(const [file,title,action,type] of projects)
    card('useCards',photos['./artwork/uses/'+file+'.webp'],title,action,()=>openProject(type))
}
