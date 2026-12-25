import { html, raw, money, CONDITIONS, categoryLabel, formatDate, escapeHtml } from "../util.js";
import { icon } from "../icons.js";
import { imageUrl, totalStock, DEFAULT_CATEGORIES } from "../db.js";
import { pickHero } from "./store.js";
import { brandMark } from "./layout.js";

function shell({ title, body, active = "", flash = "" }) {
  const tab = (href, label, key) => html`<a href="${href}" class="admin-nav__link" ${active === key ? raw('aria-current="page"') : ""}>${label}</a>`;
  return html`<!doctype html>
<html lang="en-NZ">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#ffffff">
<title>${title} | Admin</title>
<link rel="icon" href="/img/icon-32.png" sizes="32x32">
<link rel="stylesheet" href="/css/site.css?v=8">
</head>
<body class="admin">
<a class="skip" href="#main">Skip to content</a>
<header class="admin-header">
  <div class="container admin-header__inner">
    <a class="brand" href="/admin">${brandMark()}<span class="brand__name wordmark" translate="no">Your Girls Favourite Resellers</span><span class="admin-badge">Admin</span></a>
    ${active !== "login" ? html`<nav class="admin-nav" aria-label="Admin">
      ${tab("/admin", "Products", "products")}
      ${tab("/admin/orders", "Orders", "orders")}
      ${tab("/admin/home", "Home Page", "home")}
      ${tab("/admin/categories", "Categories", "categories")}
      ${tab("/admin/settings", "Settings", "settings")}
      <a href="/" class="admin-nav__link">View Shop</a>
      <form method="post" action="/admin/logout"><button class="admin-nav__link link-btn" type="submit">Sign Out</button></form>
    </nav>` : ""}
  </div>
</header>
<main id="main" class="container admin-main">
${flash ? html`<p class="flash" role="status">${flash}</p>` : ""}
${body}
</main>
<script type="module" src="/js/admin.js?v=4"></script>
</body>
</html>`;
}

export function setupNeeded({ missing }) {
  return shell({
    title: "Setup needed",
    active: "login",
    body: html`<section class="admin-card narrow">
  <h1 class="admin-title">Finish setup</h1>
  <p>Add these environment variables in Vercel (Project Settings, Environment Variables), then redeploy:</p>
  <ul class="setup-list">${missing.map((m) => html`<li><code>${m.name}</code> ${m.help}</li>`)}</ul>
</section>`,
  });
}

export function loginPage({ error = "" } = {}) {
  return shell({
    title: "Sign in",
    active: "login",
    body: html`<section class="admin-card narrow">
  <h1 class="admin-title">Sign in</h1>
  <form method="post" action="/admin/login" class="form" novalidate>
    <div class="field">
      <label for="password">Admin password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required class="input" ${error ? raw('aria-invalid="true" aria-describedby="pw-error"') : ""}>
      ${error ? html`<p id="pw-error" class="form-error">${error}</p>` : ""}
    </div>
    <button class="btn btn--primary btn--block" type="submit">Sign In</button>
  </form>
</section>`,
  });
}

