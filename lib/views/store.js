import { html, raw, money, categoryLabel, paragraphs, escapeHtml } from "../util.js";
import { icon } from "../icons.js";
import { imageUrl, totalStock, DEFAULT_CATEGORIES } from "../db.js";
import { page, productCard } from "./layout.js";

// "$8" rather than "$8.00" for headline figures; keeps cents when there are any.
const wholeMoney = (cents) => (cents % 100 ? money(cents) : money(cents).replace(/\.00$/, ""));

// Large and small hero photos: the owner's picks from /admin/home, else the white logo tee and an art print.
export function pickHero(products, home = {}) {
  const byId = (pid) => (pid ? products.find((p) => p.id === pid) : null);
  const large = byId(home.heroLarge) || products.find((p) => p.images[0] === "/seed/tee-white.webp") || products.find((p) => p.featured) || products[0];
  const chosen = byId(home.heroSmall);
  const small =
    (chosen && chosen.id !== large?.id ? chosen : null) ||
    products.find((p) => p.category === "art" && p.id !== large?.id) ||
    products.find((p) => p.id !== large?.id);
  return { large, small };
}

// One-colour line drawings for the category cards, drawn on a 64px grid.
const starPoints = (cx, cy, r) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    return `${(cx + d * Math.cos(a)).toFixed(1)},${(cy + d * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
const shootingStar = (cx, cy, r) =>
  `<polygon points="${starPoints(cx, cy, r)}"/><path d="M${cx - r * 3.2} ${cy + r * 2.1} L${cx - r * 1.1} ${cy + r * 0.7}M${cx - r * 2.7} ${cy + r * 2.9} L${cx - r * 0.7} ${cy + r * 1.4}"/>`;
const DRAWINGS = {
  tee: `<path d="M24 10 13 14 5 26l8 5 4-4v27h30V27l4 4 8-5-8-12-11-4c-1.6 4-4.6 6-8 6s-6.4-2-8-6Z"/>${shootingStar(38, 33, 4.5)}`,
  tote: `<path d="M14 26h36l-3 30H17Z"/><path d="M24 26v-6c0-5 3.6-9 8-9s8 4 8 9v6"/>${shootingStar(36, 39, 4.5)}`,
  print: `<rect x="15" y="8" width="34" height="48" rx="1"/><rect x="19" y="12" width="26" height="40"/>${shootingStar(35, 27, 6)}`,
  star: shootingStar(36, 28, 9),
};
const DRAWING_FOR = { tees: "tee", tops: "tee", bottoms: "tee", outerwear: "tee", bags: "tote", accessories: "tote", art: "print" };
function drawing(slug) {
  return raw(`<span class="drawing" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${DRAWINGS[DRAWING_FOR[slug] || "star"]}</svg></span>`);
}

const list = new Intl.ListFormat("en-NZ", { type: "conjunction" });

function categoryGroups(products, featuredSlug, categories) {
  const groups = categories.map((c) => {
    const items = products.filter((p) => p.category === c.slug);
    if (!items.length) return null;
    const available = items.filter((p) => totalStock(p) > 0);
    const prices = (available.length ? available : items).map((p) => p.price);
    const sizes = [...new Set(items.flatMap((p) => p.sizes.map((s) => s.label)))];
    const count = `${items.length} ${items.length === 1 ? "piece" : "pieces"}`;
    const sizeNote = sizes.length > 1 ? ` in ${list.format(sizes)}` : sizes[0] && !/^one size$/i.test(sizes[0]) ? `, ${sizes[0]}` : ", one size";
    return { ...c, items, from: Math.min(...prices), same: new Set(prices).size === 1, summary: count + sizeNote };
  }).filter(Boolean);
  groups.sort((a, b) => b.items.length - a.items.length);
  const featured = groups.find((g) => g.slug === featuredSlug) || groups[0];
  return { featured, others: groups.filter((g) => g !== featured).slice(0, 2) };
}

export function homePage({ products, settings, home, categories = DEFAULT_CATEGORIES }) {
  const h = home;
  const newIn = products.slice(0, 6);
  const { large, small } = pickHero(products, h);
  const freeOver = settings.freeShippingOverCents;
  const inStock = products.filter((p) => totalStock(p) > 0).length;
  const secondCategory = categories.some((c) => c.slug === h.secondCategory) ? h.secondCategory : "";
  const second = { label: h.secondLabel, href: secondCategory ? `/shop?category=${secondCategory}` : "/shop" };
  const facts = [
    { n: String(inStock), label: inStock === 1 ? "piece in stock" : "pieces in stock" },
    { n: wholeMoney(settings.shippingCents), label: "flat-rate NZ shipping" },
    freeOver ? { n: "Free", label: `shipping over ${wholeMoney(freeOver)}` } : null,
    { n: "45 min", label: "hold on your bag while you pay" },
  ].filter(Boolean);
  const shippingLine = freeOver
    ? `Free on orders over ${wholeMoney(freeOver)}. Your bag shows the cost before you pay.`
    : "One flat rate anywhere in New Zealand. Your bag shows the cost before you pay.";
  const reasons = [...h.reasons];
  reasons.splice(Math.min(1, reasons.length), 0, { title: `${wholeMoney(settings.shippingCents)} shipping NZ-wide`, text: shippingLine });
  const faqs = [...h.faqs];
  faqs.splice(Math.min(1, faqs.length), 0, {
    q: "How much is shipping?",
    a: `${wholeMoney(settings.shippingCents)} anywhere in New Zealand${freeOver ? `, and free on orders over ${wholeMoney(freeOver)}` : ""}. Your bag shows the shipping cost before you pay.`,
  });
  const handle = (v) => String(v || "").replace(/^@/, "");
  const channels = [
    settings.instagram && { icon: "instagram-logo", name: "Instagram", who: `@${handle(settings.instagram)}`, href: `https://instagram.com/${handle(settings.instagram)}`, line: h.socialInstagram },
    settings.tiktok && { icon: "tiktok-logo", name: "TikTok", who: `@${handle(settings.tiktok)}`, href: `https://www.tiktok.com/@${handle(settings.tiktok)}`, line: h.socialTiktok },
    settings.contactEmail && { icon: "envelope-simple", name: "Email", who: settings.contactEmail, href: `mailto:${settings.contactEmail}`, line: h.socialEmail },
  ].filter(Boolean);
  const { featured, others } = categoryGroups(products, h.featuredCategory, categories);
  const priceTag = (g) => html`<p class="plan__price"><span class="plan__from">${g.same ? "" : "From"}</span> <span class="num">${wholeMoney(g.from)}</span>${g.same ? html` <span class="plan__from">each</span>` : ""}</p>`;

  const work = (p, cls, { priority = false } = {}) => html`<figure class="hero__work ${cls}">
    <a href="/p/${p.slug}" class="hero__frame">
      <img src="${imageUrl(p.images[0])}" alt="${p.title}" width="1200" height="1200" ${priority ? raw('fetchpriority="high"') : ""}>
    </a>
    <figcaption class="hero__caption"><a href="/p/${p.slug}">${p.title}</a> <span class="num">${money(p.price)}</span></figcaption>
  </figure>`;

  const body = html`
<section class="hero" aria-labelledby="hero-title">
  <div class="hero__copy">
    <h1 id="hero-title" class="hero__title">${h.heroTitle}</h1>
    ${h.heroText ? html`<p class="hero__sub">${h.heroText}</p>` : ""}
    <div class="hero__ctas">
      <a class="btn btn--primary btn--lg" href="/shop">Shop All</a>
      <a class="btn btn--ghost btn--lg" href="${second.href}">${second.label}</a>
    </div>
    ${h.heroTrust ? html`<p class="hero__trust">${raw(icon("lock-simple", { size: 18 }))}<span>${h.heroTrust}</span></p>` : ""}
    <dl class="hero__facts">
      ${facts.map((f) => html`<div class="hero__fact"><dt>${f.label}</dt><dd class="num">${f.n}</dd></div>`)}
    </dl>
  </div>
  ${small ? work(small, "hero__work--small") : ""}
  ${large ? work(large, "hero__work--large", { priority: true }) : ""}
</section>

<section class="section container" aria-labelledby="new-in">
  <div class="section__head">
    <h2 id="new-in" class="display-md">${h.newInTitle}</h2>
    <a class="text-link" href="/shop">View all ${raw(icon("arrow-right", { size: 18 }))}</a>
  </div>
  ${newIn.length
    ? html`<div class="grid-products grid-products--gallery">${newIn.map((p) => productCard(p, { categories }))}</div>`
    : html`<p class="muted">New pieces are on the way. Check back soon.</p>`}
</section>

<section class="section section--flush-bottom benefits" aria-labelledby="benefits-title">
  <div class="container">
    <div class="benefits__head">
      <h2 id="benefits-title" class="display-md">${h.benefitsTitle}</h2>
      ${h.benefitsText ? html`<p class="lede">${h.benefitsText}</p>` : ""}
      <a class="text-link" href="/help">Shipping and returns policies ${raw(icon("arrow-right", { size: 18 }))}</a>
    </div>
    <ul class="reasons" role="list">
      ${reasons.map((r) => html`<li class="reason reveal"><h3 class="reason__title">${r.title}</h3>${r.text ? html`<p>${r.text}</p>` : ""}</li>`)}
    </ul>
  </div>
  ${h.stripImages.length ? html`<div class="strip strip--${h.stripImages.length} reveal" ${h.stripAlt ? raw(`role="img" aria-label="${escapeHtml(h.stripAlt)}"`) : raw('aria-hidden="true"')}>
    ${h.stripImages.map((img) => html`<img src="${imageUrl(img)}" alt="" width="1200" height="900" loading="lazy">`)}
  </div>` : ""}
</section>

${channels.length ? html`<section class="section social" aria-labelledby="social-title">
  <div class="container">
    <h2 id="social-title" class="display-md section__title--center">${h.socialTitle}</h2>
    <ul class="voices voices--${channels.length}" role="list">
      ${channels.map((c) => html`<li class="voice reveal">
        <span class="voice__mark">${raw(icon(c.icon, { size: 28 }))}</span>
        ${c.line ? html`<p class="voice__line">${c.line}</p>` : ""}
        <a class="voice__who" href="${c.href}" ${c.href.startsWith("http") ? raw('rel="noopener" target="_blank"') : ""}>
          <img class="voice__avatar" src="/img/icon-180.png" alt="" width="40" height="40" loading="lazy">
          <span><span class="voice__name">${c.who}</span><span class="voice__role">${c.name}</span></span>
        </a>
      </li>`)}
    </ul>
    ${h.socialText ? html`<p class="social__note">${h.socialText}</p>` : ""}
  </div>
