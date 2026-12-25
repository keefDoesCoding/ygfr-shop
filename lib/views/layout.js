import { html, raw, money, categoryLabel } from "../util.js";
import { icon } from "../icons.js";
import { imageUrl, totalStock, DEFAULT_CATEGORIES } from "../db.js";

export const BRAND = "Your Girls Favourite Resellers";

export function page({ title, description, body, settings, categories = DEFAULT_CATEGORIES, path = "/", ogImage = "/img/og.jpg", noindex = false, bodyClass = "" }) {
  const fullTitle = title ? `${title} | ${BRAND}` : `${BRAND} | Streetwear tees, bags and art`;
  const desc = description || "Streetwear tees, bags and art from Your Girls Favourite Resellers. Shop online with secure card checkout.";
  return html`<!doctype html>
<html lang="en-NZ">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${fullTitle}</title>
<meta name="description" content="${desc}">
${noindex ? raw('<meta name="robots" content="noindex">') : ""}
<meta name="theme-color" content="#ffffff">
<meta property="og:title" content="${fullTitle}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${ogImage}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/icon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="/img/icon-180.png">
<link rel="preload" href="/fonts/host-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="expect" href="#bag" blocking="render">
<link rel="stylesheet" href="/css/site.css?v=8">
<style>
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
  :view-transition-group(product-photo) { animation-duration: 0.55s; }
}
</style>
<script src="/js/transitions.js?v=6"></script>
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Skip to content</a>
${settings?.announcement ? announcement(settings.announcement) : ""}
${header(path, categories)}
<main id="main">${body}</main>
${footer(settings, categories)}
${bagDrawer()}
<script type="module" src="/js/site.js?v=6"></script>
</body>
</html>`;
}

function announcement(text) {
  return html`<p class="announce" role="note">${raw(icon("star", { size: 14 }))}<span>${text}</span></p>`;
}

export function wordmarkText(tag = "span", cls = "") {
  return raw(`<${tag} class="wordmark ${cls}" translate="no">Your Girls Favourite Resellers</${tag}>`);
}

export function brandMark(lazy = false) {
  return html`<span class="brand__mark-wrap">
    <img class="brand__mark" src="/img/icon-180.png" alt="" width="32" height="32" ${lazy ? raw('loading="lazy"') : ""}>
    <span class="brand__home-icon">${raw(icon("house", { size: 20 }))}</span>
  </span>`;
}

function header(path, categories) {
  const current = (href) => (path === href ? raw('aria-current="page"') : "");
  const link = (href, label, cls = "") => html`<a href="${href}" class="nav__link ${cls}" ${current(href)}>${label}</a>`;
  return html`<header class="site-header">
  <div class="site-header__bar">
    <a href="/" class="brand" aria-label="Your Girls Favourite Resellers, home">
      ${brandMark()}
      ${wordmarkText("span", "brand__name")}
    </a>
    <nav class="nav" aria-label="Main">
      ${link("/shop", "Shop All", "nav__link--all")}
      ${categories.filter((c) => c.showInNav).map((c) => link(`/shop?category=${c.slug}`, c.label))}
      ${link("/help", "Help")}
    </nav>
    <div class="site-header__actions">
      <button class="bag-btn" type="button" data-open-bag aria-label="Open bag">
        ${raw(icon("tote-simple", { size: 22 }))}<span class="bag-btn__label">Bag</span>
        <span class="bag-btn__count num" data-bag-count hidden>0</span>
      </button>
      <a class="btn btn--primary btn--sm site-header__cta" href="/shop" ${current("/shop")}>Shop All</a>
    </div>
  </div>
</header>`;
}

function footer(settings = {}, categories = DEFAULT_CATEGORIES) {
  const handle = (v) => String(v || "").replace(/^@/, "");
  const socials = [];
  if (settings.instagram)
    socials.push(html`<a class="icon-btn icon-btn--soft" href="https://instagram.com/${handle(settings.instagram)}" aria-label="Instagram">${raw(icon("instagram-logo", { size: 22 }))}</a>`);
  if (settings.tiktok)
    socials.push(html`<a class="icon-btn icon-btn--soft" href="https://www.tiktok.com/@${handle(settings.tiktok)}" aria-label="TikTok">${raw(icon("tiktok-logo", { size: 22 }))}</a>`);
  if (settings.contactEmail)
    socials.push(html`<a class="icon-btn icon-btn--soft" href="mailto:${settings.contactEmail}" aria-label="Email ${settings.contactEmail}">${raw(icon("envelope-simple", { size: 22 }))}</a>`);
  const col = (title, links) => html`<div class="site-footer__col">
      <h2 class="site-footer__heading">${title}</h2>
      <ul role="list">${links.map(([href, label]) => html`<li><a href="${href}">${label}</a></li>`)}</ul>
    </div>`;
    const categoryLinks = categories.filter((c) => c.showInNav).map((c) => [`/shop?category=${c.slug}`, c.label]);
  return html`<footer class="site-footer">
  <div class="container site-footer__grid">
    <div class="site-footer__brand">
      <a href="/" class="brand" aria-label="Your Girls Favourite Resellers, home">
        ${brandMark(true)}
        ${wordmarkText("span", "brand__name")}
      </a>
      ${settings.footerNote ? html`<p class="site-footer__note">${settings.footerNote}</p>` : ""}
      ${socials.length ? html`<div class="site-footer__social">${socials}</div>` : ""}
    </div>
    <nav class="site-footer__cols" aria-label="Footer">
      ${col("Shop", [["/shop", "Shop All"], ["/shop?sort=price-asc", "Lowest Price First"], ["/shop?sort=price-desc", "Highest Price First"]])}
      ${categoryLinks.length ? col("Categories", categoryLinks) : ""}
      ${col("Help", [["/help#shipping", "Shipping"], ["/help#returns", "Returns"], ["/help#payments", "Payments"], ["/help#contact", "Contact"]])}
    </nav>
  </div>
  <div class="container site-footer__base">
    <p>&copy; ${new Date().getFullYear()} Your Girls Favourite Resellers</p>
    <p>Prices in NZD. Secure card payments by Stripe.</p>
  </div>
</footer>`;
}