export function productsList({ products, orders, flash, categories = DEFAULT_CATEGORIES }) {
  const paid = orders.filter((o) => o.status === "paid");
  const toShip = paid.filter((o) => !o.shippedAt).length;
  const revenue = paid.reduce((n, o) => n + (o.totalCents || 0), 0);
  const body = html`
<div class="admin-head">
  <h1 class="admin-title">Products</h1>
  <a class="btn btn--primary" href="/admin/products/new">${raw(icon("plus", { size: 18 }))} Add Product</a>
</div>
<div class="stats">
  <a class="stat" href="/admin/orders"><span class="stat__num num">${toShip}</span><span class="stat__label">Orders to ship</span></a>
  <div class="stat"><span class="stat__num num">${paid.length}</span><span class="stat__label">Paid orders</span></div>
  <div class="stat"><span class="stat__num num">${money(revenue)}</span><span class="stat__label">Total sales</span></div>
  <div class="stat"><span class="stat__num num">${products.filter((p) => p.status === "active").length}</span><span class="stat__label">Live products</span></div>
</div>
${products.length ? html`<ul class="plist">
  ${products.map((p) => {
    const stock = totalStock(p);
    return html`<li class="plist__row">
      <img src="${imageUrl(p.images[0])}" alt="" width="64" height="64">
      <div class="plist__main">
        <a class="plist__title" href="/admin/products/${p.id}">${p.title}</a>
        <p class="muted small">${categoryLabel(p.category, categories)}, ${p.sizes.map((s) => `${s.label}: ${s.stock}`).join(", ")}</p>
      </div>
      <span class="num">${money(p.price)}</span>
      <span class="status ${p.status === "draft" ? "status--draft" : stock === 0 ? "status--out" : "status--live"}">${p.status === "draft" ? "Draft" : stock === 0 ? "Sold out" : "Live"}</span>
      <a class="btn btn--ghost btn--sm" href="/admin/products/${p.id}">${raw(icon("pencil-simple", { size: 16 }))} Edit</a>
    </li>`;
  })}
</ul>` : html`<div class="empty"><span class="empty__icon">${raw(icon("package", { size: 36 }))}</span><p>No products yet. Add your first one.</p></div>`}`;
  return shell({ title: "Products", body, active: "products", flash });
}

export function productForm({ product, error = "", categories = DEFAULT_CATEGORIES }) {
  const p = product || { title: "", brand: "", category: "tees", condition: "Pre-loved, like new", price: 0, compareAt: null, description: "", images: [], sizes: [{ label: "One size", stock: 1 }], status: "active", featured: false };
  const isNew = !product?.id;
  const cents = (c) => (c ? (c / 100).toFixed(2) : "");
  const body = html`
<div class="admin-head">
  <h1 class="admin-title">${isNew ? "Add Product" : "Edit Product"}</h1>
  ${!isNew ? html`<a class="text-link" href="/p/${p.slug}" target="_blank" rel="noopener">View in shop ${raw(icon("arrow-right", { size: 16 }))}</a>` : ""}
</div>
${error ? html`<p class="form-error form-error--box" role="alert">${error}</p>` : ""}
<form method="post" action="${isNew ? "/admin/products/new" : `/admin/products/${p.id}`}" class="form pform" data-product-form data-admin-form>
  <section class="admin-card">
    <h2 class="admin-subtitle">Photos</h2>
    <p class="muted small">Square photos look best. The first photo is the cover. Images are resized in your browser before upload.</p>
    ${uploader({ name: "images", images: p.images, max: 8 })}
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">Details</h2>
    <div class="field">
      <label for="title">Title</label>
      <input id="title" name="title" class="input" required maxlength="120" value="${p.title}" autocomplete="off" placeholder="Vintage Nike Tee, Washed Black…">
    </div>
    <div class="field-row">
      <div class="field">
        <label for="brand">Brand</label>
        <input id="brand" name="brand" class="input" maxlength="60" value="${p.brand}" autocomplete="off" placeholder="Nike…">
      </div>
      <div class="field">
        <label for="category">Category</label>
        <select id="category" name="category" class="select">
          <option value="" ${!categories.some((c) => c.slug === p.category) ? "selected" : ""}>Uncategorized</option>
          ${categories.map((c) => html`<option value="${c.slug}" ${p.category === c.slug ? "selected" : ""}>${c.label}</option>`)}
        </select>
      </div>
      <div class="field">
        <label for="condition">Condition</label>
        <select id="condition" name="condition" class="select">
          ${CONDITIONS.map((c) => html`<option ${p.condition === c ? "selected" : ""}>${c}</option>`)}
        </select>
      </div>
    </div>
    <div class="field">
      <label for="description">Description</label>
      <textarea id="description" name="description" class="input" rows="6" maxlength="4000" placeholder="Fit, measurements, flaws, how it was worn…">${p.description}</textarea>
      <p class="muted small">Leave a blank line between paragraphs.</p>
    </div>
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">Price</h2>
    <div class="field-row">
      <div class="field">
        <label for="price">Price (NZD)</label>
        <input id="price" name="price" class="input num" inputmode="decimal" required value="${cents(p.price)}" autocomplete="off" placeholder="45.00">
      </div>
      <div class="field">
        <label for="compareAt">Was price (optional)</label>
        <input id="compareAt" name="compareAt" class="input num" inputmode="decimal" value="${cents(p.compareAt)}" autocomplete="off" placeholder="60.00">
        <p class="muted small">Shows the old price crossed out.</p>
      </div>
    </div>
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">Sizes and stock</h2>
    <p class="muted small">For a one-off piece, use a single size with stock 1.</p>
    <div class="size-rows" data-size-rows>
      ${p.sizes.map((s) => sizeRow(s))}
    </div>
    <div class="size-actions">
      <button type="button" class="btn btn--ghost btn--sm" data-add-size>${raw(icon("plus", { size: 16 }))} Add Size</button>
      <button type="button" class="btn btn--ghost btn--sm" data-preset="S,M,L,XL">Use S to XL</button>
      <button type="button" class="btn btn--ghost btn--sm" data-preset="One size">Use One Size</button>
    </div>
    <template id="tpl-size-row">${sizeRow({ label: "", stock: 1 })}</template>
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">Visibility</h2>
    <div class="field-row">
      <label class="check"><input type="radio" name="status" value="active" ${p.status !== "draft" ? "checked" : ""}> <span><strong>Live</strong> Visible in the shop</span></label>
      <label class="check"><input type="radio" name="status" value="draft" ${p.status === "draft" ? "checked" : ""}> <span><strong>Draft</strong> Hidden from customers</span></label>
    </div>
  </section>

  <div class="form-actions">
    <button class="btn btn--primary btn--lg" type="submit" data-save>${isNew ? "Add Product" : "Save Changes"}</button>
    <a class="btn btn--ghost btn--lg" href="/admin">Cancel</a>
    ${!isNew ? html`<button class="btn btn--danger btn--lg form-actions__end" type="button" data-open-dialog="delete-dialog">${raw(icon("trash", { size: 18 }))} Delete</button>` : ""}
  </div>
</form>
${!isNew ? html`<dialog class="modal" id="delete-dialog" aria-labelledby="delete-title">
  <form method="post" action="/admin/products/${p.id}/delete" class="modal__panel">
    <h2 id="delete-title" class="admin-subtitle">Delete this product?</h2>
    <p>${p.title} and its photos will be removed. Past orders keep their details.</p>
    <div class="form-actions">
      <button class="btn btn--danger" type="submit">Delete Product</button>
      <button class="btn btn--ghost" type="button" data-close-dialog>Keep It</button>
    </div>
  </form>
</dialog>` : ""}`;
  return shell({ title: isNew ? "Add Product" : `Edit ${p.title}`, body, active: "products" });
}