</section>` : ""}

${featured ? html`<section class="section container" aria-labelledby="categories-title">
  <div class="section__intro section__intro--center">
    <h2 id="categories-title" class="display-md">${h.categoriesTitle}</h2>
    ${h.categoriesText ? html`<p class="lede">${h.categoriesText}</p>` : ""}
  </div>
  <div class="plans ${others.length ? "" : "plans--single"}">
    <article class="plan plan--featured reveal" aria-labelledby="plan-${featured.slug}">
      <div class="plan__top">
        <div>
          <h3 id="plan-${featured.slug}" class="plan__name">${featured.label}</h3>
          ${priceTag(featured)}
        </div>
        ${drawing(featured.slug)}
      </div>
      <p class="plan__summary">${featured.summary}</p>
      <ul class="plan__list" role="list">
        ${featured.items.slice(0, 6).map((p) => html`<li>
          <span class="plan__check">${raw(icon("check", { size: 14 }))}</span>
          <a href="/p/${p.slug}">${p.title}</a>
          <span class="plan__item-price num">${totalStock(p) ? money(p.price) : "Sold out"}</span>
        </li>`)}
      </ul>
      <a class="btn btn--primary btn--lg plan__cta" href="/shop?category=${featured.slug}">Shop ${featured.label}</a>
    </article>
    ${others.length ? html`<div class="plans__others">
      ${others.map((g) => html`<article class="plan plan--small reveal" aria-labelledby="plan-${g.slug}">
        ${drawing(g.slug)}
        <div class="plan__body">
          <h3 id="plan-${g.slug}" class="plan__name">${g.label}</h3>
          ${priceTag(g)}
          <p class="plan__summary">${g.summary}</p>
        </div>
        <a class="btn btn--ghost plan__cta" href="/shop?category=${g.slug}">Shop ${g.label}</a>
      </article>`)}
    </div>` : ""}
  </div>