function bagDrawer() {
  return html`<dialog class="drawer" id="bag" aria-labelledby="bag-title">
  <div class="drawer__panel">
    <div class="drawer__head">
      <h2 id="bag-title" class="drawer__title">Your Bag</h2>
      <button class="icon-btn icon-btn--soft" type="button" data-close-bag aria-label="Close bag">${raw(icon("x", { size: 20 }))}</button>
    </div>
    <div class="drawer__body" data-bag-lines aria-live="polite"></div>
    <div class="drawer__foot" data-bag-foot hidden>
      <div class="drawer__row"><span>Subtotal</span><span class="num" data-bag-subtotal></span></div>
      <p class="muted small" data-bag-shipnote></p>
      <p class="form-error" data-bag-error role="alert" hidden></p>
      <button class="btn btn--primary btn--block" type="button" data-checkout>Checkout ${raw(icon("lock-simple", { size: 18 }))}</button>
    </div>
  </div>
</dialog>
<template id="tpl-bag-line">
  <div class="line">
    <a class="line__img" data-link><img alt="" width="96" height="96"></a>
    <div class="line__info">
      <a class="line__title" data-link data-title></a>
      <p class="muted small" data-meta></p>
      <p class="line__warn small" data-warn hidden></p>
      <div class="qty">
        <button type="button" class="qty__btn" data-dec aria-label="Decrease quantity">${raw(icon("minus", { size: 16 }))}</button>
        <span class="qty__val num" data-qty></span>
        <button type="button" class="qty__btn" data-inc aria-label="Increase quantity">${raw(icon("plus", { size: 16 }))}</button>
      </div>
    </div>
    <div class="line__end">
      <span class="num" data-price></span>
      <button type="button" class="link-btn small" data-remove>Remove</button>
    </div>
  </div>
</template>
<template id="tpl-bag-empty">
  <div class="empty">
    <span class="empty__icon">${raw(icon("tote-simple", { size: 36 }))}</span>
    <p>Your bag is empty.</p>
    <a class="btn btn--primary" href="/shop">Shop All</a>
  </div>
</template>`;
}

export function productCard(p, { priority = false, categories = DEFAULT_CATEGORIES } = {}) {
  const stock = totalStock(p);
  const [first, second] = p.images;
  const note = stock === 0 ? html`<span class="card__sold">Sold out</span>` : stock === 1 ? html`<span class="card__low">Last one</span>` : "";
  return html`<article class="card reveal">
  <a href="/p/${p.slug}" class="card__link">
    <div class="card__media ${second ? "card__media--swap" : ""}">
      <img src="${imageUrl(first)}" alt="${p.title}" width="600" height="600" ${priority ? raw('fetchpriority="high"') : raw('loading="lazy"')}>
      ${second ? html`<img src="${imageUrl(second)}" alt="" width="600" height="600" loading="lazy" class="card__alt">` : ""}
    </div>
    <div class="card__body">
      <h3 class="card__title">${p.title}</h3>
      <p class="card__meta">${categoryLabel(p.category, categories)}${p.condition && p.condition !== "New" ? `, ${p.condition.toLowerCase()}` : ""} ${note}</p>
      <p class="card__price num">${p.compareAt && p.compareAt > p.price ? html`<s class="muted">${money(p.compareAt)}</s> ` : ""}${money(p.price)}</p>
    </div>
  </a>
</article>`;
}

export function notFound(settings, categories = DEFAULT_CATEGORIES) {
  return page({
    title: "Page not found",
    settings,
    categories,
    noindex: true,
    body: html`<section class="container narrow empty-page">
  <h1 class="display-md">Lost the plot?</h1>
  <p class="lede">We couldn't find that page. It may have sold or moved.</p>
  <a class="btn btn--primary" href="/shop">Shop All</a>
</section>`,
  });
}
