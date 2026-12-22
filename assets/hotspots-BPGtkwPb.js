import{n as z,k as S}from"./ui-PS46SSh7.js";import{F as E,b as I,a as A}from"./data-nWO4sWIa.js";const l="#0D0D0D",t={yellow:"#FFD21F",blue:"#1F4BFF",magenta:"#E5197F",cyan:"#22D3EE",orange:"#F26B21",purple:"#4B1E8C",lime:"#B8F23A",white:"#FFFFFF",red:"#E02B2B"},C="Lalezar, 'Kufam Variable', sans-serif",P="'Archivo Black', sans-serif";let D=0;const Z=e=>`${e}${(++D).toString(36)}`,y=e=>Math.round(e*10)/10;function m(e,{x:i=200,y:a,size:r,fill:o,edge:n=l,shadow:s=l,outline:$=null,font:w=C,rotate:d=0,sx:c,sy:h,sw:L}){const f=L??r*.2,g=c??r*.07,p=h??r*.09,M=`x="${i}" y="${a}" font-family="${w}" font-size="${r}" text-anchor="middle" stroke-linejoin="round" stroke-linecap="round"`;return`<g${d?` transform="rotate(${d} ${i} ${a})"`:""}>${$?`<text ${M} fill="${$}" stroke="${$}" stroke-width="${y(f*2.1)}" transform="translate(${y(g)} ${y(p)})">${e}</text><text ${M} fill="${$}" stroke="${$}" stroke-width="${y(f*2.1)}">${e}</text>`:""}<text ${M} fill="${s}" stroke="${s}" stroke-width="${y(f)}" transform="translate(${y(g)} ${y(p)})">${e}</text><text ${M} fill="${n}" stroke="${n}" stroke-width="${y(f)}">${e}</text><text ${M} fill="${o}">${e}</text></g>`}function T(e,i,a,r,{step:o=12,max:n=4.6,opacity:s=1}={}){let $="";for(let w=i-a,d=0;w<=i+a;w+=o,d++)for(let c=e-a+(d%2?o/2:0);c<=e+a;c+=o){const h=Math.hypot(c-e,w-i)/a;h<1&&($+=`<circle cx="${y(c)}" cy="${y(w)}" r="${y(n*(1-h)+.4)}"/>`)}return`<g fill="${r}" opacity="${s}">${$}</g>`}function F(e,i,a,{points:r=5,inner:o=.45,fill:n=t.yellow,stroke:s=l,sw:$=3,rot:w=-90}={}){const d=[];for(let c=0;c<r*2;c++){const h=c%2?a*o:a,L=(w+c*180/r)*Math.PI/180;d.push(`${y(e+h*Math.cos(L))},${y(i+h*Math.sin(L))}`)}return`<polygon points="${d.join(" ")}" fill="${n}"${s?` stroke="${s}" stroke-width="${$}" stroke-linejoin="round"`:""}/>`}const v=(e,i,a,r,o=2.5)=>F(e,i,a,{points:4,inner:.32,fill:r,sw:o,rot:-90}),k=(e,i,a,r,o,n=7)=>`<line x1="${e}" y1="${i}" x2="${a}" y2="${r}" stroke="${o}" stroke-width="${n}" stroke-linecap="round"/>`;function N(e,{dx:i=10,dy:a=12,outline:r=0,color:o=l}={}){return`<filter id="${e}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    ${r?`<feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="grow"/>`:""}
    <feOffset in="${r?"grow":"SourceAlpha"}" dx="${i}" dy="${a}" result="off"/>
    <feFlood flood-color="${o}"/><feComposite in2="off" operator="in" result="shadow"/>
    ${r?`<feFlood flood-color="${o}"/><feComposite in2="grow" operator="in" result="edge"/>`:""}
    <feMerge><feMergeNode in="shadow"/>${r?'<feMergeNode in="edge"/>':""}<feMergeNode in="SourceGraphic"/></feMerge>
  </filter>`}function G(e){const i=parseInt(e.slice(1),16),[a,r,o]=[i>>16&255,i>>8&255,i&255].map(n=>{const s=n/255;return s<=.03928?s/12.92:((s+.055)/1.055)**2.4});return .2126*a+.7152*r+.0722*o}const q={S01(e){return`${T(200,160,150,t.magenta,{step:13,max:4.4,opacity:.9})}
      ${k(44,128,74,112,t.yellow)}${k(326,262,362,256,t.cyan)}${k(52,270,80,274,t.magenta)}
      ${m("امسك",{y:98,size:74,fill:t.white,edge:t.blue,shadow:t.magenta,outline:l})}
      ${m("شروالك",{y:178,size:80,fill:t.yellow,edge:t.magenta,shadow:t.blue,outline:l,rotate:-3})}
      ${m("مزبوووط",{y:262,size:80,fill:t.yellow,edge:t.blue,shadow:t.magenta,outline:l,rotate:-3})}
      <g transform="translate(290 34) rotate(16)"><path d="M-30 14L-34 -16L-14 0L0 -22L14 0L34 -16L30 14Z" fill="${t.yellow}" stroke="${l}" stroke-width="5" stroke-linejoin="round"/><circle cx="-34" cy="-18" r="5" fill="${t.yellow}" stroke="${l}" stroke-width="3"/><circle cx="0" cy="-24" r="5" fill="${t.yellow}" stroke="${l}" stroke-width="3"/><circle cx="34" cy="-18" r="5" fill="${t.yellow}" stroke="${l}" stroke-width="3"/></g>
      ${v(70,168,16,t.cyan)}${v(344,196,12,t.magenta)}${v(330,92,9,t.white)}`},S02(){return`${[[16,150,74,t.cyan],[34,176,82,t.yellow],[10,202,60,t.white],[30,228,76,t.magenta],[326,140,384,t.yellow],[338,168,392,t.cyan],[318,236,376,t.white]].map(([i,a,r,o])=>k(i,a,r,a,o,8)).join("")}
      <g transform="rotate(-5 200 70)"><rect x="104" y="34" width="192" height="64" rx="6" fill="${l}" transform="translate(7 8)"/><rect x="104" y="34" width="192" height="64" rx="6" fill="${t.yellow}" stroke="${l}" stroke-width="6"/>
      <text x="200" y="82" font-family="${C}" font-size="44" text-anchor="middle" fill="${l}">لا تشدّها..</text></g>
      ${m("زوووطها",{y:214,size:112,fill:t.magenta,edge:t.white,shadow:t.blue,outline:l,rotate:-4})}
      <path d="M346 70L322 112L340 112L326 150L364 100L344 100L358 70Z" fill="${t.yellow}" stroke="${l}" stroke-width="5" stroke-linejoin="round"/>
      ${k(120,274,190,270,t.yellow,8)}${k(214,268,262,266,t.cyan,8)}`},S03(){return`${m("على وضع",{y:70,size:58,fill:t.white,edge:t.blue,shadow:l,outline:l})}
      <rect x="62" y="106" width="276" height="112" rx="56" fill="${t.blue}" transform="translate(9 11)"/>
      <rect x="62" y="106" width="276" height="112" rx="56" fill="${t.yellow}" stroke="${l}" stroke-width="8"/>
      <path d="M100 124Q140 116 300 124" stroke="#FFF6C7" stroke-width="7" stroke-linecap="round" fill="none"/>
      <circle cx="120" cy="162" r="40" fill="#E4E4E4" stroke="${l}" stroke-width="7"/>
      <path d="M106 150A19 19 0 1 0 134 150" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round"/><line x1="120" y1="140" x2="120" y2="162" stroke="${l}" stroke-width="6" stroke-linecap="round"/>
      <text x="240" y="190" font-family="${C}" font-size="76" text-anchor="middle" fill="${l}">زوووط</text>
      <circle cx="176" cy="262" r="7" fill="${t.lime}" stroke="${l}" stroke-width="3"/>
      <text x="216" y="274" font-family="${P}" font-size="30" text-anchor="middle" fill="${t.lime}" stroke="${l}" stroke-width="2" paint-order="stroke">ON</text>`},S04(){const r=($,w,d)=>{const c=h=>[200+90*Math.cos(h*Math.PI/180),156+90*Math.sin(h*Math.PI/180)].map(y).join(" ");return`<path d="M${c($)}A90 90 0 0 1 ${c(w)}" stroke="${d}" stroke-width="30" fill="none"/>`},n=y(200+72*Math.cos(-38*Math.PI/180)),s=y(156+72*Math.sin(-38*Math.PI/180));return`${m("المزاج",{y:46,size:44,fill:t.white,edge:t.purple,shadow:l,outline:l})}
      <path d="M110 156A90 90 0 0 1 290 156" stroke="${l}" stroke-width="42" fill="none" stroke-linecap="round"/>
      ${r(180,225,t.blue)}${r(225,270,t.cyan)}${r(270,315,t.yellow)}${r(315,360,t.magenta)}
      <line x1="200" y1="156" x2="${n}" y2="${s}" stroke="${l}" stroke-width="15" stroke-linecap="round"/>
      <line x1="200" y1="156" x2="${n}" y2="${s}" stroke="${t.white}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="200" cy="156" r="14" fill="${t.white}" stroke="${l}" stroke-width="6"/>
      ${m("زوووط",{y:256,size:82,fill:t.yellow,edge:t.orange,shadow:t.magenta,outline:l,rotate:-3})}`},S05(){const e="M298 222A152 104 0 1 0 236 242L312 290Z";return`<path d="${e}" fill="${t.magenta}" transform="translate(10 12)"/>
      <path d="${e}" fill="${t.white}" stroke="${l}" stroke-width="8" stroke-linejoin="round"/>
      ${m("شروالك",{y:134,size:76,fill:t.blue,edge:t.yellow,shadow:l,sw:12,rotate:-3})}
      <text x="200" y="202" font-family="${C}" font-size="52" text-anchor="middle" fill="${l}" transform="rotate(-3 200 202)">يحكي عنك</text>
      ${k(30,40,44,22,t.magenta,7)}${k(18,64,40,56,t.magenta,7)}${k(372,34,360,18,t.magenta,7)}${k(386,58,364,52,t.magenta,7)}`},S06(e){const i=`${e}g`;return`<defs><linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1A8"/><stop offset=".45" stop-color="#E9BE45"/><stop offset=".55" stop-color="#C99623"/><stop offset="1" stop-color="#8B5E14"/></linearGradient></defs>
      <g transform="rotate(-6 200 84)"><rect x="66" y="42" width="268" height="84" rx="8" fill="none" stroke="${t.red}" stroke-width="7"/><rect x="76" y="52" width="248" height="64" rx="4" fill="none" stroke="${t.red}" stroke-width="2.5"/>
      <text x="200" y="102" font-family="${C}" font-size="46" text-anchor="middle" fill="${t.red}">مو أي شروال..</text></g>
      ${m("زوووط",{y:252,size:120,fill:`url(#${i})`,edge:"#3B2508",shadow:l,outline:null,rotate:-4})}
      ${F(64,176,17,{fill:"#E9BE45"})}${F(346,198,14,{fill:t.red})}${F(84,270,9,{fill:t.white,sw:2})}${F(332,150,8,{fill:"#E9BE45",sw:2})}`}};function W(e){const i=q[e];return i?`<g class="print">${i(Z("p"))}</g>`:""}const U={"souq-woven":"kilim","kilim-ref":"lattice","kilim-kahli":"kilim","multi-stripe":"stripes",bezli:"paisley","kilim-black-blue":"kilim","kilim-turquoise":"kilim",tartan:"tartan"};function u(e,i,a,r,o){return`<path d="M${e} ${i-r}L${e+a} ${i}L${e} ${i+r}L${e-a} ${i}Z" fill="${o}"/>`}function K(e,i,a,{scale:r=1}={}){const[o,n,s,$]=a,w=U[i]||"kilim";let d,c,h;if(w==="kilim")d=36,c=46,h=`<rect width="${d}" height="${c}" fill="${$}"/>
      <rect y="0" width="${d}" height="5" fill="${n}"/><rect y="5" width="${d}" height="2" fill="${o}"/>
      <rect y="39" width="${d}" height="2" fill="${o}"/>
      ${u(18,23,11,12,s)}${u(18,23,5.5,6,o)}${u(18,23,2,2.2,$)}
      ${u(0,23,3.2,3.6,o)}${u(36,23,3.2,3.6,o)}
      <rect x="2" y="12" width="3" height="3" fill="${n}"/><rect x="31" y="31" width="3" height="3" fill="${n}"/>`;else if(w==="lattice")d=32,c=32,h=`<rect width="${d}" height="${c}" fill="${o}"/>
      <path d="M0 16L16 0L32 16L16 32Z" fill="none" stroke="${$}" stroke-width="3"/>
      ${u(16,16,8,8,s)}${u(16,16,3,3,n)}
      ${u(0,0,4,4,n)}${u(32,0,4,4,n)}${u(0,32,4,4,n)}${u(32,32,4,4,n)}`;else if(w==="stripes")d=46,c=24,h=`${[[0,7,$],[7,4,n],[11,9,s],[20,3,o],[23,7,$],[30,5,n],[35,4,o],[39,7,s]].map(([f,g,p])=>`<rect x="${f}" width="${g}" height="${c}" fill="${p}"/>`).join("")}
      ${u(26.5,6,2.6,4,o)}${u(15.5,18,2.6,4,o)}${u(42.5,18,2,3.4,n)}`;else if(w==="paisley"){d=44,c=44;const L=(f,g,p,M,O)=>`<path d="M${f} ${g-p*1.7}C${f+p*1.2} ${g-p*.6} ${f+p} ${g+p} ${f} ${g+p}C${f-p} ${g+p} ${f-p} ${g} ${f} ${g-p*1.7}Z" fill="${O}" transform="rotate(${M} ${f} ${g})"/><circle cx="${f}" cy="${g+p*.2}" r="${p*.38}" fill="${o}" transform="rotate(${M} ${f} ${g})"/>`;h=`<rect width="${d}" height="${c}" fill="${o}"/>
      ${L(11,12,5,30,s)}${L(33,34,5,-30,$)}
      <circle cx="33" cy="10" r="2.2" fill="${n}"/><circle cx="11" cy="34" r="2.2" fill="${n}"/><circle cx="22" cy="22" r="1.4" fill="${s}"/>`}else d=48,c=48,h=`<rect width="${d}" height="${c}" fill="${s}"/>
      <rect x="6" width="14" height="${c}" fill="${$}" opacity=".45"/><rect y="6" width="${d}" height="14" fill="${$}" opacity=".45"/>
      <rect x="30" width="6" height="${c}" fill="${n}" opacity=".5"/><rect y="30" width="${d}" height="6" fill="${n}" opacity=".5"/>
      <rect x="12" width="1.6" height="${c}" fill="${o}" opacity=".85"/><rect y="12" width="${d}" height="1.6" fill="${o}" opacity=".85"/>
      <rect x="42" width="1.2" height="${c}" fill="${$}"/><rect y="42" width="${d}" height="1.2" fill="${$}"/>`;return`<pattern id="${e}" patternUnits="userSpaceOnUse" width="${d}" height="${c}" patternTransform="scale(${r})">${h}</pattern>`}function B(e){return(I(E,e)||E[0]).colors}const x={body:"M150 74C118 80 90 90 68 104C46 118 38 142 34 172L20 344L82 350L100 196L100 398C150 406 250 406 300 398L300 196L318 350L380 344L366 172C362 142 354 118 332 104C310 90 282 80 250 74Z",hood:"M146 84C136 52 156 16 200 12C244 16 264 52 254 84C246 110 224 122 200 122C176 122 154 110 146 84Z",hoodShade:"M200 14C244 16 264 52 254 84C246 110 224 122 200 122C210 100 214 60 200 14Z",cuffs:"M21.8 322L84.6 328L82 350L20 344ZM378.2 322L315.4 328L318 350L380 344Z",hem:"M100 372L300 372L300 398C250 406 150 406 100 398Z",seams:"M68 104C80 132 92 164 100 196M332 104C320 132 308 164 300 196M200 16C203 52 203 88 200 120",folds:"M58 200C54 240 50 280 46 318M342 200C346 240 350 280 354 318M140 330C150 352 150 362 146 372M262 336C254 352 254 362 258 372"},R=(e,i,a,r,o)=>{let n="";for(let s=e+o;s<i;s+=o)n+=`M${s} ${a}L${s} ${r}`;return n};function V({color:e="#151515",statement:i="S01",label:a=!0}={}){const r=Z("h"),o=G(e)>.3,n=o?l:"#FFFFFF",s=`stroke="${l}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;return`<g class="hoodie">
    <defs>
      <clipPath id="${r}c"><path d="${x.body}"/></clipPath>
      <pattern id="${r}d" patternUnits="userSpaceOnUse" width="9" height="9"><circle cx="4.5" cy="4.5" r="1.9" fill="${n}" opacity="${o?.22:.09}"/></pattern>
    </defs>
    <path d="${x.body}" fill="${e}" ${s}/>
    <g clip-path="url(#${r}c)"><rect x="268" y="60" width="140" height="360" fill="url(#${r}d)"/><path d="M300 196L318 350L380 344L366 172Z" fill="${l}" opacity="${o?.1:.25}"/></g>
    <path d="${x.body}" fill="none" ${s}/>
    <path d="${x.hem}" fill="${e}" ${s}/><path d="${R(100,300,376,400,9)}" stroke="${l}" stroke-width="1.6" opacity=".35"/>
    <path d="${x.cuffs}" fill="${e}" ${s}/>
    <path d="M30 326L30 346M40 327L39 347M50 328L49 348M60 329L59 349M70 330L70 350M370 326L370 346M360 327L361 347M350 328L351 348M340 329L341 349M330 330L330 350" stroke="${l}" stroke-width="1.6" opacity=".35"/>
    <path d="${x.folds}" fill="none" stroke="${l}" stroke-width="3" stroke-linecap="round" opacity=".45"/>
    <path d="M60 128C50 168 44 228 40 290" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="${o?.45:.16}"/>
    <path d="${x.hood}" fill="${e}" ${s}/>
    <path d="${x.hoodShade}" fill="${l}" opacity="${o?.12:.28}"/>
    <path d="M170 34C160 48 156 64 158 82" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${o?.5:.18}"/>
    <path d="${x.seams}" fill="none" stroke="${l}" stroke-width="3" stroke-linecap="round" opacity=".6"/>
    <path d="${x.hood}" fill="none" ${s}/>
    ${a?`<g style="--zl-fill:${t.yellow};--zl-edge:${t.blue};--zl-shadow:${t.magenta}"><use href="#zooot-logo" x="181" y="128" width="38" height="17.5"/></g>`:""}
    ${i?`<svg x="96" y="146" width="208" height="156" viewBox="0 0 400 300" overflow="visible">${W(i)}</svg>`:""}
  </g>`}const b={legs:"M80 56L320 56C346 120 366 210 364 300C362 380 350 440 330 474L266 474C262 430 246 384 222 352C212 340 188 340 178 352C154 384 138 430 134 474L70 474C50 440 38 380 36 300C34 210 54 120 80 56Z",band:"M76 18L324 18L322 60L78 60Z",cuffs:"M70 470L134 470L131 506L73 506ZM266 470L330 470L327 506L269 506Z",folds:"M200 60L200 336M96 128C84 224 86 330 100 446M304 128C316 224 314 330 300 446M156 392C150 420 146 446 148 468M244 392C250 420 254 446 252 468M82 452C90 444 98 446 102 458M298 452C306 444 314 446 318 458M114 456C120 446 128 448 130 462M270 462C272 448 280 446 286 456",pocket:"M234 214L292 214L291 254C291 266 280 272 263 272C246 272 235 266 235 254Z"};function j({fabric:e="souq-woven",colors:i=null,colorway:a="souq-pop",label:r=!0}={}){const o=Z("s"),n=I(A,a)||A[0],s=i||B(e),$=`stroke="${l}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;return`<g class="sirwal">
    <defs>
      ${K(`${o}f`,e,s)}
      <linearGradient id="${o}g" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".13" stop-color="#000" stop-opacity=".06"/><stop offset=".26" stop-color="#fff" stop-opacity=".08"/>
        <stop offset=".44" stop-color="#000" stop-opacity=".12"/><stop offset=".5" stop-color="#000" stop-opacity=".26"/><stop offset=".56" stop-color="#000" stop-opacity=".12"/>
        <stop offset=".74" stop-color="#fff" stop-opacity=".06"/><stop offset=".87" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".42"/>
      </linearGradient>
      ${N(`${o}o`,{dx:0,dy:0,outline:3.2})}
    </defs>
    <path d="${b.legs}" fill="url(#${o}f)"/>
    <path d="${b.legs}" fill="url(#${o}g)"/>
    <path d="${b.folds}" fill="none" stroke="${l}" stroke-width="3" stroke-linecap="round" opacity=".5"/>
    <path d="${b.pocket}" fill="none" stroke="${l}" stroke-width="3.5" stroke-linejoin="round" opacity=".75"/>
    <path d="M240 222L286 222" stroke="${l}" stroke-width="2" stroke-dasharray="5 4" opacity=".55"/>
    <path d="${b.legs}" fill="none" ${$}/>
    <path d="${b.band}" fill="#151515" ${$}/>
    <path d="${R(76,324,22,58,8)}" stroke="#fff" stroke-width="1.4" opacity=".14"/>
    <path d="${b.cuffs}" fill="#151515" ${$}/>
    <path d="M80 474L80 502M90 474L90 502M100 474L100 502M110 474L110 502M120 474L120 502M280 474L280 502M290 474L290 502M300 474L300 502M310 474L310 502M320 474L320 502" stroke="#fff" stroke-width="1.4" opacity=".14"/>
    <rect x="186" y="22" width="28" height="34" rx="2" fill="${t.yellow}" stroke="${l}" stroke-width="3"/>
    <g style="--zl-fill:${l};--zl-edge:${l};--zl-shadow:${t.magenta}"><use href="#zooot-logo" x="188.5" y="34" width="23" height="10.6"/></g>
    ${r?`<g filter="url(#${o}o)" style="--zl-fill:${n.fill};--zl-edge:${n.edge};--zl-shadow:${n.shadow}"><use href="#zooot-logo" x="74" y="70" width="252" height="116"/></g>`:""}
  </g>`}function H({hoodie:e,statement:i,fabric:a,colors:r,colorway:o}){return`<g transform="translate(30 334) scale(.85)">${j({fabric:a,colors:r,colorway:o})}</g>${V({color:e,statement:i})}`}function tt(e,{label:i=""}={}){return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 0 412 780"${i?` role="img" aria-label="${i}"`:' aria-hidden="true"'}>${H(e)}</svg>`}function Y(e,{label:i=""}={}){return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 512"${i?` role="img" aria-label="${i}"`:' aria-hidden="true"'}>${j(e)}</svg>`}function _(e){return{fabric:e.fabric,colors:B(e.fabric),colorway:e.id}}const Q=[{x:50,y:7.6,side:"l",label:{ar:"لسان «زوووط» المنسوج",en:"Woven «ZOOOT» tongue"}},{x:77,y:7.4,side:"r",label:{ar:"حزام مطاطي + رباط",en:"Elastic waistband + drawstring"}},{x:66,y:25,side:"r",label:{ar:"«زوووط» الكبيرة · أعلى الخلف",en:"The big «ZOOOT» · top of the back"}},{x:66,y:47,side:"r",label:{ar:"جيب خلفي",en:"Back pocket"}},{x:50,y:66,side:"l",label:{ar:"منطقة وسطى نازلة (قصّة تقليدية)",en:"Dropped crotch (traditional cut)"}},{x:20,y:80,side:"l",label:{ar:"ساق واسعة",en:"Wide leg"}},{x:75,y:95.5,side:"r",label:{ar:"كف مطاطي عند الكاحل",en:"Elastic ankle cuff"}}];function et(e,{points:i=Q,colorway:a=A[0],fabric:r=null,colors:o=null}={}){const n={..._(a),...r?{fabric:r,colors:o||B(r)}:{}};e.innerHTML=`
    <figure class="anatomy">
      <div class="anatomy-figure">
        ${Y(n,{label:z(S({ar:"رسم شروال زوووط من الخلف",en:"Drawing of the ZOOOT sirwal, back view"}))})}
        ${i.map((s,$)=>`
          <button type="button" class="hs hs--${s.side}" style="--x:${s.x};--y:${s.y}" aria-describedby="hs-${$}">
            <span class="hs-dot"><b>${$+1}</b></span>
            <span class="hs-line" aria-hidden="true"></span>
            <span class="hs-label" id="hs-${$}" role="tooltip">${z(S(s.label))}</span>
          </button>`).join("")}
      </div>
      <figcaption>
        <ol class="anatomy-list">${i.map(s=>`<li>${z(S(s.label))}</li>`).join("")}</ol>
      </figcaption>
    </figure>`}export{B as f,tt as o,et as r};