</section>` : ""}

<section class="section container faq" aria-labelledby="faq-title">
  <div class="faq__intro">
    <h2 id="faq-title" class="display-md">${h.faqTitle}</h2>
    ${h.faqText ? html`<p class="lede">${h.faqText}</p>` : ""}
    <a class="text-link" href="/help#contact">Contact us ${raw(icon("arrow-right", { size: 18 }))}</a>
  </div>
  <div class="faq__list">
    ${faqs.map((f, i) => html`<details class="qa" ${i === 0 ? "open" : ""}>
      <summary class="qa__q"><span>${f.q}</span><span class="qa__icon" aria-hidden="true"><span class="swap"><span>${raw(icon("plus", { size: 16 }))}</span><span>${raw(icon("minus", { size: 16 }))}</span></span></span></summary>
      <div class="qa__a"><p>${f.a}</p></div>
    </details>`)}
  </div>
</section>

<section class="section container closing" aria-labelledby="closing-title">
  <div class="closing__panel">
    <span class="closing__art"><img src="/img/wordmark.png" alt="" width="600" height="467" loading="lazy"></span>
    <h2 id="closing-title" class="display-md">${h.closingTitle}</h2>
    ${h.closingText ? html`<p class="lede">${h.closingText}</p>` : ""}
    <div class="closing__ctas">
      <a class="btn btn--primary btn--lg" href="/shop">Shop All</a>
      <a class="btn btn--ghost btn--lg" href="${second.href}">${second.label}</a>
    </div>
  </div>
</section>`;
  return page({ settings, categories, body, path: "/" });
}

