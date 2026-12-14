// All measurements use a 600 x 600 artboard. Never put the code in a rotated group.
const ink='#20223c', white='#fff', red='#f04551', yellow='#ffca43', teal='#14b99a', blue='#4d90ff', pink='#ff82ab', purple='#9367ee', orange='#ff883c', navy='#304466'
const path=(d,fill='none',w=7,stroke=ink)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const oval=(x,y,a,b,c,w=7,s=ink)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`
const dot=(x,y,r,c,w=0,s=ink)=>oval(x,y,r,r,c,w,s)
const box=(x,y,a,b,r,c,w=7,s=ink)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`
const at=(x,y,svg,scale=1,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${svg}</g>`
const both=part=>part+`<g transform="translate(600 0) scale(-1 1)">${part}</g>`
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const radial=(n,r,fn,phase=0)=>many(n,i=>{const a=phase+i*360/n;return at(300+r*Math.sin(a*Math.PI/180),300-r*Math.cos(a*Math.PI/180),fn(i),1,a)})
const star=(x,y,r,c=yellow,a=0)=>at(x,y,path('M0-50L15-17 51-14 24 11 31 46 0 29 -31 46 -24 11 -51-14 -15-17Z',c,6),r/50,a)
const glint=(x,y,r,c=yellow)=>at(x,y,path('M0-32Q4-3 26 0Q4 3 0 32Q-4 3-26 0Q-4-3 0-32',c,0),r/32)
const heart=(x,y,r,c=red,a=0)=>at(x,y,path('M0 43C-96-15-28-67 0-29C28-67 96-15 0 43Z',c,6),r/50,a)
const snow=(x,y,r,c='#73d1fe')=>at(x,y,many(6,i=>at(0,0,path('M0 0V-40M-12-34L0-22 12-34','none',6,c),1,60*i)),r/40)
const sparkles=glint(77,93,32)+glint(120,54,16,pink)+glint(528,156,26,teal)+glint(530,61,16,yellow)
const shadow=oval(300,554,242,20,'#e2e6f2',0)
const face=(x,y,s=1)=>at(x,y,bothLocal(oval(-37,0,8,11,ink,0)+dot(-39,-4,3,white)+oval(-53,17,11,6,'#ff977e',0))+path('M-12 11Q0 26 12 11','none',5),s)
const bothLocal=a=>a+`<g transform="scale(-1 1)">${a}</g>`
const frame=(art,x=120,y=120,size=360)=>({x,y,size,art:`<g stroke-linecap="round" stroke-linejoin="round">${art}</g>`})
const card=(x,y,size,c=white,r=26)=>box(x-16,y-16,size+32,size+41,r,c)+box(x-8,y-8,size+16,size+16,r*.65,white,0)
const plaque=(head,c,extras='',paws='')=>frame(shadow+extras+head+card(126,197,348,c)+paws,126,197,348)
const mitts=c=>both(oval(98,290,35,47,c)+oval(118,271,16,22,c,5)+path('M68 303L121 315','none',9,white))
const fir=(x,y,s=1)=>at(x,y,box(-11,51,22,30,3,'#a46741',5)+path('M0-80L-44-15H-26L-57 22H-37L-71 61H71L37 22H57L26-15H44Z','#088864',6)+path('M-32-18L-10-13 5-20 28-16M-43 17L-24 13 4 21 40 14','none',7,white)+dot(-24,36,7,red)+dot(20,3,6,yellow)+star(0,-76,18),s)
const gift=(x,y,c,r,a=0)=>at(x,y,path('M0-32C-95-75-14-106 0-32C15-107 87-74 0-32Z',yellow,6)+box(-48,-32,96,78,6,c)+box(-54,-39,108,24,6,c)+box(-9,-39,18,85,2,yellow,5),r/50,a)
const hat=path('M199 97Q177 5 324 16Q379 16 439 86L385 76 374 106Z',red)+dot(436,83,24,white,6)+box(182,70,220,40,21,white)
const santa=oval(297,157,106,89,white)+oval(294,133,86,61,'#ffc395',5)+face(293,126,1.13)+both(oval(270,163,34,18,white,5))+oval(298,148,20,13,'#ff9079',4)+hat
const bow=(x,y,s,c=red)=>at(x,y,path('M-7 8L-37 62 -8 52 0 63 12 36 39 59 40 36 10 5Z',c)+path('M0 0Q-89-72-74 5Q-78 57 0 10Q82 59 74 3Q83-69 0 0Z',c)+box(-17,-15,34,36,11,c,5),s)
const holly=path('M0 0Q-36 1-53-22Q-24-28 0 0Q25-37 52-20Q31 1 0 0Z','#15865a',4)+dot(-8,1,10,red,3)+dot(9,3,9,red,3)
const christmas={
  Santa:frame(shadow+both(snow(78,120,38)+snow(126,55,21))+santa+card(138,228,324,red)+mitts(red),138,228,324),
  Pines:frame(shadow+box(78,82,444,432,44,'#154a4d')+card(115,116,370)+both(fir(66,487,.83)+fir(130,527,.63)+snow(58,239,26))+fir(299,64,.54)+snow(210,54,21)+snow(392,52,21),115,116,370),
  Wreath:frame(dot(300,300,257,'#094238',9)+radial(28,252,i=>oval(0,0,39,28,i%2?'#188158':'#38af74',4)+dot(0,-10,9,red,3))+card(127,127,346,'#ffe4af')+bow(300,64,1.3)+at(300,537,holly,1.3),127,127,346),
  Snowman:plaque(dot(300,128,103,white,7)+box(218,14,164,75,13,navy)+box(208,53,184,28,4,red)+box(180,73,240,18,8,ink)+face(300,129,1.24)+path('M296 135L361 147 296 156Z',orange,4),blue,both(snow(91,94,41)+snow(72,432,27)),mitts(teal)),
  Gifts:frame(shadow+box(75,90,450,438,18,red)+box(259,90,82,438,0,yellow)+box(75,271,450,54,0,yellow)+card(117,120,366)+bow(300,67,1.53,yellow)+gift(84,519,blue,41,-8),117,120,366),
  Rudolph:plaque(both(path('M251 124Q158 103 168 25M169 75L128 49M177 86L214 43','none',18,'#833f2e')+oval(192,134,53,26,'#ce8854'))+oval(300,138,112,94,'#e5a065')+face(300,121,1.23)+oval(300,156,51,31,'#ffdfaf',0)+oval(300,149,28,22,red,5)+dot(292,141,6,white),teal,sparkles,both(oval(106,272,30,43,'#72372b'))),
  Bauble:frame(dot(300,320,263,red,9)+box(245,40,110,46,10,yellow)+oval(300,28,22,19,'none',7)+both(snow(95,181,29,white)+snow(87,389,30,white))+card(132,150,336,'#ffecac')+at(300,94,holly)+star(300,538,30),132,150,336),
  Ginger:plaque(dot(300,130,114,'#bd703b',7)+path('M202 87Q230 118 252 85T302 85T354 85T397 85','none',12,white)+face(300,132,1.48),'#cb7839',sparkles,both(oval(90,344,31,56,'#cb7839')+path('M73 315Q110 334 75 348T81 372','none',8,white))+bow(300,557,.65)),
  Sleigh:frame(fir(125,113,.93)+fir(224,78,.66)+gift(407,115,red,54,8)+gift(305,94,teal,49,-8)+card(126,143,348,'#fff0cc')+path('M46 343L107 456V498H493L533 431Q577 404 573 445Q567 531 453 540H145Q73 534 46 343Z',red)+path('M141 541L112 571M451 541L472 571M70 573H492Q541 573 540 540','none',12,'#d38d25'),126,143,348),
  'Santa hat':frame(card(103,177,394,'#0d805b')+at(-73,14,hat,1.41)+both(snow(47,379,25)+at(67,526,holly,.79,67)),103,177,394)
}
function animal(fur,ear,background,extra='') {
  const ears=both(ear)
  const head=oval(300,134,119,91,fur)+extra+face(300,122,1.4)
  const paw=both(oval(102,237,32,39,fur)+path('M89 256V272M106 256V273','none',4))
  return plaque(ears+head,background,sparkles,paw)
}
const roundEar=c=>dot(208,73,48,c,7)+dot(208,73,27,'#f49e89')
const panda=animal(white,dot(209,66,45,ink),teal,both(oval(248,124,30,35,'#45475d',0))+oval(300,145,14,10,ink,0))
const bunny=plaque(both(oval(239,86,36,78,white)+oval(239,85,18,58,'#ffacc5',0))+oval(300,152,113,77,white)+face(300,140,1.25)+dot(300,148,8,pink),pink,both(heart(110,89,29,pink,-20)),both(oval(104,317,29,47,white))+bow(299,558,.61,pink))
const fish=(x,y,c,s,a=0)=>at(x,y,path('M-45 0L-84-33V33Z',c)+oval(0,0,56,36,c)+dot(27,-6,7,ink)+path('M-8-32Q-26 0-8 32','none',9,white),s,a)
const animals={
  Panda:panda,
  Bunny:bunny,
  Bear:animal('#bc774e',roundEar('#bc774e'),yellow,oval(300,150,46,32,'#ffdbab',0)+oval(300,140,14,9,ink,0)),
  Fox:animal(orange,path('M187 120L176 15 270 77Z',orange)+path('M197 88L190 38 228 67Z','#ffe0ba',0),teal,both(path('M190 109Q239 196 300 140V190H217Z','#fff7e6',0))+dot(300,139,12,ink)),
  Lion:animal('#ffcf58',roundEar(yellow),orange,both(path('M188 61Q120 44 152 107Q101 138 169 169Q134 221 222 204L212 164Q165 123 220 62Z','#d97930'))+oval(300,153,40,28,'#fff1c8',0)+dot(300,140,11,ink)),
  Penguin:frame(shadow+box(72,20,456,546,184,navy)+both(oval(246,145,88,97,white,0)+dot(245,104,14,ink)+dot(241,100,4,white)+oval(171,553,74,28,orange))+path('M257 138L300 110 343 138 300 161Z',orange,5)+card(121,182,358)+both(oval(79,320,35,109,navy)+snow(73,121,34)),121,182,358),
  Frog:frame(shadow+box(48,119,504,424,89,'#83cf5f')+both(dot(161,120,94,'#83cf5f',8)+dot(161,111,66,white,5)+dot(168,112,38,ink)+dot(155,100,12,white)+oval(78,227,22,13,pink,0))+path('M271 142Q300 175 329 142')+card(130,191,340,'#d9f9b9')+both(oval(108,537,75,29,'#83cf5f')),130,191,340),
  Aquarium:frame(box(49,66,502,466,115,'#adf1fb')+card(114,114,372)+fish(196,65,orange,.92,-9)+fish(391,524,pink,.88,174)+both(dot(72,217,16,white,4)+dot(75,161,9,white,4)+path('M83 440Q22 397 63 352Q92 379 83 440',teal,5)),114,114,372)
}

// Cars use close-up views so the square belongs to the vehicle itself.
// Keep the QR upright, even on the cars seen from above.
const steel='#a1b5cd', chrome='#e5f3ff', rubber='#151827', glass='#234160'
const fill=(d,c)=>path(d,c,0)
const line=(d,c=ink,w=5)=>path(d,'none',w,c)
const screw=(x,y,r=7)=>dot(x,y,r,steel,3)+line(`M${x-r*.45} ${y+r*.45}l${r*.9} ${-r*.9}`,rubber,2.5)
const grille=(x,y,w,h,count,c=navy)=>box(x,y,w,h,9,rubber,5)+many(count,i=>box(x+8,y+6+(h-8)*i/count,w-16,(h-12)/count*.46,2,c,0))
const lens=(x,y,r)=>at(x,y,dot(0,0,50,chrome,6)+dot(0,0,39,'#9cdcff',5)+dot(0,0,22,white)+line('M-27-11Q-21-27 0-29',white,8)+line('M3 30Q23 27 28 9','#528fc6',5),r/50)
const wingMirror=c=>both(path('M90 151L48 135V157L98 180Z',rubber,5)+path('M59 119Q16 108 10 131Q2 163 50 158L64 144Z',c,6)+line('M22 132L47 130',white,5))
const rubberFeet=both(box(76,438,85,132,23,rubber)+many(3,i=>line(`M${96+i*22} 524v34`,'#3e4459',7)))
const driverDoor=frame(
  path('M45 536V96Q45 39 112 36H359Q398 36 425 80L555 345V545L465 566H84Q45 566 45 536Z','#1059c6',9)+
  path('M53 393V94Q53 49 115 49H360Q392 49 413 87L544 349V398Z','#4baaff',0)+
  path('M78 362V107Q78 66 123 66H347Q381 66 395 100L514 362Z',rubber,6)+
  path('M96 343V113Q96 84 124 84H337Q368 84 380 112L480 343Z','#7bd5f6',0)+
  fill('M378 109L432 222 355 343H208Z','#c5f5ff')+
  fill('M452 269L478 340H411Z','#3f88b6')+
  line('M107 359V88M384 124V350',ink,12)+
  line('M50 381H534',chrome,8)+line('M54 394H542','#093a87',8)+
  fill('M48 547L242 398H326L111 562H80Z',white)+fill('M139 562L353 398H393L181 562Z','#ffbc26')+
  fill('M225 557L546 487V539L461 558Z','#0c397e')+
  line('M72 540H457L528 525','#3da4fd',6)+
  box(82,414,122,41,20,'#064298',4)+box(91,417,107,19,9,chrome,5)+dot(182,427,5,ink)+
  path('M454 377L482 310H515L499 377Z',ink)+
  path('M451 333Q431 274 494 266Q577 257 579 303Q580 335 537 344L474 349Z','#ffc234',7)+
  fill('M447 314Q475 337 574 305Q568 343 475 344Z',rubber)+line('M465 288Q494 272 536 282',white,7)+
  box(112,87,266,266,8,white,5)+checksForDoor(),116,91,258)
function checksForDoor(){
  return at(397,417,many(5,i=>box(22*i,i%2*22,22,22,0,white,0)+box(22*i,44+i%2*22,22,22,0,white,0)),.96)
}
const bonnet=frame(
  path('M107 64Q300-12 493 64L551 211L565 394Q567 513 497 546Q300 602 103 546Q33 513 35 394L49 211Z','#df243a',9)+
  wingMirror(red)+
  path('M115 68Q300 10 485 68L505 165Q300 122 95 165Z',glass,7)+
  fill('M122 74Q184 52 272 49L184 142 109 154Z','#497594')+
  fill('M312 48L358 51 282 136H235Z','#537e9e')+
  line('M100 161Q300 116 500 161',rubber,9)+both(
    path('M57 251L91 176 132 173 118 403 60 366Z','#ff4d45',4,'#b81732')+
    line('M84 212L68 317','#ff8a6d',7)+
    many(4,i=>fill(`M80 ${253+i*23}l30-14 -2 14 -30 14Z`,rubber))+
    path('M48 370L142 421 167 468 73 439Z',rubber,7)+
    line('M64 391L126 426 139 443','#a6ebff',11)+
    line('M102 183L146 173 149 399 195 471','#a11530',5))+
  fill('M265 149H335L344 491H256Z',white)+fill('M295 149H305V491H295Z',red)+
  path('M63 469L161 493H439L537 469 487 544Q300 599 113 544Z',rubber,6)+
  both(path('M86 485L151 511 170 536 120 526Z',navy,3)+line('M130 549L288 564','#ec3941',8))+
  grille(193,509,214,38,3)+path('M281 463H319L300 484Z',yellow,4),157,160,286)

function alloy(x,y,r,heavy=false){
  return at(x,y,dot(0,0,281,rubber,7)+
    many(48,i=>at(0,0,heavy?box(-14,-289,28,39,5,'#363c4f',4):line('M-13-278L0-264 13-278','#525a6a',7),1,i*7.5))+
    dot(0,0,244,'none',5,'#54586b')+dot(0,0,231,heavy?'#636e74':chrome,7)+
    dot(0,0,215,'#41485d',6)+
    many(12,i=>at(0,0,path('M-18-210L-6-143 19-142 27-209Z',steel,4)+line('M-9-201L1-160',chrome,5)+screw(4,-193,8),1,i*30))+
    box(-157,-157,314,314,30,rubber,7)+box(-149,-149,298,298,22,white,0),r/281)
}
const tyre=frame(alloy(300,300,281),155,155,290)
const safari=frame(
  rubberFeet+box(118,13,364,78,17,rubber,7)+many(6,i=>box(130+58*i,23,48,32,8,'#ffe599',4))+
  path('M57 474L65 162 87 86Q91 61 123 61H477Q509 61 513 86L535 162 543 474Z','#cc8738',8)+
  box(81,82,438,209,27,glass)+fill('M95 185L185 95H276L96 250Z','#5f8eab')+
  line('M300 84V275M76 280H529',ink,9)+
  both(box(15,152,44,96,14,rubber)+box(23,162,24,57,8,steel,0)+box(48,298,60,141,14,ink)+
    box(57,310,42,34,7,orange,0)+box(57,351,42,48,6,red,0)+box(57,406,42,20,4,white,0))+
  box(31,465,538,68,13,'#343f50')+both(box(47,471,76,51,8,steel,5)+screw(64,494)+screw(107,494))+
  alloy(300,302,199,true)+box(182,184,236,236,22,rubber,4)+box(188,190,224,224,14,white,0),190,192,220)
const camper=frame(
  rubberFeet+box(66,35,468,496,72,'#fff3d4',8)+wingMirror(teal)+
  box(85,66,430,294,48,glass,8)+both(fill('M101 123L134 89V292L98 328Z','#619eb6')+line('M113 177V236','#ace1ec',9))+
  path('M66 357Q188 362 300 495Q412 362 534 357V487Q528 535 477 535H123Q72 535 66 487Z','#0cb4a5')+
  both(lens(137,444,44)+box(105,384,53,19,9,orange,4)+line('M108 475L174 484','#066f70',5))+
  dot(300,442,41,chrome,6)+path('M272 432L300 460 328 432M282 420L300 438 318 420','none',8,teal)+
  box(44,503,512,39,15,chrome,7)+both(box(163,495,31,58,10,navy,5))+
  line('M170 50H430',white,9),162,76,276)
// Open wheel car, rear wing at the bottom.
const formula=frame(
  both(box(29,83,95,153,24,rubber)+box(16,351,111,173,24,rubber)+
    many(3,i=>line(`M${54+22*i} 92V226M${44+29*i} 361V515`,'#323543',6))+
    path('M123 119L259 165 126 192 123 178 200 162 123 137Z',navy,5)+
    path('M116 384H237V423L116 506V481L175 416H116Z',navy,5)+
    path('M56 51L276 13V68L56 77Z',red,6)+box(43,30,23,55,6,rubber,5)+
    line('M81 57L221 39',white,6))+
  path('M270 14H330L359 164 449 218 433 452 362 518H238L167 452 151 218 241 164Z','#ef343e',8)+
  fill('M286 21H314L322 154H278Z',white)+
  both(path('M162 222L131 239V364L160 443Z',rubber)+path('M226 158L168 133H147V156L220 178Z',red,5))+
  oval(300,159,60,54,rubber,5)+dot(300,148,36,yellow,6)+box(268,124,64,21,10,glass,4)+
  box(161,205,278,278,24,rubber,5)+
  box(102,516,396,63,8,ink,5)+box(118,526,364,34,5,red,0)+
  both(box(96,499,22,89,5,navy,5)+line('M137 543H216',white,6)),170,214,260)
const drift=frame(
  rubberFeet+both(path('M116 58H147L169 159H118Z',ink))+
  path('M36 16L87 31H513L564 16 568 62H32Z',rubber,8)+
  line('M49 52H551','#c19bff',6)+
  path('M51 393L107 312 146 108Q149 80 192 78H408Q451 80 454 108L493 312 549 393V504L454 546H146L51 504Z','#8446d9',9)+
  path('M105 356L159 108Q164 94 199 94H401Q436 94 441 108L495 356Z',glass,7)+
  both(fill('M130 344L161 190V277Z','#7ddaeb')+
    path('M62 395L110 327 121 376 197 396 165 420Z','#aa6dfa',0))+
  box(64,372,472,90,27,rubber,7)+
  both(dot(115,416,32,red,4)+dot(115,416,19,'#7e1b49')+dot(115,416,9,'#fff3ca')+
    dot(196,416,28,red,3)+dot(196,416,14,'#ffb57a')+line('M95 389H168','#ffadbc',4))+
  box(247,399,106,35,5,chrome,3)+line('M263 416H337',navy,8)+
  path('M64 485L121 472H479L536 485 482 545H118Z',rubber,6)+
  both(oval(135,505,39,25,steel,4)+oval(135,505,27,16,ink,0)+line('M224 493L209 542',navy,9))+
  line('M89 551H511','#14d7cc',10),171,102,258)
const dial=frame(
  dot(300,300,286,rubber,8)+dot(300,300,272,steel,4)+dot(300,300,263,'#18213c',6)+
  many(10,i=>{
    const distance=i%3===0?228:198
    const a=(i*30-135)*Math.PI/180
    const x=300+Math.sin(a)*distance, y=300-Math.cos(a)*distance
    return `<text x="${x}" y="${y+8}" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" font-weight="bold" fill="${i>7?red:white}">${i}</text>`
  })+many(55,i=>at(300,300,line(`M0-248V-${i%18===0?238:i%6?232:215}`,i>42?red:i%6?'#7996ab':white,i%6?4:10),1,-135+i*5))+
  path('M132 471A238 238 0 1 1 506 181','none',5,teal)+
  path('M506 181A238 238 0 0 1 468 471','none',6,red)+
  box(150,150,300,300,0,navy,4)+
  at(300,508,box(-83,-33,166,66,25,rubber,6)+path('M-67 2L68-24 -66 17Z',red,3)+dot(-47,5,13,chrome,4))+
  both(screw(115,489,8)),150,150,300)