function uploader({ name, images, max, plain = false }) {
  return html`<div class="uploader-wrap" data-uploader data-max="${max}">
    <input type="hidden" name="${name}" value="${images.join(",")}" data-images-input>
    <ul class="uploader ${plain ? "uploader--plain" : ""}" data-images-list>
      ${images.map((img) => html`<li class="uploader__item" data-ref="${img}">
        <img src="${imageUrl(img)}" alt="" width="140" height="140">
        <div class="uploader__tools">
          <button type="button" class="icon-btn icon-btn--soft icon-btn--sm" data-move="-1" aria-label="Move photo earlier">${raw(icon("arrow-left", { size: 16 }))}</button>
          <button type="button" class="icon-btn icon-btn--soft icon-btn--sm" data-move="1" aria-label="Move photo later">${raw(icon("arrow-right", { size: 16 }))}</button>
          <button type="button" class="icon-btn icon-btn--soft icon-btn--sm" data-remove-image aria-label="Remove photo">${raw(icon("trash", { size: 16 }))}</button>
        </div>
      </li>`)}
    </ul>
    <label class="dropzone" data-dropzone>
      ${raw(icon("upload-simple", { size: 28 }))}
      <span><strong>Add photos</strong> or drop them here</span>
      <span class="muted small">JPG, PNG, WebP or HEIC, up to ${max} photos</span>
      <input type="file" accept="image/*" multiple class="sr-only" data-file-input aria-label="Add photos">
    </label>
    <p class="small" data-upload-status aria-live="polite"></p>
  </div>`;
}