export function shopPage({ products, settings, category, sort, categories = DEFAULT_CATEGORIES }) {
  let list = category ? products.filter((p) => p.category === category) : products.slice();
  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
  // Sold-out pieces sink to the bottom so available stock leads.
  list.sort((a, b) => (totalStock(b) > 0) - (totalStock(a) > 0));
  const available = categories.filter((c) => products.some((p) => p.category === c.slug));
  const title = category ? categoryLabel(category, categories) : "Shop All";
  const q = (c) => {
    const u = new URLSearchParams();
    if (c) u.set("category", c);
    if (sort && sort !== "new") u.set("sort", sort);
    const s = u.toString();
    return s ? `/shop?${s}` : "/shop";
  };
  const body = html`
<section class="container shop">
  <div class="shop__head">
    <h1 class="display-lg">${title}</h1>
    <p class="muted num">${list.length} ${list.length === 1 ? "piece" : "pieces"}</p>
  </div>
  <div class="shop__bar">
    <nav class="chips" aria-label="Categories">
      <a class="chip ${!category ? "chip--on" : ""}" href="${q("")}" ${!category ? raw('aria-current="page"') : ""}>All</a>
      ${available.map((c) => html`<a class="chip ${category === c.slug ? "chip--on" : ""}" href="${q(c.slug)}" ${category === c.slug ? raw('aria-current="page"') : ""}>${c.label}</a>`)}
    </nav>
    <form class="sort" method="get" action="/shop" data-autosubmit>
      ${category ? html`<input type="hidden" name="category" value="${category}">` : ""}
      <label for="sort" class="sort__label">Sort</label>
      <select id="sort" name="sort" class="select">
        <option value="new" ${!sort || sort === "new" ? "selected" : ""}>Newest</option>
        <option value="price-asc" ${sort === "price-asc" ? "selected" : ""}>Price, low to high</option>
        <option value="price-desc" ${sort === "price-desc" ? "selected" : ""}>Price, high to low</option>
      </select>
      <noscript><button class="btn btn--ghost btn--sm" type="submit">Apply</button></noscript>
    </form>
  </div>
  ${list.length
    ? html`<div class="grid-products">${list.map((p, i) => productCard(p, { priority: i < 4, categories }))}</div>`
    : html`<div class="empty"><span class="empty__icon">${raw(icon("storefront", { size: 36 }))}</span><p>Nothing here right now. New pieces drop often.</p><a class="btn btn--primary" href="/shop">Shop All</a></div>`}
</section>`;
  return page({ settings, categories, body, title, path: category ? `/shop?category=${category}` : "/shop" });
}

