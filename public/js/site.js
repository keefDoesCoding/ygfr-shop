// Storefront behaviour: bag (saved in this browser), drawer, product gallery, checkout.
document.documentElement.classList.add("js");

const KEY = "ygfr-bag-v1";
const money = new Intl.NumberFormat("en-NZ", { style: "currency", currency: "NZD" });
const fmt = (c) => money.format((c || 0) / 100);
const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const bag = {
  read() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  },
  write(items) {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* private mode: bag lasts for this page only */
    }
    memory = items;
    updateCount();
  },
  items() {
    return memory;
  },
};
let memory = bag.read();
let lastCount = memory.reduce((total, item) => total + item.qty, 0);
let linePulse = null;
let addOpening = false;

function updateCount() {
  const n = memory.reduce((a, i) => a + i.qty, 0);
  document.querySelectorAll("[data-bag-count]").forEach((el) => {
    el.textContent = String(n);
    el.hidden = n === 0;
    if (n > lastCount) {
      el.classList.remove("is-pulse");
      void el.offsetWidth;
      el.classList.add("is-pulse");
    }
  });
  lastCount = n;
  document.querySelectorAll("[data-open-bag]").forEach((b) => b.setAttribute("aria-label", n ? `Open bag, ${n} ${n === 1 ? "item" : "items"}` : "Open bag"));
}

function addItem(product, size) {
  const items = bag.items().slice();
  const found = items.find((i) => i.id === product.id && i.size === size);
  if (found) found.qty = Math.min(found.qty + 1, 10);
  else items.push({ id: product.id, size, qty: 1, title: product.title, price: product.price, image: product.image, slug: product.slug });
  bag.write(items);
}

function markLinePulse(item, kind) {
  linePulse = { id: item.id, size: item.size, kind, at: Date.now() };
}

// ---------- Drawer ----------
const drawer = document.getElementById("bag");
const linesEl = drawer?.querySelector("[data-bag-lines]");
const footEl = drawer?.querySelector("[data-bag-foot]");
const errorEl = drawer?.querySelector("[data-bag-error]");
let lastServer = null;

function openBag() {
  if (!drawer || drawer.open) return;
  drawer.showModal();
  render();
  refresh();
}
function closeBag() {
  if (!drawer?.open) return;
  const reduce = prefersReducedMotion();
  if (reduce) return drawer.close();
  drawer.classList.add("is-closing");
  setTimeout(() => {
    drawer.classList.remove("is-closing");
    drawer.close();
  }, 250);
}

function render() {
  if (!linesEl) return;
  const items = bag.items();
  linesEl.replaceChildren();
  errorEl.hidden = true;
  if (!items.length) {
    linesEl.append(document.getElementById("tpl-bag-empty").content.cloneNode(true));
    footEl.hidden = true;
    return;
  }
  const serverLines = lastServer?.lines || [];
  let subtotal = 0;
  let blocked = false;
  items.forEach((item, index) => {
    const live = serverLines.find((l) => l.id === item.id && l.size === item.size);
    const frag = document.getElementById("tpl-bag-line").content.cloneNode(true);
    const row = frag.querySelector(".line");
    const activePulse = linePulse && linePulse.id === item.id && linePulse.size === item.size
      ? Date.now() - linePulse.at
      : Infinity;
    if (activePulse < 1300) {
      row.classList.add(linePulse.kind === "add" ? "line--added" : "line--bumped");
      if (linePulse.kind === "add") row.style.setProperty("--pulse-age", `-${activePulse}ms`);
    }
    const price = live?.price ?? item.price;
    frag.querySelectorAll("[data-link]").forEach((a) => (a.href = `/p/${item.slug}`));
    const img = frag.querySelector("img");
    img.src = live?.image || item.image;
    img.alt = item.title;
    frag.querySelector("[data-title]").textContent = live?.title || item.title;
    frag.querySelector("[data-meta]").textContent = `Size ${item.size}, ${fmt(price)} each`;
    frag.querySelector("[data-qty]").textContent = String(item.qty);
    frag.querySelector("[data-price]").textContent = fmt(price * item.qty);
    const warn = frag.querySelector("[data-warn]");
    if (live?.warn) {
      warn.textContent = live.warn;
      warn.hidden = false;
      row.classList.add("line--bad");
      blocked = true;
    } else {
      subtotal += price * item.qty;
    }
    const max = live ? Math.max(1, Math.min(10, live.available || 1)) : 10;
    const dec = frag.querySelector("[data-dec]");
    const inc = frag.querySelector("[data-inc]");
    dec.disabled = item.qty <= 1;
    inc.disabled = item.qty >= max;
    dec.addEventListener("click", () => setQty(index, item.qty - 1));
    inc.addEventListener("click", () => setQty(index, item.qty + 1));
    frag.querySelector("[data-remove]").addEventListener("click", () => {
      if (linePulse?.id === item.id && linePulse.size === item.size) linePulse = null;
      const next = bag.items().filter((_, i) => i !== index);
      bag.write(next);
      render();
      if (next.length) refresh();
    });
    linesEl.append(frag);
  });
  footEl.hidden = false;
  drawer.querySelector("[data-bag-subtotal]").textContent = fmt(subtotal);
  const note = drawer.querySelector("[data-bag-shipnote]");
  if (lastServer) {
    const { shipping, freeOver } = lastServer;
    note.textContent =
      shipping === 0 && subtotal > 0
        ? "Free NZ shipping on this order."
        : freeOver && subtotal < freeOver
          ? `${fmt(shipping)} NZ shipping. Spend ${fmt(freeOver - subtotal)} more for free shipping.`
          : `${fmt(shipping)} NZ shipping, added at checkout.`;
  } else note.textContent = "Shipping is added at checkout.";
  const btn = drawer.querySelector("[data-checkout]");
  btn.disabled = blocked;
  if (blocked) showError("Remove or change the items marked above to check out.");
}