function sizeRow(s) {
  return html`<div class="size-row">
  <div class="field"><label class="sr-only">Size label</label><input name="sizeLabel[]" class="input" value="${s.label}" placeholder="M…" maxlength="24" autocomplete="off" aria-label="Size label"></div>
  <div class="field"><label class="sr-only">Stock</label><input name="sizeStock[]" class="input num" type="number" min="0" step="1" value="${s.stock}" inputmode="numeric" aria-label="Stock"></div>
  <button type="button" class="icon-btn icon-btn--soft" data-remove-size aria-label="Remove size">${raw(icon("x", { size: 18 }))}</button>
</div>`;
}

export function ordersPage({ orders, flash }) {
  const list = orders.filter((o) => o.status === "paid");
  const body = html`
<div class="admin-head"><h1 class="admin-title">Orders</h1></div>
${list.length ? html`<ul class="olist">
  ${list.map((o) => {
    const a = o.shipping?.address || {};
    return html`<li class="admin-card order">
      <div class="order__head">
        <div>
          <p class="order__who"><strong>${o.customerName || "Customer"}</strong> <span class="muted small">${o.email || ""}</span></p>
          <p class="muted small">${formatDate(o.paidAt || o.createdAt)}, order ${o.id}</p>
        </div>
        <span class="status ${o.shippedAt ? "status--live" : "status--draft"}">${o.shippedAt ? "Shipped" : "To ship"}</span>
      </div>
      <div class="order__grid">
        <div>
          ${o.items.map((i) => html`<p>${i.title} <span class="muted">(${i.size}) &times; ${i.qty}</span> <span class="num">${money(i.price * i.qty)}</span></p>`)}
          <p class="muted">Shipping <span class="num">${money(o.shippingCents || 0)}</span></p>
          <p><strong>Total <span class="num">${money(o.totalCents || 0)}</span></strong></p>
        </div>
        <address class="order__addr">
          ${o.shipping?.name || o.customerName || ""}<br>
          ${[a.line1, a.line2, a.city, a.state, a.postal_code, a.country].filter(Boolean).join(", ")}
          ${o.phone ? html`<br>${o.phone}` : ""}
        </address>
      </div>
      <form method="post" action="/admin/orders/${o.id}/ship">
        <input type="hidden" name="shipped" value="${o.shippedAt ? "0" : "1"}">
        <button class="btn ${o.shippedAt ? "btn--ghost" : "btn--primary"} btn--sm" type="submit">${o.shippedAt ? "Mark as Not Shipped" : html`${raw(icon("check", { size: 16 }))} Mark as Shipped`}</button>
      </form>
    </li>`;
  })}
</ul>` : html`<div class="empty"><span class="empty__icon">${raw(icon("package", { size: 36 }))}</span><p>No paid orders yet. They'll show up here as soon as someone checks out.</p></div>`}`;
  return shell({ title: "Orders", body, active: "orders", flash });
}