const engine=frame(
  box(37,64,526,495,54,rubber,9)+
  box(164,16,272,86,16,steel,7)+grille(178,26,244,64,6)+
  both(box(53,78,92,129,16,steel)+box(61,93,77,42,5,navy,4)+
    dot(93,160,19,yellow,4)+line('M82 160H104M93 149V171',ink,4)+
    many(4,i=>at(0,i*62,line('M152 224H104Q60 224 60 267V295',ink,47)+
      line('M152 224H104Q60 224 60 267V295',steel,34)+
      line('M149 216H108Q58 216 53 263',chrome,8)+box(111,203,23,42,5,navy,4)))+
    dot(86,487,44,navy,6)+dot(86,487,28,steel,6)+dot(86,487,13,ink)+
    path('M128 163L163 102H256L270 157Z',red,6))+
  box(131,121,338,364,32,'#e03636',8)+box(151,152,298,298,16,ink,4)+
  both(screw(155,141)+screw(155,464)+screw(197,141)+screw(197,464))+
  many(6,i=>box(168+i*45,496,39,41,8,steel,4)+box(174+i*45,502,27,11,4,white,0)),160,161,280)
const hotRod=frame(
  both(box(18,350,100,206,44,rubber,6)+line('M45 425V518M71 425V530M96 425V516',navy,6)+
    path('M13 448Q13 314 80 314L147 346 133 434Q72 388 13 448Z',orange,8)+
    line('M27 404Q39 350 64 341','#ffe287',7))+
  path('M145 190L167 53Q300 8 433 53L455 190Z','#ffad22',8)+
  path('M170 147L187 67Q300 36 413 67L430 147Z',glass,6)+
  fill('M198 72L262 61 206 133 181 133Z','#8dcedf')+line('M300 54V150',ink,7)+
  box(122,125,356,381,75,yellow,8)+box(135,143,330,357,52,chrome,6)+
  box(148,154,304,333,36,rubber,5)+many(21,i=>line(`M${166+i*13.4} 163V475`,steel,5))+
  box(162,185,276,276,12,ink,6)+both(lens(75,264,61)+dot(74,352,18,orange,5))+
  path('M68 482Q300 535 532 482V518Q300 570 68 518Z',chrome,7)+
  both(box(167,484,37,75,12,steel,6)+line('M178 499V543',white,6)),170,193,260)