function setQty(index, qty) {
  const items = bag.items().slice();
  items[index] = { ...items[index], qty: Math.max(1, Math.min(10, qty)) };
  markLinePulse(items[index], "qty");
  bag.write(items);
  render();
  refresh();
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = false;
}

let refreshToken = 0;
async function refresh() {
  const items = bag.items();
  if (!items.length) return;
  const token = ++refreshToken;
  try {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items: items.map(({ id, size, qty }) => ({ id, size, qty })) }),
    });
    const data = await res.json();
    if (token !== refreshToken || !res.ok) return;
    lastServer = data;
    // Keep saved titles/prices in sync with the shop and drop products that were deleted.
    const next = bag
      .items()
      .map((i) => {
        const l = data.lines.find((x) => x.id === i.id && x.size === i.size);
        return l && !l.gone ? { ...i, title: l.title, price: l.price, image: l.image, slug: l.slug } : l?.gone ? null : i;
      })
      .filter(Boolean);
    if (next.length !== bag.items().length) bag.write(next);
    else bag.write(next);
    render();
  } catch {
    /* offline: keep showing the saved bag */
  }
}

async function checkout(btn) {
  btn.setAttribute("aria-busy", "true");
  const label = btn.innerHTML;
  btn.textContent = "Opening secure checkout…";
  errorEl.hidden = true;
  try {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items: bag.items().map(({ id, size, qty }) => ({ id, size, qty })) }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) {
      window.location.assign(data.url);
      return;
    }
    if (data.lines) {
      lastServer = { ...(lastServer || {}), lines: data.lines };
      render();
    }
    showError(data.error || "We couldn't start checkout. Please try again.");
  } catch {
    showError("You seem to be offline. Check your connection and try again.");
  }
  btn.removeAttribute("aria-busy");
  btn.innerHTML = label;
}

if (drawer) {
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-bag]")) openBag();
    if (e.target.closest("[data-close-bag]")) closeBag();
    const co = e.target.closest("[data-checkout]");
    if (co && !co.disabled) checkout(co);
  });
  drawer.addEventListener("click", (e) => {
    if (e.target === drawer) closeBag(); // backdrop click
  });
  drawer.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeBag();
  });
}

// ---------- Add to bag ----------
document.querySelectorAll("[data-add-to-bag]").forEach((form) => {
  const product = JSON.parse(form.dataset.addToBag);
  const err = form.querySelector("[data-buy-error]");
  const fieldset = form.querySelector(".sizes");
  const addButton = form.querySelector("[data-add-button]");
  let addButtonTimer = 0;
  form.addEventListener("change", () => {
    err.hidden = true;
    fieldset?.removeAttribute("data-invalid");
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (addOpening) return;
    const chosen = form.querySelector('input[name="size"]:checked');
    if (!chosen) {
      err.textContent = "Pick a size first.";
      err.hidden = false;
      fieldset?.setAttribute("data-invalid", "");
      form.querySelector('input[name="size"]:not(:disabled)')?.focus();
      return;
    }
    const inBag = bag.items().find((i) => i.id === product.id && i.size === chosen.value);
    if (inBag && inBag.qty >= Number(chosen.dataset.stock)) {
      err.textContent = `You already have all ${chosen.dataset.stock} in your bag.`;
      err.hidden = false;
      openBag();
      return;
    }
    markLinePulse({ id: product.id, size: chosen.value }, inBag ? "qty" : "add");
    addItem(product, chosen.value);
    if (addButton) {
      addButton.classList.add("swap-on");
      addButton.setAttribute("aria-label", "Added to Bag");
      window.clearTimeout(addButtonTimer);
      addButtonTimer = window.setTimeout(() => {
        addButton.classList.remove("swap-on");
        addButton.setAttribute("aria-label", "Add to Bag");
      }, 2400);
    }
    if (prefersReducedMotion()) {
      openBag();
    } else {
      addOpening = true;
      window.setTimeout(() => {
        addOpening = false;
        openBag();
      }, 320);
    }
  });
});