export function settingsPage({ settings: s, flash }) {
  const cents = (c) => (c ? (c / 100).toFixed(2) : "0.00");
  const body = html`
<div class="admin-head"><h1 class="admin-title">Settings</h1></div>
<form method="post" action="/admin/settings" class="form">
  <section class="admin-card">
    <h2 class="admin-subtitle">Shipping</h2>
    <div class="field-row">
      <div class="field"><label for="shipping">NZ shipping (NZD)</label><input id="shipping" name="shipping" class="input num" inputmode="decimal" value="${cents(s.shippingCents)}" autocomplete="off"></div>
      <div class="field"><label for="freeOver">Free shipping over (NZD)</label><input id="freeOver" name="freeOver" class="input num" inputmode="decimal" value="${cents(s.freeShippingOverCents)}" autocomplete="off"><p class="muted small">Set to 0 to turn off free shipping.</p></div>
    </div>
  </section>
  <section class="admin-card">
    <h2 class="admin-subtitle">Banner, footer and contact</h2>
    <div class="field"><label for="announcement">Banner text</label><input id="announcement" name="announcement" class="input" maxlength="120" value="${s.announcement}" autocomplete="off"><p class="muted small">Shows above the menu on every page. Leave empty to hide it.</p></div>
    <div class="field"><label for="footerNote">Footer note</label><input id="footerNote" name="footerNote" class="input" maxlength="160" value="${s.footerNote}" autocomplete="off"><p class="muted small">Shows under the shop name in the footer.</p></div>
    <div class="field-row">
      <div class="field"><label for="contactEmail">Contact email</label><input id="contactEmail" name="contactEmail" type="email" class="input" value="${s.contactEmail}" autocomplete="email" spellcheck="false"></div>
      <div class="field"><label for="instagram">Instagram handle</label><input id="instagram" name="instagram" class="input" value="${s.instagram}" autocomplete="off" spellcheck="false" placeholder="yourgirlsfavourite…"></div>
      <div class="field"><label for="tiktok">TikTok handle</label><input id="tiktok" name="tiktok" class="input" value="${s.tiktok}" autocomplete="off" spellcheck="false"></div>
    </div>
  </section>
  <section class="admin-card">
    <h2 class="admin-subtitle">Policies</h2>
    <p class="notice small">${raw(icon("warning-circle", { size: 18 }))} These start as example text. Check they match how you actually ship and handle returns before you launch. Stripe also asks for a visible refund policy.</p>
    <div class="field"><label for="shippingPolicy">Shipping policy</label><textarea id="shippingPolicy" name="shippingPolicy" class="input" rows="5">${s.shippingPolicy}</textarea></div>
    <div class="field"><label for="returnsPolicy">Returns policy</label><textarea id="returnsPolicy" name="returnsPolicy" class="input" rows="5">${s.returnsPolicy}</textarea></div>
  </section>
  <div class="form-actions"><button class="btn btn--primary btn--lg" type="submit">Save Settings</button></div>
</form>`;
  return shell({ title: "Settings", body, active: "settings", flash });
}

export function categoriesPage({ categories, products, flash, error = "", label = "", editCategory = null }) {
  const productCounts = new Map(categories.map((c) => [c.slug, products.filter((p) => p.category === c.slug).length]));
  const body = html`
<div class="admin-head">
  <h1 class="admin-title">Categories</h1>
  <a class="text-link" href="/" target="_blank" rel="noopener">View shop ${raw(icon("arrow-right", { size: 16 }))}</a>
</div>
<p class="muted">Add and rename product categories, then choose which ones appear in the shop navigation. Category URLs stay the same when you rename one.</p>
${error ? html`<p class="form-error form-error--box" role="alert">${error}</p>` : ""}
<section class="admin-card">
  <h2 class="admin-subtitle">Add a category</h2>
  <form method="post" action="/admin/categories/new" class="form">
    <div class="field">
      <label for="new-category-label">Category name</label>
      <input id="new-category-label" name="label" class="input" maxlength="50" required value="${label}" placeholder="Vintage">
    </div>
    <label class="check"><input type="checkbox" name="showInNav" checked> <span><strong>Show in shop navigation</strong><span class="muted small">Adds this category to the header and footer links.</span></span></label>
    <div class="form-actions"><button class="btn btn--primary" type="submit">Add Category</button></div>
  </form>
</section>
${categories.length ? html`<ul class="category-list">
  ${categories.map((c) => {
    const count = productCounts.get(c.slug) || 0;
    const dialogId = `delete-category-${c.slug}`;
    return html`<li class="admin-card category-item">
      <form method="post" action="/admin/categories/${c.slug}" class="form">
        <div>
          <h2 class="admin-subtitle">${c.label}</h2>
          <p class="muted small">${count} ${count === 1 ? "product" : "products"} · <code>/shop?category=${c.slug}</code></p>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="category-${c.slug}">Category name</label>
            <input id="category-${c.slug}" name="label" class="input" maxlength="50" required value="${editCategory?.slug === c.slug ? editCategory.label : c.label}">
          </div>
          <label class="check"><input type="checkbox" name="showInNav" ${editCategory?.slug === c.slug ? (editCategory.showInNav ? "checked" : "") : c.showInNav ? "checked" : ""}> <span><strong>Show in shop navigation</strong><span class="muted small">Appears in the header and footer links.</span></span></label>
        </div>
        <div class="form-actions">
          <button class="btn btn--primary btn--sm" type="submit">Save Category</button>
          ${count
            ? html`<span class="muted small">Move its ${count} ${count === 1 ? "product" : "products"} before deleting.</span>`
            : html`<button class="btn btn--danger btn--sm" type="button" data-open-dialog="${dialogId}">${raw(icon("trash", { size: 16 }))} Delete</button>`}
        </div>
      </form>
      ${!count ? html`<dialog class="modal" id="${dialogId}" aria-labelledby="${dialogId}-title">
        <form method="post" action="/admin/categories/${c.slug}/delete" class="modal__panel">
          <h2 id="${dialogId}-title" class="admin-subtitle">Delete ${c.label}?</h2>
          <p>Products can no longer be assigned to this category. This cannot be undone.</p>
          <div class="form-actions">
            <button class="btn btn--danger" type="submit">Delete Category</button>
            <button class="btn btn--ghost" type="button" data-close-dialog>Keep It</button>
          </div>
        </form>
      </dialog>` : ""}
    </li>`;
  })}
</ul>` : html`<div class="empty"><p>No categories yet. Add one before assigning products.</p></div>`}`;
  return shell({ title: "Categories", body, active: "categories", flash });
}

