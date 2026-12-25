const STATE_KEY = "ygfr-photo-transition";
const TRANSITION_NAME = "product-photo";
let clickedProductLink = null;
let activePhoto = null;

function productSlug(pathname) {
  return /^\/p\/([^/]+)\/?$/.exec(pathname)?.[1] || null;
}

function relativeUrl(url) {
  return `${url.pathname}${url.search}${url.hash}`;
}

function readState() {
  try {
    return JSON.parse(sessionStorage.getItem(STATE_KEY) || "null");
  } catch {
    return null;
  }
}

function writeState(value) {
  try {
    sessionStorage.setItem(STATE_KEY, JSON.stringify(value));
  } catch {
    // View transitions are optional when session storage is unavailable.
  }
}

function photoForLink(link, slug) {
  if (link.matches(".hero__frame")) return link;
  const photo = link.querySelector(".card__media, .hero__frame");
  if (photo) return photo;
  const work = link.closest(".hero__work");
  if (!work) return null;
  const workPhoto = work.querySelector(".hero__frame");
  const workLink = workPhoto?.closest("a[href]");
  return workLink && productSlug(new URL(workLink.href, location.href).pathname) === slug ? workPhoto : null;
}

function findPhoto(slug) {
  for (const link of document.querySelectorAll('a[href^="/p/"]')) {
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && productSlug(url.pathname) === slug) {
      const photo = photoForLink(link, slug);
      if (photo) return photo;
    }
  }
  return null;
}

function setPhoto(photo, viewTransition, onFinish = null) {
  if (!photo || !viewTransition) return;
  if (activePhoto) activePhoto.style.viewTransitionName = "";
  activePhoto = photo;
  activePhoto.style.viewTransitionName = TRANSITION_NAME;
  const clear = () => {
    if (activePhoto === photo) {
      photo.style.viewTransitionName = "";
      activePhoto = null;
    }
    onFinish?.();
  };
  viewTransition.finished.then(clear, clear);
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest("a[href]");
  if (!link || link.target && link.target !== "_self" || link.hasAttribute("download")) return;
  const url = new URL(link.href, location.href);
  const slug = url.origin === location.origin ? productSlug(url.pathname) : null;
  clickedProductLink = slug ? { href: url.href, slug, photo: photoForLink(link, slug) } : null;
});

window.addEventListener("pageswap", (event) => {
  const state = readState();
  const destination = event.activation?.entry?.url || clickedProductLink?.href;
  const destinationUrl = destination ? new URL(destination, location.href) : null;
  const destinationSlug = destinationUrl && destinationUrl.origin === location.origin ? productSlug(destinationUrl.pathname) : null;
  const currentSlug = productSlug(location.pathname);
  let photo = null;

  if (destinationSlug && clickedProductLink?.slug === destinationSlug) {
    photo = clickedProductLink.photo?.isConnected ? clickedProductLink.photo : findPhoto(destinationSlug);
    if (photo) {
      writeState({
        slug: destinationSlug,
        origin: relativeUrl(new URL(location.href)),
        mode: "forward",
      });
    }
  } else if (
    destinationSlug &&
    state?.slug === destinationSlug &&
    (state.mode === "ready" || state.mode === "back") &&
    relativeUrl(new URL(location.href)) === state.origin
  ) {
    photo = findPhoto(destinationSlug);
    writeState({ ...state, mode: "forward" });
  } else if (
    currentSlug &&
    state?.slug === currentSlug &&
    destinationUrl &&
    relativeUrl(destinationUrl) === state.origin
  ) {
    photo = document.querySelector(".pdp__frame");
    writeState({ ...state, mode: "back" });
  }

  setPhoto(photo, event.viewTransition);
  clickedProductLink = null;
});

window.addEventListener("pagereveal", (event) => {
  if (!event.viewTransition) return;
  const state = readState();
  const currentSlug = productSlug(location.pathname);
  if (currentSlug && state?.slug === currentSlug) {
    setPhoto(document.querySelector(".pdp__frame"), event.viewTransition);
  } else if (state?.mode === "back" && state.origin === relativeUrl(new URL(location.href))) {
    setPhoto(findPhoto(state.slug), event.viewTransition, () => {
      const current = readState();
      if (current?.slug === state.slug) writeState({ ...current, mode: "ready" });
    });
  }
});