const cars={
  'Side glass':driverDoor,Bonnet:bonnet,Tyre:tyre,'4×4':safari,Camper:camper,
  Formula:formula,Drift:drift,Tacho:dial,Engine:engine,'Hot rod':hotRod
}
function ball(type,r=78) {
  const art={
    Football:dot(0,0,80,white,7)+many(5,i=>at(0,0,path('M0-23L0-57 -28-74Q0-84 28-74L0-57',ink,5),1,72*i))+path('M0-30L29-9 17 24H-17L-29-9Z',ink,4),
    Hoops:dot(0,0,80,orange,7)+path('M-80 0H80M0-80V80M-59-54Q-6 0-59 54M59-54Q6 0 59 54','none',6),
    Tennis:dot(0,0,80,'#c8e943',7)+path('M-53-53Q7 0-53 53M53-53Q-7 0 53 53','none',9,white),
    Baseball:dot(0,0,80,white,7)+bothLocal(path('M-53-53Q7 0-53 53','none',6,red)+many(7,i=>at(-24-2.8*(i-3)**2,15*(i-3),path('M-8-2L8 2','none',4,red),1,16*(3-i)))),
    Pool:dot(0,0,80,ink,7)+dot(0,0,48,white)+dot(0,-15,13,white,9)+dot(0,13,16,white,9)+path('M-56-33Q-45-52-23-58','none',6,white)
  }
  return at(0,0,art[type],r/80,-16)
}
const field=box(60,28,480,544,40,'#3db57b')+box(86,55,428,490,5,'none',6,white)+box(196,55,208,83,1,'none',6,white)+box(196,462,208,83,1,'none',6,white)+path('M86 300H514','none',7,white)
const trophy=both(path('M141 117H31Q30 261 135 278','none',24,'#e69818'))+path('M107 68H493V359Q489 469 343 479L374 540H226L257 479Q111 469 107 359Z',yellow)+box(181,518,238,53,13,navy)+box(217,530,166,28,5,yellow,0)
const sport={
  Football:frame(field+card(132,132,336)+at(505,503,ball('Football',58))+at(84,84,ball('Football',58)),132,132,336),
  Hoops:frame(box(47,36,506,463,46,red)+card(110,67,380)+path('M160 477L209 566H391L441 477Z','#cdeafa')+many(6,i=>path('M'+(172+i*42)+' 477l40 80','none',6,white))+box(145,458,310,25,9,orange)+at(311,520,ball('Hoops',58)),110,67,380),
  Tennis:frame(both(at(99,243,box(-12,0,24,243,8,navy)+oval(0,-110,93,144,'#76cc91',13)+many(5,i=>path('M'+(i*30-60)+'-210v202M-75 '+(i*40-190)+'h150','none',4,white)),.82,3))+card(138,129,324,teal)+at(472,75,ball('Tennis',54))+at(92,499,ball('Tennis',55)),138,129,324),
  Baseball:frame(both(at(298,302,path('M-9 296L-24-272Q0-309 24-272L9 296Z','#f4bc70')+box(-22,265,44,17,6,red),1.28,-44))+card(126,141,348,blue)+at(300,76,ball('Baseball',59)),126,141,348),
  Champion:frame(trophy+card(139,110,322)+star(300,62,46)+both(glint(60,61,29)),139,110,322),
  Gym:frame(card(113,103,374,blue)+both(box(47,150,34,300,10,navy)+box(13,189,100,58,9,ink)+box(13,353,100,58,9,ink)+box(26,169,74,27,8,blue)+box(26,405,74,27,8,blue))+path('M315 483L257 541H293L277 589 350 522H309Z',yellow,5),113,103,374),
  Pool:frame(box(47,47,506,506,36,'#854e3c')+box(72,72,456,456,21,'#097d6c')+card(120,120,360)+at(78,78,ball('Pool',54))+dot(521,512,49,red,7)+dot(509,493,13,white)+dot(390,530,38,yellow,7)),
  Rugby:frame(field+card(122,85,356)+at(432,519,oval(0,0,122,59,'#ab5439')+path('M-73-44V44M73-44V44M-36 0H36M-17-12V12M0-12V12M17-12V12','none',8,white),.8,-21),122,85,356),
  Medal:frame(path('M110 13H240L302 101 363 13H490L362 199H239Z',blue)+dot(300,333,247,yellow,9)+dot(300,333,221,'#eaa032')+card(138,171,324,white)+star(300,121,40),138,171,324),
  Skates:frame(card(110,81,380,purple)+at(296,507,path('M-249-27Q-231 22-175 22H175Q231 22 249-27','none',24,ink)+path('M-249-31Q-231 18-175 18H175Q231 18 249-31','none',12,pink)+bothLocal(dot(154,50,23,yellow,6)+dot(154,50,8,ink)))+sparkles,110,81,380)
}