export function homeEditor({ home: h, products, settings: s, categories = DEFAULT_CATEGORIES, flash }) {
  const auto = pickHero(products, { ...h, heroLarge: "", heroSmall: "" });
  const productSelect = (id, label, selected, autoPick) => html`<div class="field">
    <label for="${id}">${label}</label>
    <select id="${id}" name="${id}" class="select">
      <option value="" ${!selected ? "selected" : ""}>Automatic${autoPick ? ` (${autoPick.title})` : ""}</option>
      ${products.map((p) => html`<option value="${p.id}" ${selected === p.id ? "selected" : ""}>${p.title}</option>`)}
    </select>
  </div>`;
  const categorySelect = (id, label, selected, { allowAuto = false } = {}) => html`<div class="field">
    <label for="${id}">${label}</label>
    <select id="${id}" name="${id}" class="select">
      ${allowAuto ? html`<option value="" ${!selected ? "selected" : ""}>Automatic (biggest range)</option>` : ""}
      ${categories.map((c) => html`<option value="${c.slug}" ${selected === c.slug ? "selected" : ""}>${c.label}</option>`)}
    </select>
  </div>`;
  const field = (id, label, value, { name = id, max = 120, area = false, hint = "", placeholder = "" } = {}) => html`<div class="field">
    <label for="${id}">${label}</label>
    ${area
      ? html`<textarea id="${id}" name="${name}" class="input" rows="3" maxlength="${max}" placeholder="${placeholder}">${value}</textarea>`
      : html`<input id="${id}" name="${name}" class="input" maxlength="${max}" value="${value}" autocomplete="off" placeholder="${placeholder}">`}
    ${hint ? html`<p class="muted small">${hint}</p>` : ""}
  </div>`;
  const rows = (n, list) => Array.from({ length: n }, (_, i) => list[i] || {});
  const ship = `${money(s.shippingCents)}${s.freeShippingOverCents ? `, free over ${money(s.freeShippingOverCents)}` : ""}`;

  const body = html`
<div class="admin-head">
  <h1 class="admin-title">Home Page</h1>
  <a class="text-link" href="/" target="_blank" rel="noopener">View home page ${raw(icon("arrow-right", { size: 16 }))}</a>
</div>
<p class="notice small">${raw(icon("warning-circle", { size: 18 }))} These start as example text. Check every line matches how you work before you launch. Product names, prices and photos come from each product, and shipping figures come from Settings (${ship}).</p>
<form method="post" action="/admin/home" class="form" data-admin-form>
  <section class="admin-card">
    <h2 class="admin-subtitle">Opening</h2>
    ${field("heroTitle", "Heading", h.heroTitle, { max: 80 })}
    ${field("heroText", "Intro", h.heroText, { max: 200, area: true })}
    ${field("heroTrust", "Line under the buttons", h.heroTrust, { max: 120 })}
    <div class="field-row">
      ${productSelect("heroLarge", "Large photo", h.heroLarge, auto.large)}
      ${productSelect("heroSmall", "Small photo", h.heroSmall, auto.small)}
    </div>
    <p class="muted small">Each photo is that product's cover photo and links to it. Change a product's photos on its edit page.</p>
    <div class="field-row">
      ${field("secondLabel", "Second button label", h.secondLabel, { max: 30 })}
      ${categorySelect("secondCategory", "Second button opens", h.secondCategory)}
    </div>
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">New In</h2>
    ${field("newInTitle", "Heading", h.newInTitle, { max: 60, hint: "Shows your 6 newest live products." })}
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">Checkout reasons</h2>
    ${field("benefitsTitle", "Heading", h.benefitsTitle, { max: 90 })}
    ${field("benefitsText", "Intro", h.benefitsText, { max: 240, area: true })}
    ${rows(3, h.reasons).map((r, i) => html`<div class="field-row">
      ${field(`reason-${i}-title`, `Reason ${i + 1}`, r.title || "", { name: "reasonTitle[]", max: 60 })}
      ${field(`reason-${i}-text`, `Reason ${i + 1} detail`, r.text || "", { name: "reasonText[]", max: 200 })}
    </div>`)}
    <p class="muted small">A shipping reason with your current rates is added automatically. Leave a reason empty to hide it.</p>
    <h3 class="admin-label">Photo strip</h3>
    <p class="muted small">Up to 3 photos shown edge to edge under the reasons. Wide or close-up shots work best.</p>
    ${uploader({ name: "stripImages", images: h.stripImages, max: 3, plain: true })}
    ${field("stripAlt", "Describe the photos", h.stripAlt, { max: 160, hint: "Read aloud by screen readers." })}
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">Social</h2>
    ${field("socialTitle", "Heading", h.socialTitle, { max: 90 })}
    ${field("socialText", "Intro", h.socialText, { max: 200 })}
    <div class="field-row">
      ${field("socialInstagram", "Instagram line", h.socialInstagram)}
      ${field("socialTiktok", "TikTok line", h.socialTiktok)}
      ${field("socialEmail", "Email line", h.socialEmail)}
    </div>
    <p class="muted small">Uses the handles and email in <a href="/admin/settings">Settings</a>${!(s.instagram || s.tiktok || s.contactEmail) ? html`. <strong>None are set yet, so this section is hidden.</strong>` : "."}</p>
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">Categories and prices</h2>
    ${field("categoriesTitle", "Heading", h.categoriesTitle, { max: 90 })}
    ${field("categoriesText", "Intro", h.categoriesText, { max: 200 })}
    ${categorySelect("featuredCategory", "Large card", h.featuredCategory, { allowAuto: true })}
    <p class="muted small">Starting prices and piece lists come from your live products.</p>
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">Questions</h2>
    ${field("faqTitle", "Heading", h.faqTitle, { max: 90 })}
    ${field("faqText", "Intro", h.faqText, { max: 200 })}
    ${rows(5, h.faqs).map((q, i) => html`<fieldset class="qa-row">
      <legend class="sr-only">Question ${i + 1}</legend>
      ${field(`faq-${i}-q`, `Question ${i + 1}`, q.q || "", { name: "faqQ[]", max: 120 })}
      ${field(`faq-${i}-a`, "Answer", q.a || "", { name: "faqA[]", max: 600, area: true })}
    </fieldset>`)}
    <p class="muted small">A question about shipping cost is answered automatically from Settings. Leave a question empty to hide it.</p>
  </section>

  <section class="admin-card">
    <h2 class="admin-subtitle">Closing panel</h2>
    ${field("closingTitle", "Closing heading", h.closingTitle, { max: 90 })}
    ${field("closingText", "Closing text", h.closingText, { max: 200 })}
  </section>

  <div class="form-actions"><button class="btn btn--primary btn--lg" type="submit" data-save>Save Home Page</button></div>
</form>`;
  return shell({ title: "Home Page", body, active: "home", flash });
}

export { escapeHtml };