// ---------- Product gallery ----------
document.querySelectorAll("[data-gallery]").forEach((g) => {
  const track = g.querySelector(".pdp__main");
  if (!track) return;
  const thumbs = [...g.querySelectorAll("[data-goto]")];
  const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);
  const rubber = (over, width) => Math.sign(over) * width * (1 - 1 / (Math.abs(over) * 0.55 / width + 1));
  const setElastic = (offset) => track.style.setProperty("--elastic-offset", `${offset}px`);
  let drag = null;
  let wheelOver = 0;
  let wheelTimer = 0;
  let settleTimer = 0;

  function settle() {
    window.clearTimeout(settleTimer);
    track.classList.remove("is-dragging", "is-elastic");
    track.classList.add("is-settling");
    setElastic(0);
    settleTimer = window.setTimeout(() => track.classList.remove("is-settling"), 450);
  }

  thumbs.forEach((t) =>
    t.addEventListener("click", () => {
      const i = Number(t.dataset.goto);
      window.clearTimeout(wheelTimer);
      wheelOver = 0;
      settle();
      track.scrollTo({ left: track.clientWidth * i, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    })
  );
  track.addEventListener(
    "scroll",
    () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      thumbs.forEach((t, j) => (j === i ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current")));
    },
    { passive: true }
  );

  track.addEventListener("pointerdown", (event) => {
    if (prefersReducedMotion() || event.pointerType === "touch" || event.button !== 0 || event.isPrimary === false || maxScroll() <= 0) return;
    window.clearTimeout(wheelTimer);
    window.clearTimeout(settleTimer);
    wheelOver = 0;
    track.classList.remove("is-elastic", "is-settling");
    setElastic(0);
    const index = Math.round(track.scrollLeft / track.clientWidth);
    drag = { x: event.clientX, left: track.scrollLeft, index, delta: 0 };
    track.classList.add("is-dragging");
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const delta = event.clientX - drag.x;
    drag.delta = delta;
    const wanted = drag.left - delta;
    const left = Math.max(0, Math.min(maxScroll(), wanted));
    track.scrollLeft = left;
    const over = left - wanted;
    setElastic(over ? rubber(over, track.clientWidth) : 0);
  });
  const finishDrag = () => {
    if (!drag) return;
    const { delta, index } = drag;
    drag = null;
    const direction = Math.abs(delta) > 48 ? Math.sign(delta) : 0;
    const next = Math.max(0, Math.min(Math.round(maxScroll() / track.clientWidth), index - direction));
    settle();
    track.scrollTo({ left: track.clientWidth * next, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };
  track.addEventListener("pointerup", finishDrag);
  track.addEventListener("pointercancel", finishDrag);
  track.addEventListener("lostpointercapture", finishDrag);
  track.addEventListener("wheel", (event) => {
    if (prefersReducedMotion() || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    const max = maxScroll();
    const edge = max === 0 ? Math.sign(wheelOver) : Math.sign(wheelOver) || (track.scrollLeft <= 0 ? 1 : track.scrollLeft >= max ? -1 : 0);
    if (!edge) return;
    const next = wheelOver - event.deltaX;
    if (next * edge <= 0) {
      wheelOver = 0;
      window.clearTimeout(wheelTimer);
      settle();
      return;
    }
    event.preventDefault();
    wheelOver = next;
    window.clearTimeout(settleTimer);
    track.classList.remove("is-settling");
    track.classList.add("is-elastic");
    setElastic(rubber(wheelOver, track.clientWidth));
    window.clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => {
      wheelOver = 0;
      settle();
    }, 140);
  }, { passive: false });
});

// ---------- Sort auto-submit ----------
document.querySelectorAll("[data-autosubmit] select").forEach((s) => s.addEventListener("change", () => s.form.submit()));

// ---------- Reveal on scroll ----------
const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && reveals.length) {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      }),
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );
  reveals.forEach((el, i) => {
    el.style.setProperty("--reveal-delay", `${(i % 4) * 60}ms`);
    io.observe(el);
  });
} else reveals.forEach((el) => el.classList.add("is-in"));

// ---------- After checkout ----------
if (document.querySelector('[data-clear-bag="1"]')) bag.write([]);
if (new URLSearchParams(location.search).get("bag") === "open") {
  history.replaceState(null, "", location.pathname + location.search.replace(/[?&]bag=open/, "").replace(/^&/, "?"));
  openBag();
}

updateCount();