const blossom=(x,y,r,c,a=0)=>at(x,y,many(7,i=>at(0,0,oval(0,-29,16,26,c,4),1,i*360/7))+dot(0,0,20,yellow,4)+dot(-6,-6,5,white),r/55,a)
const leaf=(x,y,s,a,c=teal)=>at(x,y,path('M0 0Q-69-32 0-99Q63-36 0 0Z',c,5)+path('M0 0V-67M0-28L18-45M0-46L-16-63','none',4,'#106f57'),s,a)
const butterfly=(x,y,s,a)=>at(x,y,bothLocal(path('M0 5Q-80-102-76-25Q-76 1-41 8Q-66 50-28 50Q-6 50 0 5Z',purple,6)+dot(-43,-18,13,pink)+dot(-29,28,9,white)+path('M0 0Q-4-34-19-37','none',5))+oval(0,3,7,29,ink),s,a)
const mountain=path('M16 253L216 21 314 112 416 53 585 253Z','#5887a9')+path('M126 126L216 21 297 96 243 82 218 112 183 86Z',white,4)+path('M355 89L416 53 478 127 415 105 397 126Z',white,4)
const rainbow=many(5,i=>path('M'+(34+21*i)+' 290a'+(266-21*i)+' '+(266-21*i)+' 0 0 1 '+(532-42*i)+' 0','none',21,[red,orange,yellow,teal,blue][i]))
const cactus=(x,y,s)=>at(x,y,path('M-17 0V-58Q-75-58-65-115Q-56-145-43-113V-87H-17V-173Q0-204 17-173V-116H40V-136Q52-165 66-136Q78-83 17-83V0Z','#56bf76',6)+box(-38,-9,76,61,9,orange)+box(-44,-15,88,21,5,'#ffc26c')+blossom(0,-179,23,pink),s)
const nature={
  Garden:frame(card(111,111,378,'#228568')+both(leaf(87,153,1.1,-16)+leaf(79,109,1,63)+blossom(85,90,64,pink)+leaf(80,456,1,-22)+blossom(86,491,65,white)+blossom(154,519,46,orange))+blossom(278,69,45,pink),111,111,378),
  Peaks:frame(dot(314,133,104,yellow,7)+mountain+card(120,164,360,navy)+both(fir(85,434,.91)+fir(73,514,.64)),120,164,360),
  Rainbow:frame(rainbow+card(113,153,374,blue)+both(dot(51,320,32,white,6)+dot(80,295,34,white,6)+dot(83,337,36,white,6)+star(97,530,37)),113,153,374),
  Jungle:frame(radial(18,182,i=>leaf(0,0,1,i%2?18:-18,i%2?'#4bcd7a':'#17806c'))+card(110,110,380,'#034a45')+both(blossom(101,99,43,red)+blossom(94,481,41,orange)),110,110,380),
  Meadow:frame(card(114,110,372,'#afd8b7')+path('M36 535Q76 522 67 280M493 527Q567 489 520 265','none',8,'#08754d')+both(many(4,i=>blossom(70+i%2*16,265+i*76,35,i%2?pink:white)))+butterfly(196,76,.88,-15)+butterfly(482,133,.76,38),114,110,372),
  Cactus:frame(dot(299,277,261,'#ffcb84')+card(116,105,368,'#ffe7bb')+cactus(76,470,.84)+cactus(527,512,.92)+blossom(138,492,39,red),116,105,368),
  Autumn:frame(card(113,113,374,'#8d4732')+radial(16,257,i=>at(0,0,path('M0 34V10L-45-6 -26-12 -33-35 -9-25 0-49 12-23 33-35 26-12 45-6 0 10Z',[red,orange,yellow][i%3],4),.9,20)),113,113,374),
  Ocean:frame(box(48,80,504,436,63,blue)+card(108,107,384)+many(7,i=>at(77+i*74,509,path('M-48 24Q-23-50 35-16Q3-6 48 24','#62d9ed',5)))+fish(178,73,orange,.82,-9)+star(485,84,44,orange),108,107,384),
  Sun:frame(radial(16,247,i=>path('M-40 15L0-49 40 15Z',i%2?yellow:orange,5))+dot(300,300,240,yellow,6)+card(127,127,346),127,127,346)
}
const planet=(x,y,r,c,a=-19)=>at(x,y,dot(0,0,65,c,6)+path('M-48-22Q-19-63 22-47','none',11,'#fff7db')+path('M-65-11C-218 21 218 21 65-11C251 44-251 44-65-11Z',yellow,5)+dot(24,31,10,'#ffffff90'),r/65,a)
const rocket=(x,y,s,a)=>at(x,y,path('M-23 47Q-33 102 0 135Q34 88 23 47Z',orange)+path('M-8 55L0 104 11 55',yellow,0)+bothLocal(path('M-30-18Q-83 8-63 73L-21 39Z',red))+path('M-30 55Q-60-45 0-119Q60-45 30 55Z',white)+path('M-31-62L0-119 31-62Z',red,5)+dot(0,-12,24,blue,6)+dot(-7,-20,8,white),s,a)
const night=box(54,52,492,496,82,'#302556')+card(110,110,380,'#7662d9')+both(glint(69,174,24)+glint(181,73,20,white)+glint(76,347,17,pink)+dot(75,390,6,white))
const alien=path('M181 91C183-4 423-9 420 91Q419 161 300 194Q182 164 181 91Z','#a2eb6a')+both(at(239,104,oval(0,0,35,20,ink)+dot(-14,-4,7,white),1,38))+path('M278 151Q300 166 322 151')
const astronaut=oval(300,132,130,116,white)+both(box(157,96,43,66,12,red))+box(194,57,212,118,51,navy)+path('M223 111Q223 78 267 78','none',13,white)+glint(353,123,24,yellow)
const moon=path('M351 43C335 164 443 236 529 205C485 312 323 301 279 215Q230 98 351 43Z',yellow)
const space={
  Rocket:frame(night+rocket(80,87,.69,36)+planet(505,504,43,orange)+star(440,64,32),110,110,380),
  Orbit:frame(dot(300,300,233,'#745bd8',7)+at(300,300,oval(0,0,316,97,'none',20,'#ed9f42'),1,-34)+card(129,129,342,navy)+planet(480,95,55,pink)+planet(115,487,48,teal),129,129,342),
  Alien:plaque(alien,'#9ada61',sparkles,both(oval(106,262,30,38,'#9ada61'))),
  Astro:plaque(astronaut,navy,both(star(78,82,37)+glint(130,156,21,blue)),mitts('#c6dcf4')),
  Galaxy:frame(night+planet(116,75,55,purple)+planet(476,75,45,teal)+planet(457,532,50,pink)+star(73,507,39),110,110,380),
  UFO:frame(path('M191 98L24 557H576L409 98Z','#bafbed',0)+oval(300,110,113,95,'#8de5ff')+at(133,26,alien,.56)+oval(300,135,229,47,purple)+many(7,i=>dot(125+i*58,138,13,yellow,4))+card(125,203,350,teal),125,203,350),
  Lunar:frame(box(54,52,492,496,82,'#302556')+card(124,168,352,'#7662d9')+at(234,3,moon,.59,0)+star(548,175,27)+star(117,501,41)+star(56,435,18,white),124,168,352),
  Comet:frame(night+both(at(109,83,path('M0 0L-103 195 45 0Z',orange,5)+path('M5 7L-57 139','none',15,yellow)+star(0,0,50),.8,4))+star(310,520,45),110,110,380),
  Robot:plaque(path('M300 83V27')+dot(300,27,18,red,6)+box(148,106,304,57,13,purple)+box(174,59,252,151,38,'#abccf9')+box(193,77,214,88,29,ink)+both(dot(251,120,21,'#60ffde')+dot(244,114,7,white)),blue,sparkles,both(box(75,295,52,72,14,purple)+path('M78 320H123M78 342H123'))),
  Stars:frame(radial(14,256,i=>star(0,0,37,[yellow,pink,blue][i%3],15))+card(112,112,376,navy),112,112,376)
}