export function productPage({ product: p, related, settings, categories = DEFAULT_CATEGORIES }) {
  const stock = totalStock(p);
  const firstAvailable = p.sizes.find((s) => s.stock > 0);
  const single = p.sizes.length === 1;
  const cartData = { id: p.id, slug: p.slug, title: p.title, price: p.price, image: imageUrl(p.images[0]) };
  const body = html`
<section class="container pdp">
  <div class="pdp__gallery" data-gallery>
    <div class="pdp__frame">
      <div class="pdp__main">
        ${p.images.map((img, i) => html`<img src="${imageUrl(img)}" alt="${i === 0 ? p.title : `${p.title}, photo ${i + 1}`}" width="1200" height="1200" draggable="false" ${i === 0 ? raw('fetchpriority="high"') : raw('loading="lazy"')} data-slide="${i}">`)}
      </div>
    </div>
    ${p.images.length > 1 ? html`<div class="pdp__thumbs" role="group" aria-label="Photos">
      ${p.images.map((img, i) => html`<button type="button" class="pdp__thumb" data-goto="${i}" aria-label="Show photo ${i + 1}" ${i === 0 ? raw('aria-current="true"') : ""}><img src="${imageUrl(img)}" alt="" width="120" height="120" loading="lazy"></button>`)}
    </div>` : ""}
  </div>
  <div class="pdp__info">
    <nav class="crumbs small" aria-label="Breadcrumb"><a href="/shop">Shop</a> / <a href="/shop?category=${p.category}">${categoryLabel(p.category, categories)}</a></nav>
    <h1 class="pdp__title">${p.title}</h1>
    <p class="pdp__price num">${p.compareAt && p.compareAt > p.price ? html`<s class="muted">${money(p.compareAt)}</s> ` : ""}${money(p.price)}</p>
    <dl class="pdp__facts">
      ${p.brand ? html`<div><dt>Brand</dt><dd>${p.brand}</dd></div>` : ""}
      <div><dt>Condition</dt><dd>${p.condition}</dd></div>
    </dl>
    <form class="buy" data-add-to-bag='${raw(escapeHtml(JSON.stringify(cartData)))}'>
      <fieldset class="sizes" ${single ? raw('hidden') : ""}>
        <legend class="sizes__legend">Size</legend>
        <div class="sizes__grid">
          ${p.sizes.map((s) => html`<label class="size ${s.stock === 0 ? "size--out" : ""}">
            <input type="radio" name="size" value="${s.label}" ${s.stock === 0 ? "disabled" : ""} ${firstAvailable && s.label === firstAvailable.label && single ? "checked" : ""} data-stock="${s.stock}">
            <span>${s.label}</span>
          </label>`)}
        </div>
      </fieldset>
      ${stock > 0 && stock <= 2 ? html`<p class="pdp__low small">Only ${stock} left</p>` : ""}
      <p class="form-error" data-buy-error role="alert" hidden></p>
      ${stock > 0
        ? html`<button class="btn btn--primary btn--lg btn--block" type="submit" data-add-button aria-label="Add to Bag">
            <span class="swap swap--text" aria-hidden="true"><span>Add to Bag</span><span>Added to Bag</span></span>
            <span class="swap" aria-hidden="true"><span>${raw(icon("tote-simple", { size: 18 }))}</span><span>${raw(icon("check", { size: 18 }))}</span></span>
          </button>`
        : html`<button class="btn btn--lg btn--block" type="button" disabled>Sold Out</button>`}
    </form>
    <div class="pdp__desc">${paragraphs(p.description)}</div>
    <details class="acc">
      <summary>Shipping ${raw(icon("caret-down", { size: 18 }))}</summary>
      <div class="acc__body">
        <p>${money(settings.shippingCents)} flat rate NZ-wide${settings.freeShippingOverCents ? `, free on orders over ${money(settings.freeShippingOverCents)}` : ""}.</p>
        <p><a href="/help#shipping">Shipping details</a></p>
      </div>
    </details>
    <details class="acc">
      <summary>Returns ${raw(icon("caret-down", { size: 18 }))}</summary>
      <div class="acc__body">${paragraphs(settings.returnsPolicy)}</div>
    </details>
  </div>
</section>
${related.length ? html`<section class="section container" aria-labelledby="related">
  <h2 id="related" class="display-md">You Might Also Like</h2>
  <div class="grid-products">${related.map((r) => productCard(r, { categories }))}</div>
</section>` : ""}`;
  return page({
    settings,
    categories,
    body,
    title: p.title,
    description: `${p.title}, ${money(p.price)}. ${String(p.description || "").slice(0, 140)}`,
    ogImage: imageUrl(p.images[0]),
    path: "/shop",
  });
}

