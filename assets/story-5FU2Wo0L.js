import"./config-C4SQvj9c.js";import{b as d}from"./main-4kjqCH3B.js";import{t as m,u as $,r,y as l,$ as n,o as c,p as g,n as s,k as i}from"./ui-DXa9mOSM.js";import{l as h,e as p,f as u,L as w,F as f,g as b}from"./data-nWO4sWIa.js";import{r as y}from"./hotspots-oizidRkg.js";const e=(a,t)=>i({ar:a,en:t});function o(){n("[data-cw-grid]").innerHTML=h().map(a=>`
    <a class="cw-card" href="${c(p("sirwal",a.id))}" data-cursor="شوفه" data-cursor-en="VIEW">
      <span class="cw-media"><img ${g(a.detail,"(max-width: 700px) 100vw, 33vw")} alt="${s(e(`شروال ${a.ar} من الخلف`,`The ${a.en} sirwal from behind`))}" loading="lazy"></span>
      <span class="cw-info"><strong>${s(e(a.ar,a.en))}</strong><small>${s(i(a.note))}</small></span>
      <span class="sw-row" aria-hidden="true"><i class="sw" style="--c:${a.fill}"></i><i class="sw" style="--c:${a.edge}"></i><i class="sw" style="--c:${a.shadow}"></i></span>
    </a>`).join(""),n("[data-palette]").innerHTML=u.map(a=>`
    <button type="button" class="pal" style="--c:${a.hex}" data-hex="${a.hex}" aria-label="${s(`${e(a.ar,a.en)} ${a.hex}`)}">
      <span class="pal-chip"></span>
      <strong>${s(e(a.ar,a.en))}</strong>
      <span class="num">${a.hex}</span>
      <small>${s(i(a.use))}</small>
    </button>`).join(""),n("[data-look-palettes]").innerHTML=w.map(a=>`
    <div class="lp-row">
      <span class="lp-name"><b class="num">${a.n}</b> ${s(e(a.ar,a.en))}</span>
      <span class="sw-strip lp-h" title="${s(e("الهودي","Hoodie"))}"><i style="--c:${a.hoodie}"></i></span>
      <span class="sw-strip" title="${s(e("الطباعة","Print"))}">${a.print.map(t=>`<i style="--c:${t}"></i>`).join("")}</span>
      <span class="sw-strip" title="${s(e("الشروال","Sirwal"))}">${a.sirwal.map(t=>`<i style="--c:${t}"></i>`).join("")}</span>
    </div>`).join(""),n("[data-fab-grid]").innerHTML=f.slice(2).map(a=>`<figure class="fab-card"><span class="fab-media" style="background-image:url(${a.img})"></span><figcaption>${s(e(a.ar,a.en))}</figcaption></figure>`).join(""),y(n("[data-anatomy]")),n("[data-methods]").innerHTML=b().map(a=>`
    <a class="method" href="${c(p("hoodie",a.id))}">
      <span class="method-art"><img src="img/statements/art-${a.id.toLowerCase()}-800.webp" alt="${s(`«${a.quote.ar}»`)}" loading="lazy"></span>
      <span class="method-info">
        <span class="method-top"><span class="tag" style="--tag-bg:${a.methodColor}">${s(i(a.mood))}</span><strong><span class="num">${a.n}</span> · ${s(e(a.ar,a.en))}</strong></span>
        <small>${s(i(a.quote))}</small>
      </span>
    </a>`).join("")}d({setup(){o(),window.addEventListener("langchange",o),window.addEventListener("catalog:change",o),document.addEventListener("click",async a=>{const t=a.target.closest("[data-hex]");if(t){try{await navigator.clipboard.writeText(t.dataset.hex)}catch{}m(`${$("copiedHex")} ${t.dataset.hex}`),r||l.fromTo(t.querySelector(".pal-chip"),{scaleY:.9},{scaleY:1,duration:.6,ease:"elastic.out(1, 0.35)"})}}),r||l.fromTo("[data-banner-logo]",{scale:.7,rotate:-6},{scale:1,rotate:0,ease:"none",scrollTrigger:{trigger:".logo-banner",start:"top bottom",end:"center center",scrub:!0}})}});