const cherry=(x,y,r)=>at(x,y,path('M0 0Q-20-55 33-83','none',7,'#20834a')+dot(0,0,43,red,6)+dot(-13,-14,10,white),r/43)
const citrus=(x,y,r,c)=>at(x,y,dot(0,0,68,c,6)+dot(0,0,53,'none',5,white)+many(8,i=>at(0,0,path('M0 0V51','none',5,white),1,i*45)),r/68)
const donut=(x,y,r,c)=>at(x,y,dot(0,0,70, '#d99451',6)+dot(0,0,60,c)+many(11,i=>at(0,0,path('M-4-44L6-38','none',6,[yellow,white,blue][i%3]),1,i*33))+dot(0,0,22,white,6),r/70)
const burgerTop=path('M71 156C80-14 520-14 529 156Z','#ffb14d')+many(9,i=>oval(119+45*i,114-Math.sin(i*Math.PI/8)*51,8,4,white,0))+box(67,143,466,37,18,'#4ab976')+path('M86 166H512L457 210 401 174H183L139 210Z',yellow,4)
const food={
  Burger:frame(burgerTop+box(80,481,440,86,41,orange)+box(66,460,468,64,31,'#773a2a')+card(140,190,320,red),140,190,320),
  Coffee:frame(oval(490,278,90,117,'none',32,navy)+box(58,115,432,422,79,'#e79c5f')+oval(274,119,217,33,'#613828')+card(98,156,352,'#fff3d9')+many(3,i=>path('M'+(212+67*i)+' 71q-22-15 0-34','none',10,'#8e9bb9'))+box(38,530,473,31,15,navy),98,156,352),
  Pizza:frame(dot(300,300,280,'#dd8436',7)+dot(300,300,249,yellow,5)+radial(12,224,i=>dot(0,0,34,red,4)+dot(5,-9,9,'#ff8d66')+leaf(39,3,.38,45))+card(133,133,334,red),133,133,334),
  Donuts:frame(card(126,126,348,pink)+donut(79,78,64,pink)+donut(523,517,64,purple)+donut(537,387,43,teal)+glint(488,54,32),126,126,348),
  Citrus:frame(card(122,122,356,yellow)+both(leaf(96,104,.88,-38)+citrus(74,93,51,orange)+citrus(502,520,48,'#9dc53c'))+citrus(287,69,46,yellow),122,122,356),
  Chef:plaque(dot(212,101,74,white,7)+dot(388,101,74,white,7)+dot(300,90,83,white,7)+box(194,94,211,107,3,white,0)+face(300,115,1.3)+both(oval(271,153,34,15,ink,0)),red,both(path('M64 423V148M38 145V193Q64 233 90 193V145','none',12,navy))),
  Cupcake:frame(path('M61 236H539L468 562H132Z',pink)+path('M96 222C-32 182 94 92 190 115Q150 68 273 65Q417 47 405 122Q581 100 508 231Z','#ffdfef')+cherry(292,74,31)+card(132,189,336,purple),132,189,336),
  Sushi:frame(box(61,60,478,480,105,'#184e4a')+box(86,85,428,430,83,white,0)+card(125,124,350,'#ff8365')+both(at(99,95,box(-61,-41,122,91,29,white)+box(-74,-53,148,65,24,'#ff8365')+box(-14,-52,28,97,5,navy),.88,-21))+path('M83 541L550 489M111 570L532 519','none',12,'#bf6d3a'),125,124,350),
  Cookie:frame(dot(300,300,282,'#edb568',7)+radial(21,250,i=>dot(0,0,13+i%4*3,'#653a30',4))+card(127,127,346,'#ffdca3'),127,127,346),
  Berry:frame(leaf(296,147,1.44,-46)+leaf(294,145,1.44,45)+leaf(295,141,1.28,0)+box(50,95,500,468,133,red)+both(many(5,i=>oval(83,196+56*i,6,12,yellow,0)))+card(112,138,376,'#ffe0de'),112,138,376)
}
const balloon=(x,y,r,c,a)=>at(x,y,path('M0 61Q-27 121 0 152T0 257','none',4)+path('M-9 77L0 54 12 77Z',c,5)+oval(0,0,52,64,c,6)+path('M-30-14Q-30-36-9-42','none',9,white),r/52,a)
const candle=x=>box(x,65,23,82,5,purple,4)+path('M'+x+' 57q-6-14 11-44q28 43 0 50Z',yellow,4)
const confetti=radial(25,266,i=>at(0,0,box(-6,-15,12,30,4,[red,purple,teal,yellow][i%4],0),1,i*37))
const cap=path('M108 88L300 18 492 88 300 162Z',navy)+path('M110 88V181','none',9,yellow)+dot(110,179,14,yellow,4)
const party={
  Balloons:frame(both(balloon(104,124,58,pink,-17)+balloon(141,76,49,yellow,16))+card(107,153,386,purple)+both(balloon(66,223,42,blue,7)),107,153,386),
  Birthday:frame(many(5,i=>candle(153+i*68))+box(56,130,488,407,46,pink)+box(48,122,504,72,36,'#ffeddd')+box(25,531,550,32,16,purple)+card(125,177,350,'#ffefce'),125,177,350),
  Wedding:frame(both(dot(252,91,69,'none',17,'#edb744')+leaf(110,491,.94,-48)+blossom(100,521,46,pink))+card(112,146,376,'#c79746')+heart(300,95,41,pink),112,146,376),
  Present:frame(card(92,119,416,teal)+bow(300,75,1.55,pink)+both(star(76,145,44)+gift(83,507,purple,42,-14)),92,119,416),
  Disco:frame(confetti+box(79,85,442,429,46,navy)+card(127,163,346,purple)+dot(300,83,70,'#c4e9ff',6)+oval(300,83,32,70,'none',5,blue)+oval(300,83,70,30,'none',5,blue)+glint(257,44,33,white),127,163,346),
  Love:frame(card(105,105,390,pink)+both(heart(101,114,67,red,-21)+heart(203,54,29,pink)+heart(88,469,42,pink,-30))+heart(310,525,61),105,105,390),
  Fanfare:frame(confetti+card(121,121,358,yellow)+both(star(77,522,61,yellow,-25)+star(65,395,32,pink,12)+star(463,65,53,blue)),121,121,358),
  Grad:frame(cap+card(110,161,380,navy)+both(glint(65,80,27)+glint(124,53,18,red))+box(125,537,350,39,19,'#fff0d7')+bow(296,542,.63),110,161,380),
  Crown:frame(path('M108 152L61 53 192 112 300 29 412 112 539 53 492 152Z',yellow)+dot(300,35,19,red,6)+both(dot(60,53,17,purple,5))+card(110,166,380,'#d9a43d')+both(glint(51,242,32)+glint(55,462,25,pink)),110,166,380)
}
export function illustratedThemes({Puppy,Kitten,Cloud,Speech}) {
  return {Christmas:christmas,Animals:{Puppy,Kitten,...animals},Cars:cars,Sport:sport,
    Nature:{Cloud,...nature},Space:space,Food:food,Party:{Speech,...party}}
}