export function helpPage({ settings, categories = DEFAULT_CATEGORIES }) {
  const contact = [];
  if (settings.contactEmail) contact.push(html`<p>Email <a href="mailto:${settings.contactEmail}">${settings.contactEmail}</a></p>`);
  if (settings.instagram) contact.push(html`<p>Instagram <a href="https://instagram.com/${settings.instagram.replace(/^@/, "")}">@${settings.instagram.replace(/^@/, "")}</a></p>`);
  if (settings.tiktok) contact.push(html`<p>TikTok <a href="https://www.tiktok.com/@${settings.tiktok.replace(/^@/, "")}">@${settings.tiktok.replace(/^@/, "")}</a></p>`);
  const body = html`<section class="container narrow prose">
  <h1 class="display-lg">Help</h1>
  <h2 id="shipping">Shipping</h2>
  ${paragraphs(settings.shippingPolicy)}
  <p>Current rate: ${money(settings.shippingCents)} NZ-wide${settings.freeShippingOverCents ? `, free on orders over ${money(settings.freeShippingOverCents)}` : ""}.</p>
  <h2 id="returns">Returns</h2>
  ${paragraphs(settings.returnsPolicy)}
  <h2 id="contact">Contact</h2>
  ${contact.length ? contact : html`<p>Contact details are coming soon.</p>`}
  <h2 id="payments">Payments</h2>
  <p>All payments are processed by Stripe. We never see or store your card details.</p>
</section>`;
  return page({ settings, categories, body, title: "Help", path: "/help" });
}

export function successPage({ settings, order, paid, categories = DEFAULT_CATEGORIES }) {
  const body = html`<section class="container narrow confirm" data-clear-bag="${paid ? "1" : ""}">
  <span class="confirm__icon">${raw(icon(paid ? "seal-check" : "warning-circle", { size: 56 }))}</span>
  <h1 class="display-md">${paid ? "Order placed" : "Payment not finished"}</h1>
  ${paid
    ? html`<p class="lede">Thanks${order?.customerName ? `, ${order.customerName.split(" ")[0]}` : ""}! A receipt is on its way to ${order?.email || "your email"}.</p>`
    : html`<p class="lede">We haven't received your payment yet. Your bag is saved, so you can try again.</p>`}
  ${order ? html`<div class="summary">
    <p class="muted small">Order ${order.id}</p>
    ${order.items.map((i) => html`<div class="summary__row"><span>${i.title} <span class="muted">(${i.size}) &times; ${i.qty}</span></span><span class="num">${money(i.price * i.qty)}</span></div>`)}
    <div class="summary__row"><span>Shipping</span><span class="num">${money(order.shippingCents || 0)}</span></div>
    <div class="summary__row summary__row--total"><span>Total</span><span class="num">${money(order.totalCents ?? order.subtotalCents + (order.shippingCents || 0))}</span></div>
  </div>` : ""}
  <a class="btn btn--primary" href="/shop">Keep Shopping</a>
</section>`;
  return page({ settings, categories, body, title: paid ? "Order placed" : "Payment not finished", noindex: true });
}
