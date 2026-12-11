import"./model-HEHTja6j.js";import{c as W,$ as g,l as Z,S as Y,r as L,g as C,a as x,u as p,t as f,e as i,f as S,s as k,z as G,y as I,U as $,b as K,i as X}from"./main-C2AOMRn_.js";import{L as O,b,F as z,C as w,S as v,p as E,P as _,a as Q}from"./data-DzIjeNT0.js";import{b as V,T as J,a as ee,p as te}from"./productCard-YVTYV0ll.js";import{r as ae}from"./hotspots-BXmjufTg.js";const R={hoodie:"#151515",statement:"S01",fabric:"souq-woven",colorway:"souq-pop"},H=[...new Map(O.map(e=>[e.hoodie,{hex:e.hoodie,look:e}])).values()],se=e=>new URL(`img/preview/fab-${e.img.split("/").pop().replace(".webp","")}.webp`,document.baseURI).href;function ie(e,o=R,{label:a=""}={}){e.classList.add("outfit"),e.setAttribute("role","img"),e.innerHTML=`
    <div class="o-sirwal">
      <div class="o-fabric"></div>
      <div class="o-fold"></div>
      <img class="o-trim" src="img/preview/sirwal-trim.webp" alt="" width="942" height="1600" draggable="false">
      <svg class="o-logo" aria-hidden="true"><use href="#zooot-logo"/></svg>
    </div>
    <div class="o-hoodie">
      <img class="o-shade" src="img/preview/hoodie-shade.webp" alt="" width="938" height="1181" draggable="false">
      <div class="o-tint"></div>
      <svg class="o-mini" aria-hidden="true"><use href="#zooot-logo"/></svg>
      <div class="o-print"><img alt="" draggable="false"></div>
    </div>`;const t=e.querySelector(".o-print img");let n={};const c=(l={})=>{const u={...R,...n,...l},d=b(z,u.fabric)||z[0],A=b(w,u.colorway)||w[0],P=b(v,u.statement);if(e.style.setProperty("--hoodie",u.hoodie),e.style.setProperty("--fab",`url("${se(d)}")`),e.style.setProperty("--fab-size",`${d.size}%`),e.style.setProperty("--zl-fill",A.fill),e.style.setProperty("--zl-edge",A.edge),e.style.setProperty("--zl-shadow",A.shadow),e.classList.toggle("is-light-hoodie",oe(u.hoodie)>.55),u.statement!==n.statement&&(e.classList.toggle("no-print",!P),P)){t.classList.remove("is-in");const M=P.cut,j=new Image;j.onload=()=>{t.src=M,requestAnimationFrame(()=>t.classList.add("is-in"))},j.src=M}return n=u,a&&e.setAttribute("aria-label",typeof a=="function"?a(u):a),u};return c(o),{update:c,get config(){return n}}}function oe(e){const o=parseInt(e.slice(1),16),[a,t,n]=[o>>16&255,o>>8&255,o&255].map(c=>{const l=c/255;return l<=.03928?l/12.92:((l+.055)/1.055)**2.4});return .2126*a+.7152*t+.0722*n}const ne=new URLSearchParams(location.search);let h=E(ne.get("id"))||E("hoodie-01"),r={},q=null,m=0;const re=()=>X()==="en",s=(e,o)=>f({ar:e,en:o});function le(){const e={};if(h.type==="hoodie"){const o=b(v,h.ref);Object.assign(e,{statement:o.id,hoodie:r.hoodie||"#151515",fabric:"souq-woven",colorway:"souq-pop",size:r.size||null})}else if(h.type==="set"){const o=b(O,h.ref);Object.assign(e,{statement:r.statement||"S01",hoodie:o.hoodie,fabric:o.fabric,colorway:o.colorway,sizeH:r.sizeH||null,sizeS:r.sizeS||null})}else{const o=b(w,h.ref);Object.assign(e,{statement:"S01",hoodie:"#151515",fabric:r.fabric||"souq-woven",colorway:o.id,size:r.size||null})}r=e}function de(){const e=h;if(e.type==="hoodie"){const a=b(v,e.ref),t=r.hoodie==="#151515",n=[{kind:"img",src:a.back,alt:s(`ظهر هودي «${a.quote.ar}»`,`Back of the “${a.quote.en}” hoodie`),label:s("الظهر","Back")},{kind:"img",src:a.full,alt:s("الإطلالة كاملة","Full look"),label:s("الإطلالة","Full look")},{kind:"art",src:a.art,alt:s("الطباعة من قريب","Print close-up"),label:s("الطباعة","Print")},{kind:"outfit",label:s("معاينة حيّة","Live preview")}];return t||n.unshift(n.pop()),n}if(e.type==="set"){const a=b(O,e.ref);return[...a.imgs.map((t,n)=>({kind:"img",src:t,alt:s(`إطلالة ${a.ar}`,`${a.en} look`),label:n?s("لقطة ثانية","Alt shot"):s("الإطلالة","The look")})),{kind:"outfit",label:s("معاينة حيّة","Live preview")},{kind:"img",src:"img/details/embroidery-1.webp",alt:s("تطريز «زوووط» من قريب","«ZOOOT» embroidery close-up"),label:s("من قريب","Close-up")}]}const o=b(w,e.ref);return[{kind:"img",src:o.img,alt:s(`ظهر شروال ${o.ar}`,`${o.en} sirwal, back`),label:s("الظهر","Back"),contain:!0},{kind:"outfit",label:s("معاينة حيّة","Live preview"),zoom:"sirwal"},{kind:"img",src:"img/details/embroidery-2.webp",alt:s("التطريز من قريب","Embroidery close-up"),label:s("من قريب","Close-up")},{kind:"img",src:"img/details/fabric-onbody.webp",alt:s("كليم السوق على الجسم","Souq kilim on body"),label:s("القماش","Fabric")}]}function D(){const e=g("[data-gallery]"),o=de();m=Math.min(m,o.length-1),e.innerHTML=`
    <div class="g-stage" data-g-stage>
      ${o.map((t,n)=>`
        <div class="g-slide g-slide--${t.kind}${t.contain?" g-slide--contain":""}${n===m?" is-active":""}" data-g-slide="${n}" ${t.kind!=="outfit"&&G?'data-zoom data-cursor="كبّر" data-cursor-en="ZOOM"':""}>
          ${t.kind==="outfit"?`<div class="g-outfit${t.zoom?` g-outfit--${t.zoom}`:""}" data-g-outfit></div><span class="g-note">${i(s("معاينة رقمية — الألوان تقريبية","Digital preview — colours are approximate"))}</span>`:`<img src="${t.src}" alt="${i(t.alt)}" ${n?'loading="lazy"':'fetchpriority="high"'} decoding="async" draggable="false">`}
        </div>`).join("")}
      <span class="g-code num">${ee(h)}</span>
      <div class="g-arrows">
        <button class="icon-btn" type="button" data-g-prev aria-label="${i(s("السابق","Previous"))}"><svg><use href="#i-arrow"/></svg></button>
        <button class="icon-btn" type="button" data-g-next aria-label="${i(s("التالي","Next"))}"><svg><use href="#i-arrow"/></svg></button>
      </div>
    </div>
    <div class="g-thumbs" role="tablist" aria-label="${i(s("صور القطعة","Product images"))}">
      ${o.map((t,n)=>`<button type="button" class="g-thumb${n===m?" is-active":""}" role="tab" aria-selected="${n===m}" data-g-thumb="${n}" aria-label="${i(t.label)}">
            ${t.kind==="outfit"?`<span class="g-thumb-live"><svg><use href="#zooot-logo"/></svg><small>${i(t.label)}</small></span>`:`<img src="${t.src}" alt="" loading="lazy">`}
          </button>`).join("")}
    </div>`;const a=g("[data-g-outfit]",e);q=a?ie(a,r,{label:s("معاينة القطعة","Piece preview")}):null}function y(e){const o=I("[data-g-slide]");m=(e+o.length)%o.length,o.forEach((a,t)=>a.classList.toggle("is-active",t===m)),I("[data-g-thumb]").forEach((a,t)=>{a.classList.toggle("is-active",t===m),a.setAttribute("aria-selected",String(t===m))})}function ce(){const e=g("[data-gallery]");e.addEventListener("click",a=>{const t=a.target.closest("[data-g-thumb]");t&&y(Number(t.dataset.gThumb)),a.target.closest("[data-g-prev]")&&y(m-1),a.target.closest("[data-g-next]")&&y(m+1)}),e.addEventListener("pointermove",a=>{const t=a.target.closest("[data-zoom]");if(!t)return;const n=t.querySelector("img"),c=t.getBoundingClientRect();n.style.transformOrigin=`${(a.clientX-c.left)/c.width*100}% ${(a.clientY-c.top)/c.height*100}%`,t.classList.add("is-zoom")}),e.addEventListener("pointerout",a=>{const t=a.target.closest("[data-zoom]");t&&!t.contains(a.relatedTarget)&&t.classList.remove("is-zoom")});let o=null;e.addEventListener("pointerdown",a=>{a.pointerType!=="mouse"&&a.target.closest("[data-g-stage]")&&(o=a.clientX)}),e.addEventListener("pointerup",a=>{if(o===null)return;const t=a.clientX-o;if(o=null,Math.abs(t)<40)return;const n=document.documentElement.dir==="rtl"?t>0:t<0;y(m+(n?1:-1))})}const T=(e,o)=>`<div class="opt-group" role="radiogroup" aria-label="${i(p(e==="size"?"size":e==="sizeH"?"hoodieSize":"sirwalSize"))}">${Q.sizes.map(a=>{const t=e==="size"&&k(h,a);return`<button type="button" class="opt opt--size" role="radio" aria-checked="${o===a}" data-set="${e}" data-value="${a}" ${t?`aria-disabled="true" title="${i(p("sizeSoldOut"))}"`:""}>${a}</button>`}).join("")}</div>`,U=(e,o)=>`<div class="opt-group opt-group--statements" role="radiogroup" aria-label="${i(p("statement"))}">${v.map(a=>`<button type="button" class="st-opt" role="radio" aria-checked="${e===a.id}" ${o?`data-nav-product="hoodie-${a.n}"`:`data-set="statement" data-value="${a.id}"`} title="${i(`«${a.quote.ar}»`)}">
        <img src="${a.cut}" alt="" loading="lazy"><span class="num">S${a.n}</span>
      </button>`).join("")}</div>`;function pe(){const e=h,o=[[s("القصّة","Cut"),s("أوفرسايز · كتف ساقط · قبعة مزدوجة","Oversized · dropped shoulder · double-layer hood")],[s("الخامة (مقترح)","Fabric (proposed)"),s("فليس قطني أو مخلوط؛ وزن أخف للمناخ الحار ووزن أثقل للشتاء — يُحدَّد بالعيّنات","Cotton or blended fleece; lighter weight for hot weather, heavier for winter — set with samples")],[s("الطباعة","Print"),s("الظهر: شعار مصغّر (≈ 45%) أسفل الرقبة + العبارة الرئيسية · الصدر: شعار صغير","Back: mini logo (≈ 45%) below the neck + the main statement · Chest: small logo")],[s("الأكمام","Sleeves"),s("اختياري: «ZOOOT» عمودي","Optional: vertical «ZOOOT»")]],a=[[s("القماش","Fabric"),s("قماش شروال قطني أو مخلوط من السوق","Cotton or blended sirwal fabric from the souq")],[s("الحزام","Waist"),s("حزام مطاطي بعرض مريح مع رباط · لسان «زوووط» المنسوج","Comfortable elastic waistband with drawstring · woven «ZOOOT» tongue")],[s("القصّة","Cut"),s("منطقة وسطى نازلة (قصّة تقليدية) · ساق واسعة · كف ريب عند الكاحل · جيوب جانبية عميقة","Dropped crotch (traditional cut) · wide leg · rib ankle cuff · deep side pockets")],[s("التوقيع","Signature"),s("«زوووط» الكبيرة أعلى الخلف — طباعة شاشة قبل القص، أو DTF، أو تطريز للإصدارات الخاصة","The big «ZOOOT» across the top of the back — screen printed before cutting, DTF, or embroidered for special editions")]],t=e.type==="hoodie"?o:e.type==="sirwal"?a:[...o.slice(0,3),...a.slice(0,3)],n=b(v,r.statement);return`
    <details class="acc" open>
      <summary>${i(s("التفاصيل","Details"))}<svg aria-hidden="true"><use href="#i-plus"/></svg></summary>
      <dl class="spec">${t.map(([c,l])=>`<div><dt>${i(c)}</dt><dd>${i(l)}</dd></div>`).join("")}</dl>
    </details>
    ${e.type!=="sirwal"?`<details class="acc">
      <summary>${i(s("طريقة الطباعة","Print method"))}<svg aria-hidden="true"><use href="#i-plus"/></svg></summary>
      <p><span class="tag" style="--tag-bg:${n.methodColor}">${i(n.method)}</span> ${i(f(n.spec))}</p>
    </details>`:""}
    <details class="acc">
      <summary>${i(s("التغليف والمفاجأة","Packaging & the surprise"))}<svg aria-hidden="true"><use href="#i-plus"/></svg></summary>
      <p>${i(s("صندوق أسود بشريط أصفر وختم التوقيع، بطاقة شكر، ستيكر الإصدار الأول — وبطاقة «تدري مين وراء الزوووطة؟» فوق القطعة.","A black box with a yellow band and the signature seal, a thank-you card, the first-drop sticker — and the “Who’s behind the ZOOOTA?” card on top."))}</p>
    </details>
    <p class="pdp-fine">${i(s("الخامات والمقاسات النهائية تُعتمد بعيّنات المورّد.","Final materials and sizing are confirmed with supplier samples."))}</p>`}function B(){const e=h,o=g("[data-info]"),a=f(e.name);document.title=`${a} — ${re()?"ZOOOT":"زوووط"}`,g("[data-crumbs]").innerHTML=`<a href="shop.html">${i(s("المتجر","Shop"))}</a><span aria-hidden="true">/</span><a href="shop.html?type=${e.type}">${i(f(J[e.type]))}</a><span aria-hidden="true">/</span><span aria-current="page">${i(a)}</span>`;let t="",n="",c="";if(e.type==="hoodie"){const l=b(v,e.ref),u=H.find(d=>d.hex===r.hoodie)?.look;t=`STATEMENT S${l.n} · ${l.en.toUpperCase()}`,n=s(`عبارة «${l.quote.ar}» على ظهر هودي أوفرسايز. الظهر هو القطعة — والعبارة تحكي عنك قبل ما تتكلم.`,`“${l.quote.en}” on the back of an oversized hoodie. The back is the piece — the statement speaks before you do.`),c=`
      <div class="opt-block">
        <p class="opt-title"><span>01 · ${i(p("hoodieColor"))}</span><b>${i(u?f({ar:u.ar,en:u.en}):"")}</b></p>
        <div class="opt-group" role="radiogroup" aria-label="${i(p("hoodieColor"))}">${H.map(d=>`<button type="button" class="swatch-btn" role="radio" aria-checked="${d.hex===r.hoodie}" data-set="hoodie" data-value="${d.hex}" aria-label="${i(f({ar:d.look.ar,en:d.look.en}))}" title="${i(f({ar:d.look.ar,en:d.look.en}))}"><i class="sw" style="--c:${d.hex}"></i></button>`).join("")}</div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>02 · ${i(p("statement"))}</span><b lang="ar">«${i(l.quote.ar)}»</b></p>
        ${U(l.id,!0)}
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>03 · ${i(p("size"))}</span><button type="button" class="link-btn" data-size-guide-open>${i(s("دليل المقاسات","Fit guide"))}</button></p>
        ${T("size",r.size)}
      </div>`}else if(e.type==="set"){const l=b(O,e.ref),u=b(v,r.statement);t=`LOOK ${l.n} · ${l.en.toUpperCase()}`,n=s(`إطلالة ${l.ar} كاملة: هودي بلونها، شروال من قماش السوق، و«زوووط» الكبيرة على الظهر. اختر العبارة اللي تبيها على الهودي.`,`The full ${l.en} look: a hoodie in its colour, a souq-fabric sirwal and the big «ZOOOT» across the back. Pick the statement for your hoodie.`),c=`
      <div class="opt-block">
        <p class="opt-title"><span>${i(s("وصفة الألوان","Colour recipe"))}</span></p>
        <div class="recipe">
          <span>${i(s("الهودي","Hoodie"))}</span><span class="sw-strip"><i style="--c:${l.hoodie}"></i></span>
          <span>${i(s("الطباعة","Print"))}</span><span class="sw-strip">${l.print.map(d=>`<i style="--c:${d}"></i>`).join("")}</span>
          <span>${i(s("الشروال","Sirwal"))}</span><span class="sw-strip">${l.sirwal.map(d=>`<i style="--c:${d}"></i>`).join("")}</span>
        </div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>01 · ${i(p("statement"))}</span><b lang="ar">«${i(u.quote.ar)}»</b></p>
        ${U(u.id,!1)}
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>02 · ${i(p("hoodieSize"))}</span><button type="button" class="link-btn" data-size-guide-open>${i(s("دليل المقاسات","Fit guide"))}</button></p>
        ${T("sizeH",r.sizeH)}
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>03 · ${i(p("sirwalSize"))}</span></p>
        ${T("sizeS",r.sizeS)}
      </div>`}else{const l=b(w,e.ref),u=b(z,r.fabric);t=`THE ICONIC BACK · ${l.en.toUpperCase()}`,n=s(`شروال من أقمشة السوق بقصّة تقليدية، و«زوووط» الكبيرة أعلى الخلف بألوان ${l.ar}: ${l.note.ar}.`,`A traditional-cut sirwal in souq fabric, with the big «ZOOOT» across the back in the ${l.en} colourway: ${l.note.en.toLowerCase()}.`),c=`
      <div class="opt-block">
        <p class="opt-title"><span>01 · ${i(p("backLogo"))}</span><b>${i(f({ar:l.ar,en:l.en}))}</b></p>
        <div class="opt-group" role="radiogroup" aria-label="${i(p("backLogo"))}">${w.map(d=>`<button type="button" class="cw-opt" role="radio" aria-checked="${d.id===l.id}" data-nav-product="sirwal-${d.id}" aria-label="${i(f({ar:d.ar,en:d.en}))}" style="--zl-fill:${d.fill};--zl-edge:${d.edge};--zl-shadow:${d.shadow}"><svg aria-hidden="true"><use href="#zooot-logo"/></svg></button>`).join("")}</div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>02 · ${i(p("fabric"))}</span><b>${i(f({ar:u.ar,en:u.en}))}</b></p>
        <div class="opt-group" role="radiogroup" aria-label="${i(p("fabric"))}">${z.map(d=>`<button type="button" class="fab-opt" role="radio" aria-checked="${d.id===r.fabric}" data-set="fabric" data-value="${d.id}" aria-label="${i(f({ar:d.ar,en:d.en}))}" title="${i(f({ar:d.ar,en:d.en}))}" style="background-image:url(${d.img})"></button>`).join("")}</div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>03 · ${i(p("size"))}</span><button type="button" class="link-btn" data-size-guide-open>${i(s("دليل المقاسات","Fit guide"))}</button></p>
        ${T("size",r.size)}
      </div>`}o.innerHTML=`
    <p class="kicker">${i(t)}</p>
    <h1 class="pdp-title">${i(a)}</h1>
    <p class="pdp-price num">${e.compareAt&&e.compareAt>e.price?`<s class="p-was">${S(e.compareAt)}</s> `:""}${S(e.price)}${k(e)?` <span class="tag" style="--tag-bg:var(--magenta);vertical-align:middle">${i(p("soldOut"))}</span>`:""}</p>
    <p class="pdp-blurb">${i(n)}</p>
    <div class="pdp-options">${c}</div>
    <div class="pdp-actions">
      ${k(e)?`<button class="btn btn--block" type="button" disabled aria-disabled="true" style="opacity:.55;cursor:not-allowed"><span>${i(p("soldOutLong"))}</span></button>`:`<button class="btn btn--block" type="button" data-add data-magnetic="0.15"><svg aria-hidden="true"><use href="#i-bag"/></svg><span>${i(p("addToBag"))} — ${S(e.price)}</span></button>`}
    </div>
    <p class="pdp-perk"><svg aria-hidden="true"><use href="#i-crown"/></svg><span>${i(s("تجيك في صندوق التوقيع — مع مفاجأة داخل العلبة.","Ships in the signature box — with a surprise inside."))}</span></p>
    <div class="pdp-acc">${pe()}</div>`,g("[data-buy-name]").textContent=a,g("[data-buy-price]").textContent=S(e.price)}function ue(){const o=h.type==="sirwal"?[[s("شدّ الرباط","Tie the drawstring"),s("الحزام مطاطي — والرباط يضبطه على مزاجك.","The waist is elastic — the drawstring sets it to your mood.")],[s("خلّ الكف عند الكاحل","Cuffs at the ankle"),s("الساق واسعة والكف يجمعها فوق السنيكرز.","Wide legs, gathered by the cuff right above your sneakers.")],[s("فوقه هودي","Hoodie on top"),s("لون الهودي من أفتح لون في النقشة — أو أسود دايم.","Pick the hoodie from the lightest colour in the pattern — or black, always.")]]:[[s("أوفرسايز دايم","Oversized, always"),s("الهودي واسع وكتفه ساقط — خله يرتاح.","Wide body, dropped shoulder — let it hang.")],[s("الحافة فوق الحزام","Hem above the waist"),s("خلّ لسان «زوووط» يبان من تحت الهودي.","Let the «ZOOOT» tongue peek out under the hem.")],[s("الظهر للشارع","The back is for the street"),s("لا تغطي العبارة بشنطة ظهر — الشارع يقرأ الظهر.","Don’t cover the statement with a backpack — the street reads the back.")]];g("[data-wear]").innerHTML=`
    <div class="container wear-grid">
      <div class="wear-head">
        <p class="kicker">HOW TO WEAR IT</p>
        <h2 class="h1">${i(s("كيف تلبسه؟","How to wear it"))}</h2>
      </div>
      <ol class="wear-steps">${o.map(([a,t],n)=>`<li><span class="num">0${n+1}</span><h3 class="h3">${i(a)}</h3><p>${i(t)}</p></li>`).join("")}</ol>
    </div>`}function ge(){const e=g("[data-anatomy]");if(h.type==="hoodie"){e.hidden=!0;return}e.hidden=!1,e.innerHTML=`
    <div class="container anatomy-grid">
      <div class="anatomy-copy">
        <p class="kicker">COLORS &amp; FABRICS · TECH</p>
        <h2 class="h1">${i(s("تشريح الشروال","Sirwal anatomy"))}</h2>
        <p class="lead">${i(s("قصّة تقليدية بروح الشارع: كل تفصيلة لها سبب — من لسان «زوووط» في الحزام إلى الكف عند الكاحل.","A traditional cut with a street soul: every detail has a reason — from the «ZOOOT» tongue on the waist to the cuff at the ankle."))}</p>
      </div>
      <div data-anatomy-figure></div>
    </div>`,ae(g("[data-anatomy-figure]",e),{colorway:b(w,r.colorway)})}function be(){const e=h;let o;e.type==="hoodie"?o=["sirwal-souq-pop","set-01","hoodie-"+String(Number(e.id.slice(-2))%6+1).padStart(2,"0"),"sirwal-late-night"]:e.type==="sirwal"?o=["hoodie-01","hoodie-03","set-01","hoodie-05"]:o=["hoodie-01","hoodie-04","sirwal-"+b(O,e.ref).colorway,"set-"+String(Number(e.id.slice(-2))%8+1).padStart(2,"0")];const a=[...new Set(o)].filter(n=>n!==e.id).map(E).filter(Boolean).slice(0,4),t=g("[data-related]");t.innerHTML=a.map(n=>te(n)).join("")}function F(){le(),D(),B(),ue(),ge(),be()}function he(){g("[data-info]").addEventListener("click",o=>{const a=o.target.closest("[data-nav-product]");if(a){const n=E(a.dataset.navProduct);if(!n||n.id===h.id)return;h=n;const c=new URL(location.href);c.searchParams.set("id",n.id),history.replaceState(null,"",c),m=0,F(),L||C.from(".g-slide.is-active",{opacity:0,scale:1.04,duration:.6,ease:"power2.out"});return}const t=o.target.closest("[data-set]");if(t?.getAttribute("aria-disabled")==="true"){x(p("sizeSoldOut"));return}if(t){const n=t.dataset.set;if(r[n]=t.dataset.value,n==="hoodie")D(),r.hoodie!=="#151515"&&y(0);else if(q&&["statement","fabric"].includes(n)){q.update(r);const l=I("[data-g-slide]").findIndex(u=>u.classList.contains("g-slide--outfit"));l>-1&&y(l)}const c=window.scrollY;B(),window.scrollTo(0,c);return}if(o.target.closest("[data-size-guide-open]")){g("[data-size-guide]").showModal(),Z(!0);return}o.target.closest("[data-add]")&&N()})}function N(){const e=h;if(k(e)||e.type!=="set"&&r.size&&k(e,r.size)){x(k(e)?p("soldOutLong"):p("sizeSoldOut"));return}if(e.type==="set"?!r.sizeH||!r.sizeS:!r.size){x(e.type==="set"?p("pickSizes"):p("pickSize"));const n=g('[data-info] [data-set^="size"]')?.closest(".opt-block");n&&!L&&C.fromTo(n,{x:-10},{x:0,duration:.6,ease:"elastic.out(1, 0.3)"}),n?.scrollIntoView({block:"center",behavior:L?"auto":"smooth"});return}const a=b(v,r.statement),t=[];if(e.type==="hoodie"){const n=H.find(c=>c.hex===r.hoodie)?.look;t.push({label:$.hoodieColor,value:{ar:n.ar,en:n.en},swatch:r.hoodie},{label:$.size,value:r.size})}else if(e.type==="set")t.push({label:$.statement,value:`S${a.n}`},{label:$.hoodieSize,value:r.sizeH},{label:$.sirwalSize,value:r.sizeS});else{const n=b(z,r.fabric);t.push({label:$.fabric,value:{ar:n.ar,en:n.en}},{label:$.size,value:r.size})}K({pid:e.id,name:e.name,img:e.imgs[0],price:e.price,options:t})}function me(){const e=g("[data-buy-bar]"),o=new IntersectionObserver(([t])=>e.hidden=t.isIntersecting||t.boundingClientRect.top>0,{threshold:0}),a=()=>{const t=g("[data-add]");t&&o.observe(t)};return a(),g("[data-buy-scroll]").addEventListener("click",()=>N()),a}W({setup(){F(),ce(),he();const e=me();V(g("[data-related]"),_);const o=g("[data-size-guide]");o.addEventListener("close",()=>Z(!1)),o.addEventListener("click",t=>{(t.target===o||t.target.closest("[data-size-guide-close]"))&&o.close()}),window.addEventListener("langchange",()=>{F(),e(),Y.refresh()}),window.addEventListener("catalog:change",()=>{const t=window.scrollY;B(),window.scrollTo(0,t)}),new MutationObserver(e).observe(g("[data-info]"),{childList:!0})},intro(){L||(C.from(".g-stage",{clipPath:"inset(0 0 100% 0 round 24px)",duration:1.2,ease:"expo.out"}),C.from(".pdp-info > *",{y:30,opacity:0,duration:.9,ease:"power3.out",stagger:.06,delay:.15}))}});
