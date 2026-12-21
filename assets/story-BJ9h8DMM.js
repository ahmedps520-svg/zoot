import"./config-Cj7qAl_V.js";import{b as c}from"./main-BLeM2inq.js";import{t as p,u as d,r as i,v as o,$ as n,n as s,k as r}from"./ui-M4PrR1-S.js";import{C as m,c as $,L as g,F as h,S as u}from"./data-B28oMJKX.js";import{r as w}from"./hotspots-D608mGxW.js";const e=(a,t)=>r({ar:a,en:t});function l(){n("[data-cw-grid]").innerHTML=m.map(a=>`
    <a class="cw-card" href="product.html?id=sirwal-${a.id}" data-cursor="شوفه" data-cursor-en="VIEW">
      <span class="cw-media"><img src="${a.detail}" alt="${s(e(`رسم شروال ${a.ar} من الخلف`,`Drawing of the ${a.en} sirwal from behind`))}" loading="lazy"></span>
      <span class="cw-info"><strong>${s(e(a.ar,a.en))}</strong><small>${s(r(a.note))}</small></span>
      <span class="sw-row" aria-hidden="true"><i class="sw" style="--c:${a.fill}"></i><i class="sw" style="--c:${a.edge}"></i><i class="sw" style="--c:${a.shadow}"></i></span>
    </a>`).join(""),n("[data-palette]").innerHTML=$.map(a=>`
    <button type="button" class="pal" style="--c:${a.hex}" data-hex="${a.hex}" aria-label="${s(`${e(a.ar,a.en)} ${a.hex}`)}">
      <span class="pal-chip"></span>
      <strong>${s(e(a.ar,a.en))}</strong>
      <span class="num">${a.hex}</span>
      <small>${s(r(a.use))}</small>
    </button>`).join(""),n("[data-look-palettes]").innerHTML=g.map(a=>`
    <div class="lp-row">
      <span class="lp-name"><b class="num">${a.n}</b> ${s(e(a.ar,a.en))}</span>
      <span class="sw-strip lp-h" title="${s(e("الهودي","Hoodie"))}"><i style="--c:${a.hoodie}"></i></span>
      <span class="sw-strip" title="${s(e("الطباعة","Print"))}">${a.print.map(t=>`<i style="--c:${t}"></i>`).join("")}</span>
      <span class="sw-strip" title="${s(e("الشروال","Sirwal"))}">${a.sirwal.map(t=>`<i style="--c:${t}"></i>`).join("")}</span>
    </div>`).join(""),n("[data-fab-grid]").innerHTML=h.slice(2).map(a=>`<figure class="fab-card"><span class="fab-media" style="background-image:url(${a.img})"></span><figcaption>${s(e(a.ar,a.en))}</figcaption></figure>`).join(""),w(n("[data-anatomy]")),n("[data-methods]").innerHTML=u.map(a=>`
    <a class="method" href="product.html?id=hoodie-${a.n}">
      <span class="method-art"><img src="img/statements/art-${a.id.toLowerCase()}-800.webp" alt="${s(`«${a.quote.ar}»`)}" loading="lazy"></span>
      <span class="method-info">
        <span class="method-top"><span class="tag" style="--tag-bg:${a.methodColor}">${s(a.method)}</span><strong><span class="num">${a.n}</span> · ${s(e(a.ar,a.en))}</strong></span>
        <small>${s(r(a.spec))}</small>
      </span>
    </a>`).join("")}c({setup(){l(),window.addEventListener("langchange",l),document.addEventListener("click",async a=>{const t=a.target.closest("[data-hex]");if(t){try{await navigator.clipboard.writeText(t.dataset.hex)}catch{}p(`${d("copiedHex")} ${t.dataset.hex}`),i||o.fromTo(t.querySelector(".pal-chip"),{scaleY:.9},{scaleY:1,duration:.6,ease:"elastic.out(1, 0.35)"})}}),i||o.fromTo("[data-banner-logo]",{scale:.7,rotate:-6},{scale:1,rotate:0,ease:"none",scrollTrigger:{trigger:".logo-banner",start:"top bottom",end:"center center",scrub:!0}})}});
