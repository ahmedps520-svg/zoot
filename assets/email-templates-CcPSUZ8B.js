const n={ink:"#0D0D0D",cream:"#F2EBDF",paper:"#FBF8F2",yellow:"#FFD21F",blue:"#1F4BFF",magenta:"#E5197F",muted:"#6E665B"},f="'IBM Plex Sans Arabic', Tahoma, 'Segoe UI', Arial, sans-serif",O="'IBM Plex Sans Arabic', 'Helvetica Neue', Arial, sans-serif",j="'Archivo Black', 'Arial Black', Arial, sans-serif",U={new:{ar:"جديد",en:"New"},confirmed:{ar:"مؤكد",en:"Confirmed"},preparing:{ar:"قيد التجهيز",en:"Preparing"},shipped:{ar:"تم الشحن",en:"Shipped"},delivered:{ar:"تم التسليم",en:"Delivered"},cancelled:{ar:"ملغي",en:"Cancelled"}},E=["new","confirmed","preparing","shipped","delivered"],D={cod:{ar:"الدفع عند الاستلام",en:"Cash on delivery"},transfer:{ar:"تحويل بنكي",en:"Bank transfer"},mada:{ar:"مدى",en:"mada"},card:{ar:"بطاقة ائتمانية",en:"Credit card"},applepay:{ar:"Apple Pay",en:"Apple Pay"},stcpay:{ar:"STC Pay",en:"STC Pay"},cash:{ar:"نقدًا",en:"Cash"}},a=e=>String(e??"").replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t]),u=(e,t)=>e&&typeof e=="object"?e[t]??e.ar??e.en??"":e??"",b=(e,t)=>{const i=Number(e||0).toLocaleString("en-US",{maximumFractionDigits:2});return t==="en"?`SAR ${i}`:`${i} ر.س`},x=(e,t)=>t?/^https?:|^data:/.test(t)?t:`${e.replace(/\/$/,"")}/${t.replace(/^\.?\//,"")}`:"",L="v=2",Z=(e,t)=>t.product_id&&!String(t.image||"").startsWith("http")?x(e,`email/p/${t.product_id}.jpg?${L}`):x(e,String(t.image||"").replace(/-l\.jpg$/,"-s.jpg")),P="support@zooot.shop";function v({lang:e="ar",title:t,preheader:i="",body:d,siteUrl:s,unsubscribeUrl:c,socials:o={}}){const p=e!=="en",r=p?"rtl":"ltr",$=p?"right":"left",l=p?f:O,g=(h,y)=>p?h:y,m=(h,y)=>`<a href="${a(h)}" style="color:${n.cream};text-decoration:none;font-weight:700">${y}</a>`;return`<!doctype html>
<html lang="${e}" dir="${r}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${a(t)}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;700&family=Archivo+Black&display=swap" rel="stylesheet">
<style>
  body { margin:0; padding:0; -webkit-text-size-adjust:100%; }
  a { color:${n.blue}; }
  @media (max-width: 620px) {
    .container { width:100% !important; border-radius:0 !important; border-left:0 !important; border-right:0 !important; }
    .px { padding-left:22px !important; padding-right:22px !important; }
    .h1 { font-size:28px !important; line-height:1.25 !important; }
    .stack { display:block !important; width:100% !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${n.cream};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${a(i)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${n.cream};">
<tr><td align="center" style="padding:28px 12px;">
  <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" dir="${r}"
         style="width:600px;max-width:600px;background:${n.paper};border:2px solid ${n.ink};border-radius:22px;overflow:hidden;">
    <tr><td align="center" style="background:${n.ink};padding:30px 24px 24px;">
      <a href="${a(s)}" style="text-decoration:none"><img src="${a(x(s,"email/logo.png"))}" width="168" height="78" alt="زوووط ZOOOT" style="display:block;border:0;width:168px;height:auto;color:${n.yellow};font:700 28px ${l}"></a>
      <div style="font-family:${j};font-size:10px;letter-spacing:4px;color:${n.yellow};margin-top:14px;">WEAR THE MOOD. OWN THE STREET.</div>
    </td></tr>
    <tr><td style="font-size:0;line-height:0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td height="6" style="background:${n.yellow};font-size:0;line-height:0">&nbsp;</td>
        <td height="6" style="background:${n.magenta};font-size:0;line-height:0">&nbsp;</td>
        <td height="6" style="background:${n.blue};font-size:0;line-height:0">&nbsp;</td>
      </tr></table>
    </td></tr>
    <tr><td class="px" dir="${r}" align="${$}" style="padding:36px 40px 40px;font-family:${l};color:${n.ink};text-align:${$};direction:${r};">
      ${d}
    </td></tr>
    <tr><td align="center" style="background:${n.ink};padding:26px 24px;font-family:${l};font-size:13px;line-height:1.9;color:#9A9387;">
      ${m(s+"/shop.html",g("المتجر","Shop"))} &nbsp;·&nbsp; ${m(s+"/track.html",g("تتبّع طلبك","Track an order"))}${o.instagram?` &nbsp;·&nbsp; ${m(o.instagram,"Instagram")}`:""}${o.tiktok?` &nbsp;·&nbsp; ${m(o.tiktok,"TikTok")}`:""}
      <div style="margin-top:10px;">${g("عندك سؤال؟","Questions?")} <a href="mailto:${P}" style="color:${n.yellow};text-decoration:none;font-weight:700;direction:ltr;unicode-bidi:isolate">${P}</a></div>
      <div style="margin-top:6px;">© ZOOOT — زوووط · DROP 001</div>
      ${c?`<div style="margin-top:6px;"><a href="${a(c)}" style="color:#9A9387;text-decoration:underline">${g("إلغاء الاشتراك","Unsubscribe")}</a></div>`:""}
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`}const T=e=>`<div style="font-family:${j};font-size:11px;letter-spacing:3px;color:${n.magenta};margin:0 0 10px;direction:ltr;unicode-bidi:isolate;">${a(e)}</div>`,_=(e,t)=>`<h1 class="h1" style="margin:0 0 16px;font-family:${t};font-size:34px;line-height:1.2;font-weight:700;color:${n.ink};">${e}</h1>`,k=(e,t,i="")=>`<p style="margin:0 0 16px;font-family:${t};font-size:16px;line-height:1.85;color:#3A352F;${i}">${e}</p>`;function F(e,t,i,{bg:d=n.yellow,fg:s=n.ink}={}){return`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 8px;"><tr>
    <td align="center" bgcolor="${d}" style="background:${d};border:2px solid ${n.ink};border-radius:999px;mso-padding-alt:14px 30px;">
      <a href="${a(e)}" style="display:inline-block;padding:14px 30px;font-family:${i};font-size:16px;font-weight:700;color:${s};text-decoration:none;border-radius:999px;">${a(t)} &nbsp;${i===f?"&#8592;":"&#8594;"}</a>
    </td></tr></table>`}function w(e,{bg:t=n.cream,border:i="rgba(13,13,13,.16)",dashed:d=!0}={}){return`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;"><tr>
    <td style="background:${t};border:1.5px ${d?"dashed":"solid"} ${i};border-radius:16px;padding:20px 22px;">${e}</td>
  </tr></table>`}function B(e,t){const i=E.indexOf(e);return`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 18px;"><tr>${E.map((s,c)=>{const o=i>=c;return`<td width="20%" align="center" style="padding:0 2px;">
      <div style="height:8px;border-radius:8px;background:${o?c===i?n.magenta:n.ink:"rgba(13,13,13,.12)"};"></div>
      <div style="font-size:11px;line-height:1.4;margin-top:8px;color:${o?n.ink:"#9A9387"};font-weight:${c===i?700:400};">${a(U[s][t])}</div>
    </td>`}).join("")}</tr></table>`}function N(e,t,i,d){const s=t!=="en",c=s?"left":"right",o=(e.items||[]).map(l=>{const g=(l.options||[]).map(h=>`${a(u(h.label,t))}: ${a(typeof h.value=="object"?u(h.value,t):h.value)}`).join(" · "),m=Z(i,l);return`<tr>
        <td width="64" valign="top" style="padding:10px 0;">${m?`<img src="${a(m)}" width="56" height="70" alt="" style="display:block;width:56px;height:70px;object-fit:cover;border-radius:10px;background:${n.cream};">`:""}</td>
        <td valign="top" style="padding:10px 12px;font-family:${d};">
          <div style="font-size:15px;font-weight:700;line-height:1.5;color:${n.ink};">${a(u(l.name,t))}</div>
          ${g?`<div style="font-size:12.5px;line-height:1.6;color:${n.muted};">${g}</div>`:""}
          <div style="font-size:12.5px;color:${n.muted};">× ${Number(l.qty)}</div>
        </td>
        <td valign="top" align="${c}" style="padding:10px 0;font-family:${d};font-size:15px;font-weight:700;white-space:nowrap;color:${n.ink};">${b(l.unit_price*l.qty,t)}</td>
      </tr>`}).join('<tr><td colspan="3" style="border-top:1px solid rgba(13,13,13,.1);font-size:0;line-height:0;">&nbsp;</td></tr>'),p=(l,g,m=!1)=>`<tr><td style="padding:4px 0;font-family:${d};font-size:${m?17:14}px;font-weight:${m?700:400};color:${m?n.ink:n.muted};">${l}</td>
      <td align="${c}" style="padding:4px 0;font-family:${d};font-size:${m?17:14}px;font-weight:700;color:${n.ink};white-space:nowrap;">${g}</td></tr>`,r=(l,g)=>s?l:g,$=`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;border-top:2px solid ${n.ink};padding-top:8px;">
    ${p(r("المجموع الفرعي","Subtotal"),b(e.subtotal,t))}
    ${Number(e.discount)>0?p(r("الخصم","Discount"),"− "+b(e.discount,t)):""}
    ${p(r("الشحن","Shipping"),Number(e.shipping)>0?b(e.shipping,t):r("مجاني","Free"))}
    ${p(r("الإجمالي","Total"),b(e.total,t),!0)}
  </table>`;return w(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${o}</table>${$}`,{bg:"#FFFFFF"})}const I=(e,t,i)=>{const d=(s,c)=>t!=="en"?s:c;return`<div style="font-family:${i};font-size:14px;line-height:1.8;color:#3A352F;">
    <strong style="color:${n.ink}">${d("التوصيل إلى","Delivering to")}</strong><br>
    ${a(e.customer_name)} · <span dir="ltr">${a(e.customer_phone)}</span><br>
    ${a([e.city,e.district].filter(Boolean).join(" — "))}${e.address?"<br>"+a(e.address):""}
  </div>`},z=(e={})=>({siteUrl:(e.siteUrl||"https://zooot.shop").replace(/\/$/,""),socials:e.socials||{}}),S=(e,t)=>`${e}/track.html?order=${encodeURIComponent(t.order_no)}`;function W(e={}){const{lang:t="ar",unsubscribeUrl:i,...d}=e,{siteUrl:s,socials:c}=z(d),o=t!=="en",p=o?f:O,r=(h,y)=>o?h:y,$=`<span style="color:${n.magenta};font-weight:700">✦</span>`,l=[r("وصول مبكّر لكل إصدار قبل الكل","Early access to every drop"),r("عدّاد الإطلاق — يوم بيوم حتى الإصدار الجاي","The launch counter — day by day to the next drop"),r("قاموس زوووط: كلمة من القاموس + موقف من الشارع","The ZOOOT dictionary: one word, one street moment")],g=r("أهلًا بك في الزوووطة ✦","Welcome to the ZOOOTA ✦"),m=`
    <a href="${a(s)}"><img src="${a(x(s,`og-image.jpg?${L}`))}" width="520" alt="${a(r("امسك شروالك مزبوووط","Hold your sirwal just right"))}" style="display:block;width:100%;max-width:520px;height:auto;border-radius:16px;border:2px solid ${n.ink};margin:0 0 28px;"></a>
    ${T("JOIN THE ZOOOTA")}
    ${_(r('أهلًا بك في <span style="color:'+n.magenta+'">الزوووطة</span>','Welcome to <span style="color:'+n.magenta+'">the ZOOOTA</span>'),p)}
    ${k(r("صرت من أوّل الناس اللي يدرون. زوووط: هودي أوفرسايز، شروال من أقمشة السوق، وكلمة وحدة على الظهر — يقرأها الشارع قبل ما يشوف وجهك.","You’re now one of the first to know. ZOOOT: an oversized hoodie, a sirwal in souq fabric, and one word on the back — the street reads it before it sees your face."),p)}
    ${w(l.map(h=>`<div style="font-family:${p};font-size:15px;line-height:1.9;color:${n.ink};">${$}&nbsp; ${a(h)}</div>`).join(""))}
    ${F(`${s}/shop.html`,r("تسوّق DROP 001","Shop DROP 001"),p)}
    ${k(r("ولا تنسى: امسك شروالك مزبوووط.","And remember: hold your sirwal just right."),p,`color:${n.muted};font-size:14px;margin-top:18px;`)}`;return{subject:g,html:v({lang:t,title:g,preheader:r("وصول مبكّر، عدّاد الإطلاق، وقاموس زوووط.","Early access, the launch counter and the ZOOOT dictionary."),body:m,siteUrl:s,unsubscribeUrl:i,socials:c}),text:`${g}

${l.map(h=>"✦ "+h).join(`
`)}

${r("تسوّق","Shop")}: ${s}/shop.html${i?`

${r("إلغاء الاشتراك","Unsubscribe")}: ${i}`:""}`}}function M(e){const{order:t,settings:i={},...d}=e,{siteUrl:s,socials:c}=z(d),o=t.lang==="en"?"en":"ar",p=o!=="en",r=p?f:O,$=(y,A)=>p?y:A,l=D[t.payment_method]?u(D[t.payment_method],o):t.payment_method,g=$(`طلبك ${t.order_no} وصلنا ✦`,`We got your order ${t.order_no} ✦`),m=t.payment_method==="transfer"&&i.bank_details?w(`<div style="font-family:${r};font-size:14px;line-height:1.8;"><strong>${$("بيانات التحويل البنكي","Bank transfer details")}</strong><br>${a(i.bank_details).replace(/\n/g,"<br>")}<br><span style="color:${n.muted}">${$("اكتب رقم الطلب في ملاحظة التحويل.","Put the order number in the transfer note.")}</span></div>`,{bg:n.cream,dashed:!1}):"",h=`
    ${T(`ORDER ${t.order_no} · DROP 001`)}
    ${_($("شكرًا لأنك اخترت زوووط","Thanks for choosing ZOOOT"),r)}
    ${k($(`أهلًا ${a(t.customer_name)}، استلمنا طلبك وبنبدأ نجهّزه. بنرسل لك تحديث مع كل خطوة.`,`Hi ${a(t.customer_name)}, we’ve got your order and we’re getting it ready. You’ll hear from us at every step.`),r)}
    ${B(t.status||"new",o)}
    ${N(t,o,s,r)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td class="stack" valign="top" width="55%" style="padding:0 0 12px;">${I(t,o,r)}</td>
      <td class="stack" valign="top" width="45%" style="padding:0 0 12px;font-family:${r};font-size:14px;line-height:1.8;color:#3A352F;">
        <strong style="color:${n.ink}">${$("طريقة الدفع","Payment")}</strong><br>${a(l)}
      </td>
    </tr></table>
    ${m}
    ${F(S(s,t),$("تتبّع طلبك","Track your order"),r)}`;return{subject:g,html:v({lang:o,title:g,preheader:$(`الإجمالي ${b(t.total,o)} — تتبّع طلبك في أي وقت.`,`Total ${b(t.total,o)} — track it any time.`),body:h,siteUrl:s,socials:c}),text:[g,"",...(t.items||[]).map(y=>`• ${u(y.name,o)} ×${y.qty} — ${b(y.unit_price*y.qty,o)}`),`${$("الإجمالي","Total")}: ${b(t.total,o)}`,`${$("الدفع","Payment")}: ${l}`,"",`${$("تتبّع طلبك","Track your order")}: ${S(s,t)}`].join(`
`)}}const R={confirmed:{h:{ar:"طلبك تأكّد ✓",en:"Your order is confirmed ✓"},p:{ar:"كل شي تمام — طلبك دخل قائمة التجهيز.",en:"All good — your order is in the queue."}},preparing:{h:{ar:"طلبك قيد التجهيز",en:"Your order is being made"},p:{ar:"نطبع العبارة، نثبّت «زوووط» على الظهر، ونجهّز صندوق زوووط.",en:"Printing the statement, fixing «ZOOOT» on the back and packing the ZOOOT box."}},shipped:{h:{ar:"طلبك في الطريق 🚚",en:"Your order is on its way 🚚"},p:{ar:"سلّمنا الصندوق لشركة الشحن. جهّز مكان في الدولاب.",en:"The box is with the courier. Make some room in the closet."}},delivered:{h:{ar:"وصلك؟ البسه.",en:"Got it? Wear it."},p:{ar:"خلّ الشارع يقرأ الظهر — وصوّرها وأشّر علينا.",en:"Let the street read the back — and tag us when you post it."}},cancelled:{h:{ar:"تم إلغاء طلبك",en:"Your order was cancelled"},p:{ar:"إذا كان في شي غلط أو تبي تطلب من جديد، ردّ على هذا الإيميل.",en:"If something’s off or you want to order again, just reply to this email."}},new:{h:{ar:"استلمنا طلبك",en:"We received your order"},p:{ar:"بنبدأ نجهّزه قريب.",en:"We’ll start on it soon."}}};function q(e){const{order:t,...i}=e,d=e.status||t.status,{siteUrl:s,socials:c}=z(i),o=t.lang==="en"?"en":"ar",p=o!=="en",r=p?f:O,$=(y,A)=>p?y:A,l=R[d]||R.new,g=`${t.order_no} · ${u(l.h,o)}`,m=d==="shipped"&&(t.courier||t.tracking_no)?w(`<div style="font-family:${r};font-size:14px;line-height:1.8;"><strong>${$("بيانات الشحنة","Shipment")}</strong><br>${a(t.courier||"")} ${t.tracking_no?`· <span dir="ltr" style="font-family:${j}">${a(t.tracking_no)}</span>`:""}</div>`,{bg:n.cream,dashed:!1}):"",h=`
    ${T(`ORDER ${t.order_no} · ${U[d]?.en?.toUpperCase()||""}`)}
    ${_(a(u(l.h,o)),r)}
    ${k(a(u(l.p,o)),r)}
    ${d!=="cancelled"?B(d,o):""}
    ${m}
    ${F(S(s,t),$("تتبّع طلبك","Track your order"),r)}`;return{subject:g,html:v({lang:o,title:g,preheader:u(l.p,o),body:h,siteUrl:s,socials:c}),text:`${u(l.h,o)}
${u(l.p,o)}

${$("تتبّع طلبك","Track your order")}: ${S(s,t)}`}}function H(e){const{order:t,subject:i,message:d,...s}=e,{siteUrl:c,socials:o}=z(s),p=t.lang==="en"?"en":"ar",r=p!=="en",$=r?f:O,l=(h,y)=>r?h:y,g=String(d||"").split(/\n{2,}/).map(h=>k(a(h).replace(/\n/g,"<br>"),$)).join(""),m=`${T(`ORDER ${t.order_no}`)}${_(a(i),$)}${g}${F(S(c,t),l("تتبّع طلبك","Track your order"),$)}`;return{subject:i,html:v({lang:p,title:i,preheader:String(d||"").slice(0,90),body:m,siteUrl:c,socials:o}),text:`${i}

${d}`}}function Y(e){const{order:t,dashboardUrl:i,...d}=e,{siteUrl:s}=z(d),c=f,o=`🟡 طلب جديد ${t.order_no} — ${b(t.total,"ar")}`,p=`
    ${T(`NEW ORDER · ${t.order_no}`)}
    ${_(`طلب جديد من ${a(t.customer_name)}`,c)}
    ${k(`${a(t.city||"")} · <span dir="ltr">${a(t.customer_phone)}</span>${t.customer_email?` · ${a(t.customer_email)}`:""}`,c)}
    ${N({...t},"ar",s,c)}
    ${t.customer_note?w(`<div style="font-family:${c};font-size:14px;line-height:1.8;"><strong>ملاحظة العميل</strong><br>${a(t.customer_note)}</div>`):""}
    ${t.gift?w(`<div style="font-family:${c};font-size:14px;line-height:1.8;"><strong>🎁 هدية${t.gift.wrap?" · تغليف هدية":""}${t.gift.hide_price?" · بدون أسعار أو فاتورة في الصندوق":""}</strong>${t.gift.note?`<br>بطاقة الإهداء: ${a(t.gift.note)}`:""}</div>`):""}
    ${F(i||`${s}/admin/`,"افتح الطلب في لوحة التحكم",c,{bg:n.magenta,fg:"#FFFFFF"})}`;return{subject:o,html:v({lang:"ar",title:o,preheader:`${t.customer_name} · ${b(t.total,"ar")}`,body:p,siteUrl:s}),text:`${o}
${t.customer_name} · ${t.customer_phone}
${i||s+"/admin/"}`}}function G(e){const{lang:t="ar",subject:i,heading:d,body:s,ctaLabel:c,ctaUrl:o,image:p,unsubscribeUrl:r,...$}=e,{siteUrl:l,socials:g}=z($),h=t!=="en"?f:O,y=String(s||"").split(/\n{2,}/).map(C=>k(a(C).replace(/\n/g,"<br>"),h)).join(""),A=`
    ${p?`<img src="${a(x(l,p))}" width="520" alt="" style="display:block;width:100%;max-width:520px;height:auto;border-radius:16px;border:2px solid ${n.ink};margin:0 0 28px;">`:""}
    ${T("ZOOOT · DROP 001")}
    ${_(a(d||i),h)}
    ${y}
    ${c&&o?F(x(l,o),c,h):""}`;return{subject:i,html:v({lang:t,title:i,preheader:String(s||"").slice(0,90),body:A,siteUrl:l,unsubscribeUrl:r,socials:g}),text:`${d||i}

${s}${o?`

${c}: ${x(l,o)}`:""}${r?`

Unsubscribe: ${r}`:""}`}}export{H as a,M as b,G as c,Y as o,q as s,W as w};
