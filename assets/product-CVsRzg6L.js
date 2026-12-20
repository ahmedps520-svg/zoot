import"./config-Cj7qAl_V.js";import{b as _}from"./main-Bz9s7RAW.js";import{$ as p,l as D,S as G,r as O,v as E,p as K,q as U,n as o,k as v,u,m as V,o as T,s as $,J,x as I,t as N,U as w,h as Q,j as ee}from"./ui-DNEy2cHV.js";import{L,b as g,F as S,C as k,S as y,p as A,P as te,a as Z}from"./data-DzIjeNT0.js";import{bindQuickAdd as ae,TYPE_LABEL as se,productCode as ie,productCard as oe}from"./productCard-DLFagVmP.js";import{r as ne}from"./hotspots-B5q_nEDV.js";import{renderProductReviews as re,ratingLine as le}from"./reviews-CJcPGZ_h.js";import"./photo-DDnNRMZE.js";import"./orders-BVM0JuLJ.js";const R={hoodie:"#151515",statement:"S01",fabric:"souq-woven",colorway:"souq-pop"},H=[...new Map(L.map(e=>[e.hoodie,{hex:e.hoodie,look:e}])).values()],de=e=>new URL(`img/preview/fab-${e.img.split("/").pop().replace(".webp","")}.webp`,document.baseURI).href;function ce(e,n=R,{label:a=""}={}){e.classList.add("outfit"),e.setAttribute("role","img"),e.innerHTML=`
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
    </div>`;const t=e.querySelector(".o-print img");let i={};const c=(h={})=>{const l={...R,...i,...h},m=g(S,l.fabric)||S[0],d=g(k,l.colorway)||k[0],P=g(y,l.statement);if(e.style.setProperty("--hoodie",l.hoodie),e.style.setProperty("--fab",`url("${de(m)}")`),e.style.setProperty("--fab-size",`${m.size}%`),e.style.setProperty("--zl-fill",d.fill),e.style.setProperty("--zl-edge",d.edge),e.style.setProperty("--zl-shadow",d.shadow),e.classList.toggle("is-light-hoodie",pe(l.hoodie)>.55),l.statement!==i.statement&&(e.classList.toggle("no-print",!P),P)){t.classList.remove("is-in");const M=P.cut,B=new Image;B.onload=()=>{t.src=M,requestAnimationFrame(()=>t.classList.add("is-in"))},B.src=M}return i=l,a&&e.setAttribute("aria-label",typeof a=="function"?a(l):a),l};return c(n),{update:c,get config(){return i}}}function pe(e){const n=parseInt(e.slice(1),16),[a,t,i]=[n>>16&255,n>>8&255,n&255].map(c=>{const h=c/255;return h<=.03928?h/12.92:((h+.055)/1.055)**2.4});return .2126*a+.7152*t+.0722*i}const ue=new URLSearchParams(location.search);let b=A(ue.get("id"))||A("hoodie-01"),r={},q=null,f=0;const be=()=>U()==="en",s=(e,n)=>v({ar:e,en:n});function ge(){const e={};if(b.type==="hoodie"){const n=g(y,b.ref);Object.assign(e,{statement:n.id,hoodie:r.hoodie||"#151515",fabric:"souq-woven",colorway:"souq-pop",size:r.size||null})}else if(b.type==="set"){const n=g(L,b.ref);Object.assign(e,{statement:r.statement||"S01",hoodie:n.hoodie,fabric:n.fabric,colorway:n.colorway,sizeH:r.sizeH||null,sizeS:r.sizeS||null})}else{const n=g(k,b.ref);Object.assign(e,{statement:"S01",hoodie:"#151515",fabric:r.fabric||"souq-woven",colorway:n.id,size:r.size||null})}r=e}function he(){const e=b;if(e.type==="hoodie"){const a=g(y,e.ref),t=r.hoodie==="#151515",i=[{kind:"img",src:a.back,alt:s(`ظهر هودي «${a.quote.ar}»`,`Back of the “${a.quote.en}” hoodie`),label:s("الظهر","Back")},{kind:"img",src:a.full,alt:s("الإطلالة كاملة","Full look"),label:s("الإطلالة","Full look")},{kind:"art",src:a.art,alt:s("الطباعة من قريب","Print close-up"),label:s("الطباعة","Print")},{kind:"outfit",label:s("معاينة حيّة","Live preview")}];return t||i.unshift(i.pop()),i}if(e.type==="set"){const a=g(L,e.ref);return[...a.imgs.map((t,i)=>({kind:"img",src:t,alt:s(`إطلالة ${a.ar}`,`${a.en} look`),label:i?s("لقطة ثانية","Alt shot"):s("الإطلالة","The look")})),{kind:"outfit",label:s("معاينة حيّة","Live preview")},{kind:"img",src:"img/details/embroidery-1.webp",alt:s("تطريز «زوووط» من قريب","«ZOOOT» embroidery close-up"),label:s("من قريب","Close-up")}]}const n=g(k,e.ref);return[{kind:"img",src:n.img,alt:s(`ظهر شروال ${n.ar}`,`${n.en} sirwal, back`),label:s("الظهر","Back"),contain:!0},{kind:"outfit",label:s("معاينة حيّة","Live preview"),zoom:"sirwal"},{kind:"img",src:"img/details/embroidery-2.webp",alt:s("التطريز من قريب","Embroidery close-up"),label:s("من قريب","Close-up")},{kind:"img",src:"img/details/fabric-onbody.webp",alt:s("كليم السوق على الجسم","Souq kilim on body"),label:s("القماش","Fabric")}]}function X(){const e=p("[data-gallery]"),n=he();f=Math.min(f,n.length-1),e.innerHTML=`
    <div class="g-stage" data-g-stage>
      ${n.map((t,i)=>`
        <div class="g-slide g-slide--${t.kind}${t.contain?" g-slide--contain":""}${i===f?" is-active":""}" data-g-slide="${i}" ${t.kind!=="outfit"&&J?'data-zoom data-cursor="كبّر" data-cursor-en="ZOOM"':""}>
          ${t.kind==="outfit"?`<div class="g-outfit${t.zoom?` g-outfit--${t.zoom}`:""}" data-g-outfit></div><span class="g-note">${o(s("معاينة رقمية — الألوان تقريبية","Digital preview — colours are approximate"))}</span>`:`<img src="${t.src}" alt="${o(t.alt)}" ${i?'loading="lazy"':'fetchpriority="high"'} decoding="async" draggable="false">`}
        </div>`).join("")}
      <span class="g-code num">${ie(b)}</span>
      <div class="g-arrows">
        <button class="icon-btn" type="button" data-g-prev aria-label="${o(s("السابق","Previous"))}"><svg><use href="#i-arrow"/></svg></button>
        <button class="icon-btn" type="button" data-g-next aria-label="${o(s("التالي","Next"))}"><svg><use href="#i-arrow"/></svg></button>
      </div>
    </div>
    <div class="g-thumbs" role="tablist" aria-label="${o(s("صور القطعة","Product images"))}">
      ${n.map((t,i)=>`<button type="button" class="g-thumb${i===f?" is-active":""}" role="tab" aria-selected="${i===f}" data-g-thumb="${i}" aria-label="${o(t.label)}">
            ${t.kind==="outfit"?`<span class="g-thumb-live"><svg><use href="#zooot-logo"/></svg><small>${o(t.label)}</small></span>`:`<img src="${t.src}" alt="" loading="lazy">`}
          </button>`).join("")}
    </div>`;const a=p("[data-g-outfit]",e);q=a?ce(a,r,{label:s("معاينة القطعة","Piece preview")}):null}function z(e){const n=I("[data-g-slide]");f=(e+n.length)%n.length,n.forEach((a,t)=>a.classList.toggle("is-active",t===f)),I("[data-g-thumb]").forEach((a,t)=>{a.classList.toggle("is-active",t===f),a.setAttribute("aria-selected",String(t===f))})}function fe(){const e=p("[data-gallery]");e.addEventListener("click",a=>{const t=a.target.closest("[data-g-thumb]");t&&z(Number(t.dataset.gThumb)),a.target.closest("[data-g-prev]")&&z(f-1),a.target.closest("[data-g-next]")&&z(f+1)}),e.addEventListener("pointermove",a=>{const t=a.target.closest("[data-zoom]");if(!t)return;const i=t.querySelector("img"),c=t.getBoundingClientRect();i.style.transformOrigin=`${(a.clientX-c.left)/c.width*100}% ${(a.clientY-c.top)/c.height*100}%`,t.classList.add("is-zoom")}),e.addEventListener("pointerout",a=>{const t=a.target.closest("[data-zoom]");t&&!t.contains(a.relatedTarget)&&t.classList.remove("is-zoom")});let n=null;e.addEventListener("pointerdown",a=>{a.pointerType!=="mouse"&&a.target.closest("[data-g-stage]")&&(n=a.clientX)}),e.addEventListener("pointerup",a=>{if(n===null)return;const t=a.clientX-n;if(n=null,Math.abs(t)<40)return;const i=document.documentElement.dir==="rtl"?t>0:t<0;z(f+(i?1:-1))})}const C=(e,n)=>`<div class="opt-group" role="radiogroup" aria-label="${o(u(e==="size"?"size":e==="sizeH"?"hoodieSize":"sirwalSize"))}">${Z.sizes.map(a=>{const t=e==="size"&&$(b,a);return`<button type="button" class="opt opt--size" role="radio" aria-checked="${n===a}" data-set="${e}" data-value="${a}" ${t?`aria-disabled="true" title="${o(u("sizeSoldOut"))}"`:""}>${a}</button>`}).join("")}</div>`,W=(e,n)=>`<div class="opt-group opt-group--statements" role="radiogroup" aria-label="${o(u("statement"))}">${y.map(a=>`<button type="button" class="st-opt" role="radio" aria-checked="${e===a.id}" ${n?`data-nav-product="hoodie-${a.n}"`:`data-set="statement" data-value="${a.id}"`} title="${o(`«${a.quote.ar}»`)}">
        <img src="${a.cut}" alt="" loading="lazy"><span class="num">S${a.n}</span>
      </button>`).join("")}</div>`;function me(){const e=b;if(!e.stock||$(e))return"";const n=Number(ee.low_stock_at)||3,a=i=>i>0&&i<=n;let t="";if(e.type==="set"){const i=Number(e.stock.ONE);a(i)&&(t=s(`باقي ${i} بس من هذا الطقم`,`Only ${i} left of this set`))}else if(r.size&&r.size in e.stock){const i=Number(e.stock[r.size]);a(i)&&(t=s(`باقي ${i} بس من مقاس ${r.size} — لا تفوّتها`,`Only ${i} left in ${r.size} — don’t miss it`))}else if(!r.size){const i=Z.sizes.filter(c=>c in e.stock&&a(Number(e.stock[c])));i.length&&(t=s(`كمية قليلة باقية من مقاس ${i.join(" و ")}`,`Low stock in ${i.join(", ")}`))}return t?`<p class="pdp-low"><i aria-hidden="true"></i>${o(t)}</p>`:""}let F="";try{F=localStorage.getItem("zooot-notify-phone")||""}catch{}function ve(){const e=b,n=$(e)?null:e.type!=="set"&&r.notifySize&&$(e,r.notifySize)?r.notifySize:void 0;return n===void 0?"":`<form class="notify" data-notify data-size="${o(n||"")}" novalidate>
    <p class="notify-h"><svg aria-hidden="true"><use href="#i-bell"/></svg><span>${o(n?s(`مقاس ${n} خلص — نبّهني لما يرجع`,`${n} is sold out — tell me when it’s back`):s("نبّهني لما ترجع","Tell me when it’s back"))}</span></p>
    <p class="notify-sub">${o(s("نرسل لك رسالة واتساب أول ما يتوفر — بدون أي رسائل ثانية.","We’ll WhatsApp you the moment it’s back — nothing else."))}</p>
    <div class="notify-row">
      <label class="sr-only" for="notify-phone">${o(s("رقم الجوال","Mobile"))}</label>
      <input id="notify-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required placeholder="05X XXX XXXX" value="${o(F)}">
      <button class="btn btn--sm" type="submit"><span>${o(s("نبّهني","Notify me"))}</span></button>
    </div>
    <p class="form-msg" data-notify-msg role="status" aria-live="polite"></p>
  </form>`}function $e(){const e=b,n=[[s("القصّة","Cut"),s("أوفرسايز · كتف ساقط · قبعة مزدوجة","Oversized · dropped shoulder · double-layer hood")],[s("الخامة (مقترح)","Fabric (proposed)"),s("فليس قطني أو مخلوط؛ وزن أخف للمناخ الحار ووزن أثقل للشتاء — يُحدَّد بالعيّنات","Cotton or blended fleece; lighter weight for hot weather, heavier for winter — set with samples")],[s("الطباعة","Print"),s("الظهر: شعار مصغّر (≈ 45%) أسفل الرقبة + العبارة الرئيسية · الصدر: شعار صغير","Back: mini logo (≈ 45%) below the neck + the main statement · Chest: small logo")],[s("الأكمام","Sleeves"),s("اختياري: «ZOOOT» عمودي","Optional: vertical «ZOOOT»")]],a=[[s("القماش","Fabric"),s("قماش شروال قطني أو مخلوط من السوق","Cotton or blended sirwal fabric from the souq")],[s("الحزام","Waist"),s("حزام مطاطي بعرض مريح مع رباط · لسان «زوووط» المنسوج","Comfortable elastic waistband with drawstring · woven «ZOOOT» tongue")],[s("القصّة","Cut"),s("منطقة وسطى نازلة (قصّة تقليدية) · ساق واسعة · كف ريب عند الكاحل · جيوب جانبية عميقة","Dropped crotch (traditional cut) · wide leg · rib ankle cuff · deep side pockets")],[s("التوقيع","Signature"),s("«زوووط» الكبيرة أعلى الخلف — طباعة شاشة قبل القص، أو DTF، أو تطريز للإصدارات الخاصة","The big «ZOOOT» across the top of the back — screen printed before cutting, DTF, or embroidered for special editions")]],t=e.type==="hoodie"?n:e.type==="sirwal"?a:[...n.slice(0,3),...a.slice(0,3)],i=g(y,r.statement);return`
    <details class="acc" open>
      <summary>${o(s("التفاصيل","Details"))}<svg aria-hidden="true"><use href="#i-plus"/></svg></summary>
      <dl class="spec">${t.map(([c,h])=>`<div><dt>${o(c)}</dt><dd>${o(h)}</dd></div>`).join("")}</dl>
    </details>
    ${e.type!=="sirwal"?`<details class="acc">
      <summary>${o(s("طريقة الطباعة","Print method"))}<svg aria-hidden="true"><use href="#i-plus"/></svg></summary>
      <p><span class="tag" style="--tag-bg:${i.methodColor}">${o(i.method)}</span> ${o(v(i.spec))}</p>
    </details>`:""}
    <details class="acc">
      <summary>${o(s("التغليف والمفاجأة","Packaging & the surprise"))}<svg aria-hidden="true"><use href="#i-plus"/></svg></summary>
      <p>${o(s("صندوق أسود بشريط أصفر وختم التوقيع، بطاقة شكر، ستيكر الإصدار الأول — وبطاقة «تدري مين وراء الزوووطة؟» فوق القطعة.","A black box with a yellow band and the signature seal, a thank-you card, the first-drop sticker — and the “Who’s behind the ZOOOTA?” card on top."))}</p>
    </details>
    <p class="pdp-fine">${o(s("الخامات والمقاسات النهائية تُعتمد بعيّنات المورّد.","Final materials and sizing are confirmed with supplier samples."))}</p>`}function x(){const e=b,n=p("[data-info]"),a=v(e.name);document.title=`${a} — ${be()?"ZOOOT":"زوووط"}`,p("[data-crumbs]").innerHTML=`<a href="shop.html">${o(s("المتجر","Shop"))}</a><span aria-hidden="true">/</span><a href="shop.html?type=${e.type}">${o(v(se[e.type]))}</a><span aria-hidden="true">/</span><span aria-current="page">${o(a)}</span>`;let t="",i="",c="";if(e.type==="hoodie"){const l=g(y,e.ref),m=H.find(d=>d.hex===r.hoodie)?.look;t=`STATEMENT S${l.n} · ${l.en.toUpperCase()}`,i=s(`عبارة «${l.quote.ar}» على ظهر هودي أوفرسايز. الظهر هو القطعة — والعبارة تحكي عنك قبل ما تتكلم.`,`“${l.quote.en}” on the back of an oversized hoodie. The back is the piece — the statement speaks before you do.`),c=`
      <div class="opt-block">
        <p class="opt-title"><span>01 · ${o(u("hoodieColor"))}</span><b>${o(m?v({ar:m.ar,en:m.en}):"")}</b></p>
        <div class="opt-group" role="radiogroup" aria-label="${o(u("hoodieColor"))}">${H.map(d=>`<button type="button" class="swatch-btn" role="radio" aria-checked="${d.hex===r.hoodie}" data-set="hoodie" data-value="${d.hex}" aria-label="${o(v({ar:d.look.ar,en:d.look.en}))}" title="${o(v({ar:d.look.ar,en:d.look.en}))}"><i class="sw" style="--c:${d.hex}"></i></button>`).join("")}</div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>02 · ${o(u("statement"))}</span><b lang="ar">«${o(l.quote.ar)}»</b></p>
        ${W(l.id,!0)}
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>03 · ${o(u("size"))}</span><button type="button" class="link-btn" data-size-guide-open>${o(s("دليل المقاسات","Fit guide"))}</button></p>
        ${C("size",r.size)}
      </div>`}else if(e.type==="set"){const l=g(L,e.ref),m=g(y,r.statement);t=`LOOK ${l.n} · ${l.en.toUpperCase()}`,i=s(`إطلالة ${l.ar} كاملة: هودي بلونها، شروال من قماش السوق، و«زوووط» الكبيرة على الظهر. اختر العبارة اللي تبيها على الهودي.`,`The full ${l.en} look: a hoodie in its colour, a souq-fabric sirwal and the big «ZOOOT» across the back. Pick the statement for your hoodie.`),c=`
      <div class="opt-block">
        <p class="opt-title"><span>${o(s("وصفة الألوان","Colour recipe"))}</span></p>
        <div class="recipe">
          <span>${o(s("الهودي","Hoodie"))}</span><span class="sw-strip"><i style="--c:${l.hoodie}"></i></span>
          <span>${o(s("الطباعة","Print"))}</span><span class="sw-strip">${l.print.map(d=>`<i style="--c:${d}"></i>`).join("")}</span>
          <span>${o(s("الشروال","Sirwal"))}</span><span class="sw-strip">${l.sirwal.map(d=>`<i style="--c:${d}"></i>`).join("")}</span>
        </div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>01 · ${o(u("statement"))}</span><b lang="ar">«${o(m.quote.ar)}»</b></p>
        ${W(m.id,!1)}
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>02 · ${o(u("hoodieSize"))}</span><button type="button" class="link-btn" data-size-guide-open>${o(s("دليل المقاسات","Fit guide"))}</button></p>
        ${C("sizeH",r.sizeH)}
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>03 · ${o(u("sirwalSize"))}</span></p>
        ${C("sizeS",r.sizeS)}
      </div>`}else{const l=g(k,e.ref),m=g(S,r.fabric);t=`THE ICONIC BACK · ${l.en.toUpperCase()}`,i=s(`شروال من أقمشة السوق بقصّة تقليدية، و«زوووط» الكبيرة أعلى الخلف بألوان ${l.ar}: ${l.note.ar}.`,`A traditional-cut sirwal in souq fabric, with the big «ZOOOT» across the back in the ${l.en} colourway: ${l.note.en.toLowerCase()}.`),c=`
      <div class="opt-block">
        <p class="opt-title"><span>01 · ${o(u("backLogo"))}</span><b>${o(v({ar:l.ar,en:l.en}))}</b></p>
        <div class="opt-group" role="radiogroup" aria-label="${o(u("backLogo"))}">${k.map(d=>`<button type="button" class="cw-opt" role="radio" aria-checked="${d.id===l.id}" data-nav-product="sirwal-${d.id}" aria-label="${o(v({ar:d.ar,en:d.en}))}" style="--zl-fill:${d.fill};--zl-edge:${d.edge};--zl-shadow:${d.shadow}"><svg aria-hidden="true"><use href="#zooot-logo"/></svg></button>`).join("")}</div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>02 · ${o(u("fabric"))}</span><b>${o(v({ar:m.ar,en:m.en}))}</b></p>
        <div class="opt-group" role="radiogroup" aria-label="${o(u("fabric"))}">${S.map(d=>`<button type="button" class="fab-opt" role="radio" aria-checked="${d.id===r.fabric}" data-set="fabric" data-value="${d.id}" aria-label="${o(v({ar:d.ar,en:d.en}))}" title="${o(v({ar:d.ar,en:d.en}))}" style="background-image:url(${d.img})"></button>`).join("")}</div>
      </div>
      <div class="opt-block">
        <p class="opt-title"><span>03 · ${o(u("size"))}</span><button type="button" class="link-btn" data-size-guide-open>${o(s("دليل المقاسات","Fit guide"))}</button></p>
        ${C("size",r.size)}
      </div>`}const h=V.has(e.id);n.innerHTML=`
    <p class="kicker">${o(t)}</p>
    <div class="pdp-title-row">
      <h1 class="pdp-title">${o(a)}</h1>
      <button class="fav-btn fav-btn--lg" type="button" data-fav="${e.id}" aria-pressed="${h}" aria-label="${o(s("أضف للمفضلة","Save to favourites"))}"><svg aria-hidden="true"><use href="#i-heart${h?"-fill":""}"/></svg></button>
    </div>
    <p class="pdp-price num">${e.compareAt&&e.compareAt>e.price?`<s class="p-was">${T(e.compareAt)}</s> `:""}${T(e.price)}${$(e)?` <span class="tag" style="--tag-bg:var(--magenta);vertical-align:middle">${o(u("soldOut"))}</span>`:""}</p>
    ${e.rating?.count?`<a class="pdp-rating" href="#reviews">${le(e.rating)}</a>`:""}
    <p class="pdp-blurb">${o(i)}</p>
    <div class="pdp-options">${c}</div>
    ${me()}
    <div class="pdp-actions">
      ${$(e)?`<button class="btn btn--block" type="button" disabled aria-disabled="true" style="opacity:.55;cursor:not-allowed"><span>${o(u("soldOutLong"))}</span></button>`:`<button class="btn btn--block" type="button" data-add data-magnetic="0.15"><svg aria-hidden="true"><use href="#i-bag"/></svg><span>${o(u("addToBag"))} — ${T(e.price)}</span></button>`}
    </div>
    ${ve()}
    <p class="pdp-perk"><svg aria-hidden="true"><use href="#i-crown"/></svg><span>${o(s("تجيك في صندوق التوقيع — مع مفاجأة داخل العلبة.","Ships in the signature box — with a surprise inside."))}</span></p>
    <div class="pdp-acc">${$e()}</div>`,p("[data-buy-name]").textContent=a,p("[data-buy-price]").textContent=T(e.price)}function ye(){const n=b.type==="sirwal"?[[s("شدّ الرباط","Tie the drawstring"),s("الحزام مطاطي — والرباط يضبطه على مزاجك.","The waist is elastic — the drawstring sets it to your mood.")],[s("خلّ الكف عند الكاحل","Cuffs at the ankle"),s("الساق واسعة والكف يجمعها فوق السنيكرز.","Wide legs, gathered by the cuff right above your sneakers.")],[s("فوقه هودي","Hoodie on top"),s("لون الهودي من أفتح لون في النقشة — أو أسود دايم.","Pick the hoodie from the lightest colour in the pattern — or black, always.")]]:[[s("أوفرسايز دايم","Oversized, always"),s("الهودي واسع وكتفه ساقط — خله يرتاح.","Wide body, dropped shoulder — let it hang.")],[s("الحافة فوق الحزام","Hem above the waist"),s("خلّ لسان «زوووط» يبان من تحت الهودي.","Let the «ZOOOT» tongue peek out under the hem.")],[s("الظهر للشارع","The back is for the street"),s("لا تغطي العبارة بشنطة ظهر — الشارع يقرأ الظهر.","Don’t cover the statement with a backpack — the street reads the back.")]];p("[data-wear]").innerHTML=`
    <div class="container wear-grid">
      <div class="wear-head">
        <p class="kicker">HOW TO WEAR IT</p>
        <h2 class="h1">${o(s("كيف تلبسه؟","How to wear it"))}</h2>
      </div>
      <ol class="wear-steps">${n.map(([a,t],i)=>`<li><span class="num">0${i+1}</span><h3 class="h3">${o(a)}</h3><p>${o(t)}</p></li>`).join("")}</ol>
    </div>`}function we(){const e=p("[data-anatomy]");if(b.type==="hoodie"){e.hidden=!0;return}e.hidden=!1,e.innerHTML=`
    <div class="container anatomy-grid">
      <div class="anatomy-copy">
        <p class="kicker">COLORS &amp; FABRICS · TECH</p>
        <h2 class="h1">${o(s("تشريح الشروال","Sirwal anatomy"))}</h2>
        <p class="lead">${o(s("قصّة تقليدية بروح الشارع: كل تفصيلة لها سبب — من لسان «زوووط» في الحزام إلى الكف عند الكاحل.","A traditional cut with a street soul: every detail has a reason — from the «ZOOOT» tongue on the waist to the cuff at the ankle."))}</p>
      </div>
      <div data-anatomy-figure></div>
    </div>`,ne(p("[data-anatomy-figure]",e),{colorway:g(k,r.colorway)})}function ke(){const e=b;let n;e.type==="hoodie"?n=["sirwal-souq-pop","set-01","hoodie-"+String(Number(e.id.slice(-2))%6+1).padStart(2,"0"),"sirwal-late-night"]:e.type==="sirwal"?n=["hoodie-01","hoodie-03","set-01","hoodie-05"]:n=["hoodie-01","hoodie-04","sirwal-"+g(L,e.ref).colorway,"set-"+String(Number(e.id.slice(-2))%8+1).padStart(2,"0")];const a=[...new Set(n)].filter(i=>i!==e.id).map(A).filter(Boolean).slice(0,4),t=p("[data-related]");t.innerHTML=a.map(i=>oe(i)).join("")}function j(){ge(),X(),x(),ye(),we(),ke(),re(p("[data-reviews]"),b.id)}function ze(){const e=p("[data-info]");e.addEventListener("click",n=>{const a=n.target.closest("[data-nav-product]");if(a){const i=A(a.dataset.navProduct);if(!i||i.id===b.id)return;b=i;const c=new URL(location.href);c.searchParams.set("id",i.id),history.replaceState(null,"",c),f=0,j(),O||E.from(".g-slide.is-active",{opacity:0,scale:1.04,duration:.6,ease:"power2.out"});return}const t=n.target.closest("[data-set]");if(t?.getAttribute("aria-disabled")==="true"){r.notifySize=t.dataset.value;const i=window.scrollY;x(),window.scrollTo(0,i),p("[data-notify] input")?.focus({preventScroll:!0}),p("[data-notify]")?.scrollIntoView({block:"nearest",behavior:O?"auto":"smooth"});return}if(t){const i=t.dataset.set;if(r[i]=t.dataset.value,i==="size"&&(r.notifySize=null),i==="hoodie")X(),r.hoodie!=="#151515"&&z(0);else if(q&&["statement","fabric"].includes(i)){q.update(r);const h=I("[data-g-slide]").findIndex(l=>l.classList.contains("g-slide--outfit"));h>-1&&z(h)}const c=window.scrollY;x(),window.scrollTo(0,c);return}if(n.target.closest("[data-size-guide-open]")){p("[data-size-guide]").showModal(),D(!0);return}n.target.closest("[data-add]")&&Y()}),e.addEventListener("submit",async n=>{const a=n.target.closest("[data-notify]");if(!a)return;n.preventDefault();const t=p("[data-notify-msg]",a),i=a.phone.value.trim();if(t.classList.remove("is-error"),i.replace(/\D/g,"").length<9){t.textContent=s("اكتب رقم جوال صحيح، مثل 0551234567","Enter a valid mobile, e.g. 0551234567"),t.classList.add("is-error"),a.phone.focus();return}const c=p("[type=submit]",a);c.classList.add("is-busy");try{await(await K()).stockAlert({pid:b.id,size:a.dataset.size||null,phone:i,lang:U()}),F=i;try{localStorage.setItem("zooot-notify-phone",i)}catch{}a.innerHTML=`<p class="notify-h notify-done"><svg aria-hidden="true"><use href="#i-check"/></svg><span>${o(s("تم! بنرسل لك واتساب أول ما يرجع ✦","Done! We’ll WhatsApp you as soon as it’s back ✦"))}</span></p>`}catch(h){c.classList.remove("is-busy"),t.textContent=String(h?.message).includes("invalid_phone")?s("اكتب رقم جوال صحيح، مثل 0551234567","Enter a valid mobile, e.g. 0551234567"):s("ما قدرنا نسجّل طلبك — جرّب مرة ثانية.","We couldn’t save that — try again."),t.classList.add("is-error")}})}function Y(){const e=b;if($(e)||e.type!=="set"&&r.size&&$(e,r.size)){N($(e)?u("soldOutLong"):u("sizeSoldOut"));return}if(e.type==="set"?!r.sizeH||!r.sizeS:!r.size){N(e.type==="set"?u("pickSizes"):u("pickSize"));const i=p('[data-info] [data-set^="size"]')?.closest(".opt-block");i&&!O&&E.fromTo(i,{x:-10},{x:0,duration:.6,ease:"elastic.out(1, 0.3)"}),i?.scrollIntoView({block:"center",behavior:O?"auto":"smooth"});return}const a=g(y,r.statement),t=[];if(e.type==="hoodie"){const i=H.find(c=>c.hex===r.hoodie)?.look;t.push({label:w.hoodieColor,value:{ar:i.ar,en:i.en},swatch:r.hoodie},{label:w.size,value:r.size})}else if(e.type==="set")t.push({label:w.statement,value:`S${a.n}`},{label:w.hoodieSize,value:r.sizeH},{label:w.sirwalSize,value:r.sizeS});else{const i=g(S,r.fabric);t.push({label:w.fabric,value:{ar:i.ar,en:i.en}},{label:w.size,value:r.size})}Q({pid:e.id,name:e.name,img:e.imgs[0],price:e.price,options:t})}function Oe(){const e=p("[data-buy-bar]"),n=new IntersectionObserver(([t])=>e.hidden=t.isIntersecting||t.boundingClientRect.top>0,{threshold:0}),a=()=>{const t=p("[data-add]");t&&n.observe(t)};return a(),p("[data-buy-scroll]").addEventListener("click",()=>Y()),a}_({setup(){j(),fe(),ze();const e=Oe();ae(p("[data-related]"),te);const n=p("[data-size-guide]");n.addEventListener("close",()=>D(!1)),n.addEventListener("click",t=>{(t.target===n||t.target.closest("[data-size-guide-close]"))&&n.close()}),window.addEventListener("langchange",()=>{j(),e(),G.refresh()}),window.addEventListener("catalog:change",()=>{const t=window.scrollY;x(),window.scrollTo(0,t)}),new MutationObserver(e).observe(p("[data-info]"),{childList:!0})},intro(){O||(E.from(".g-stage",{clipPath:"inset(0 0 100% 0 round 24px)",duration:1.2,ease:"expo.out"}),E.from(".pdp-info > *",{y:30,opacity:0,duration:.9,ease:"power3.out",stagger:.06,delay:.15}))}});
