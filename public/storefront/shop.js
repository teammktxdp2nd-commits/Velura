"use strict";

const home = document.querySelector("#home");
const detail = document.querySelector("#detail");
const grid = document.querySelector("#product-grid");
const sort = document.querySelector("#sort");
const search = document.querySelector("#search");
const price = new Intl.NumberFormat(storefrontLocale, malaysia ? { style: "currency", currency: "MYR" } : {});
const money = (amount) => malaysia ? price.format(amount) : "₱" + price.format(amount);
const find = (id) => catalog.find((product) => product.id === id);
const photo = (product, color, shot) => product.localViews?.[color[0]]?.[0]?.src ?? product.marketGallery?.[0]?.src ?? "assets/" + product.id + "/" + color[0] + "/" + shot + ".webp";
const detailsUrl = (product, color) => "#product/" + product.id + (color ? "/" + color[0] : "");
const views = [
  { number: 4, label: "Front fit" },
  { number: 3, label: "Side view" },
  { number: 6, label: "Back fit" },
  { number: 1, label: "Product front" },
  { number: 2, label: "Inside the cups" },
  { number: 5, label: "Fabric detail" }
];
const activeCardColors = new Map();
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
function updatePointerMode() {
  document.documentElement.classList.toggle("fine-pointer", finePointer.matches);
}
finePointer.addEventListener("change", updatePointerMode);
updatePointerMode();
let category = "All";
let disposeProductGallery;

const photoChanges = new WeakMap();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

document.addEventListener("load", (event) => {
  const image = event.target;
  if (image instanceof HTMLImageElement && image.classList.contains("card-packshot")) {
    image.dataset.imageReady = "";
  }
}, true);

document.addEventListener("error", (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.dataset.photoFallback) return;
  const fallback = image.dataset.photoFallback;
  delete image.dataset.photoFallback;
  image.removeAttribute("srcset");
  image.src = fallback;
}, true);

function smoothImage(image, src, srcset = "", alt = image.alt, { direction = 0, duration = 280, easing = "ease-out" } = {}) {
  const key = src + "|" + srcset;
  if (photoChanges.get(image) === key) return;
  photoChanges.set(image, key);
  const apply = () => {
    if (srcset) image.srcset = srcset;
    else image.removeAttribute("srcset");
    image.src = src;
    image.alt = alt;
  };
  if (!image.getAttribute("src")) {
    apply();
    return;
  }
  const incoming = new Image();
  if (srcset) {
    incoming.sizes = image.sizes;
    incoming.srcset = srcset;
  }
  incoming.src = src;
  incoming.decode().then(() => {
    if (photoChanges.get(image) !== key || !image.isConnected) return;
    const source = image.currentSrc;
    if (!reducedMotion.matches && image.complete && source) {
      image.parentElement.querySelector("[data-outgoing-image]")?.remove();
      const outgoing = image.cloneNode(false);
      outgoing.removeAttribute("id");
      outgoing.removeAttribute("srcset");
      outgoing.removeAttribute("sizes");
      outgoing.dataset.outgoingImage = "";
      outgoing.classList.add("image-outgoing");
      outgoing.alt = "";
      outgoing.setAttribute("aria-hidden", "true");
      outgoing.src = source;
      image.after(outgoing);
      const transition = outgoing.animate(
        [{ opacity: 1, transform: "translateX(0)" }, { opacity: 0, transform: `translateX(${direction * -4}%)` }],
        { duration, easing, fill: "forwards" },
      );
      transition.finished.finally(() => outgoing.remove()).catch(() => {});
    }
    apply();
  }).catch(() => {
    if (photoChanges.get(image) === key) photoChanges.delete(image);
  });
}

function offerPriceMarkup(offer, saleFirst = false) {
  if (!Number.isFinite(offer.price)) return malaysia ? "Harga belum tersedia" : "";
  const previous = offer.comparePrice > offer.price
    ? `<del class="compare-price"><span class="visually-hidden">Regular price </span>${money(offer.comparePrice)}</del>`
    : "";
  const current = `<strong class="offer-sale-price">${money(offer.price)}</strong>`;
  return saleFirst ? current + previous : previous + current;
}


function saveBag() {
  const { lines } = readPurchaseCart();
  document.querySelector("#bag-count").textContent = lines.reduce((sum, item) => sum + item.count * (item.variantIds?.length ?? 0), 0);
  renderBag();
  translateMarketCopy(document.querySelector("#bag-contents"));
}

function swatches(product, selected, options = product.colors) {
  return options.map((color) => `
    <button type="button" class="swatch" data-color="${color[0]}"
      aria-label="${color[1]}" title="${color[1]}" aria-pressed="${color === selected}">
      <span style="--swatch:${color[2]}"></span>
    </button>`).join("");
}

function basePrice(product) {
  return product.offers[0].price ?? Infinity;
}

function displayPrice(product) {
  const starting = product.offers[0];
  if (!Number.isFinite(starting.price)) return malaysia ? "Harga belum tersedia" : "Bundle offer";
  return product.offers.length > 1 ? "From " + money(starting.price) : money(starting.price);
}

function cardUrl(product, color, mode) {
  return detailsUrl(product, color) + (mode === "bundle" ? "?bundle" : "");
}

function cardModelPhoto(product, color, pose = "alternate") {
  if (product.marketGallery) {
    const gallery = product.localViews[color[0]];
    return (gallery.find(({ label }) => label.startsWith("Dipakai dari hadapan")) ?? gallery[0]).src;
  }
  return color[0] === product.colors[0][0]
    ? "assets/studio-campaign/" + product.id + "-" + pose + (pose === "editorial" ? "-small.webp" : ".webp")
    : photo(product, color, "4-mobile");
}

function cardPackshot(product, color) {
  if (!product.localViews) return photo(product, color, "card");
  const gallery = product.localViews[color[0]];
  return (gallery.find(({ label }) => label.startsWith("Produk dari hadapan")) ?? gallery[0]).src;
}

function cardSizes(product, color) {
  if (!product.marketVariants) return product.listingSizes || product.sizes?.map((size) => size.split(" · ")[0]) || [];
  return [...new Set(product.marketVariants.filter(({ colorKey }) => colorKey === color[0]).map(({ size }) => size).filter(Boolean))];
}

function productCard(product, mode = "style", studioPose = "alternate", eager = false) {
  const color = product.colors.find((entry) => entry[0] === activeCardColors.get(product.id)) || product.colors[0];
  const offer = product.offers.at(-1);
  const href = cardUrl(product, color, mode);
  const sizes = cardSizes(product, color);
  const badge = offer.badge || (mode === "bundle" ? "Bundle" : "");
  const representative = color === product.colors[0];
  return `<article class="product-card" data-id="${product.id}" data-mode="${mode}" data-studio-pose="${studioPose}">
    <div class="product-media">
      <a class="product-image" data-card-link href="${href}" aria-label="${product.name} in ${color[1]}">
        <span class="card-image-layer card-model-layer"><img class="card-model" src="${cardModelPhoto(product, color, studioPose)}" alt="" width="520" height="${representative ? 650 : 694}" loading="${eager ? "eager" : "lazy"}"
          ${representative && !product.marketGallery ? `data-photo-fallback="assets/studio-campaign/${product.id}-front-small.webp"` : ""}></span>
        <span class="card-image-layer card-packshot-layer"><img class="card-packshot" src="${cardPackshot(product, color)}" alt="" width="400" height="534" loading="lazy"></span>
      </a>
      ${badge ? `<span class="card-promo">${badge}</span>` : ""}
      <a class="quick-buy" data-card-link href="${href}" aria-label="${malaysia ? "Lihat " : "Choose options for "}${product.name}">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">${malaysia && !Number.isFinite(product.offers[0].price) ? '<path d="M4 12h15m-6-6 6 6-6 6"/>' : '<path d="M3 4h2l2.2 11h11.5l2-7H6"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>'}</svg>
      </a>
    </div>
    <div class="card-info">
      <div class="swatches" role="group" aria-label="${product.name} colours">${swatches(product, color, product.showcaseColors)}</div>
      <ul class="card-sizes" aria-label="Available sizes" ${sizes.length ? "" : "hidden"}>${sizes.map((size) => `<li>${htmlText(size)}</li>`).join("")}</ul>
      <p class="sku">${product.code}</p>
      <h3><a data-card-link href="${href}">${product.name}</a></h3>
      <p class="card-price">${mode === "bundle" ? offerPriceMarkup(offer) : displayPrice(product)}</p>
      ${mode === "bundle" ? `<p class="card-offer">${htmlText(offer.label)}</p>` : ""}
    </div>
  </article>`;
}

function renderProducts() {
  const products = catalog.filter((product) => category === "All" || product.collection === category);
  if (sort.value === "name") products.sort((left, right) => left.name.localeCompare(right.name));
  if (sort.value === "low" || sort.value === "high") {
    const ascending = sort.value === "low";
    products.sort((left, right) => {
      const a = basePrice(left);
      const b = basePrice(right);
      if (a === b) return 0;
      if (!Number.isFinite(a)) return 1;
      if (!Number.isFinite(b)) return -1;
      return ascending ? a - b : b - a;
    });
  }
  grid.innerHTML = products.map((product) => productCard(product)).join("");
  translateMarketCopy(grid);
  document.querySelector("#product-count").textContent = products.length + (malaysia ? " gaya" : " styles");
  for (const control of document.querySelectorAll("button[data-category]")) {
    control.setAttribute("aria-pressed", control.dataset.category === category);
  }
}

function heroCampaign(totalSlides, campaign) {
  if (malaysia) {
    const featuredProducts = catalog.filter((product) => product.marketGallery?.[0]?.src !== "assets/mark.svg").slice(0, 2);
    const looks = featuredProducts.map((product) =>
      `<img src="${htmlText(cardModelPhoto(product, product.colors[0], "editorial"))}" alt="${htmlText(product.name)}">`).join("");
    return `<article class="hero-campaign" role="group" aria-roledescription="slide" aria-label="1 / ${totalSlides}">
      <div class="hero-campaign-art hero-campaign-market" style="--market-looks: ${Math.max(1, featuredProducts.length)}">
        <div class="hero-campaign-mosaic">${looks}</div>
        <div class="hero-campaign-copy">
          <p class="hero-campaign-brand">Velura Malaysia</p>
          <h2 class="hero-campaign-sale">Koleksi bra</h2>
          <a class="button hero-campaign-cta" href="#collection">Lihat koleksi</a>
        </div>
      </div>
    </article>`;
  }
  const biggestDiscount = Math.max(0, ...catalog.map((product) => {
    const { price, comparePrice } = product.offers.at(-1);
    return comparePrice > price ? Math.round(100 * (comparePrice - price) / comparePrice) : 0;
  }));
  const mobile = htmlText(campaign.mobileImage || campaign.image || "");
  const desktop = htmlText(campaign.image || "assets/studio-campaign/lookbook.webp");
  return `<article class="hero-campaign" role="group" aria-roledescription="slide" aria-label="1 of ${totalSlides}">
    <div class="hero-campaign-art${mobile ? " hero-campaign-custom" : ""}">
      <picture class="hero-campaign-wide">
        ${mobile ? `<source media="(max-width: 1200px)" srcset="${mobile}">` : ""}
        ${campaign.image ? "" : `<source media="(width > 1200px)"
          srcset="assets/studio-campaign/lookbook-small.webp 1086w, assets/studio-campaign/lookbook.webp 2172w"
          sizes="(max-width: 1920px) 100vw, 1920px">`}
        <img class="hero-campaign-photo" src="${desktop}" width="2172" height="724" fetchpriority="high"
          alt="Five Velura studio looks in beige lace, deep teal, ribbed beige, peach lace and slate grey.">
      </picture>
      <div class="hero-campaign-mosaic" role="img" aria-label="Five Velura studio looks in beige lace, deep teal, ribbed beige, peach lace and slate grey.">
        ${["al62-front", "al23-editorial", "al03-editorial", "dg01-editorial", "dg15-editorial"].map((look) =>
          `<img src="assets/studio-campaign/${look}-small.webp" loading="lazy" alt="">`).join("")}
      </div>
      <div class="hero-campaign-copy">
        <p class="hero-campaign-brand">${htmlText(campaign.brand || "Velura")}</p>
        <h2 class="hero-campaign-sale">${campaign.title ? htmlText(campaign.title) : biggestDiscount
          ? `<span>Up to</span> <strong>${biggestDiscount}%</strong> <span>off</span>`
          : "Bundle offers"}</h2>
        <a class="button hero-campaign-cta" href="${htmlText(campaign.buttonLink || "#collection")}">${htmlText(campaign.buttonText || "Shop now")}</a>
      </div>
    </div>
  </article>`;
}

function heroColourPalette(product, customImage) {
  if (customImage) {
    return `<div class="hero-colours hero-colours-custom">
      <img src="${htmlText(customImage)}" loading="lazy" alt="${htmlText(product.name + " colours")}">
    </div>`;
  }
  return `<div class="hero-colours">
    <p class="hero-colours-title">Colours</p>
    <ul class="hero-colour-list" style="--colours: ${product.colors.length}">
      ${(product.showcaseColors ?? product.colors).map((colour) => `<li>
        <a class="hero-colour" href="${detailsUrl(product, colour)}" aria-label="${htmlText(product.name + " in " + colour[1])}" style="--shade: ${colour[2]}">
          <span class="hero-colour-photo"><img src="${cardPackshot(product, colour)}" loading="lazy" alt=""></span>
          <span class="hero-colour-name">${htmlText(colour[1])}</span>
        </a>
      </li>`).join("")}
    </ul>
  </div>`;
}

function setupHero() {
  const carousel = document.querySelector("#hero-carousel");
  const viewport = carousel.querySelector(".hero-viewport");
  const track = carousel.querySelector(".hero-track");
  const autoplay = carousel.querySelector(".hero-motion");
  const status = carousel.querySelector("#hero-status");
  const pagination = carousel.querySelector(".hero-pagination");
  let current = 0;
  const timing = storefrontAppearance?.timing;
  const campaign = storefrontAppearance?.campaign ?? {};
  const images = storefrontAppearance?.images;
  let playing = malaysia && catalog.length > 0 && !reducedMotion.matches;
  let firstVisit = true;
  let initialArtReady = false;
  let visible = false;
  let timer;
  let touchStart;
  let blockClickUntil = 0;
  const totalSlides = catalog.length + 1;

  track.innerHTML = heroCampaign(totalSlides, campaign) + catalog.map((product, index) => {
    const offer = product.offers.at(-1);
    const color = product.colors[0];
    const studio = "assets/studio-campaign/" + product.id;
    const banner = storefrontAppearance?.slides?.[product.code]
      ?? (storefrontBanner?.productCode === product.code ? storefrontBanner : null);
    const title = banner?.title || product.name;
    const main = product.marketGallery ? cardModelPhoto(product, color, "editorial") : banner?.mainImage || studio + "-editorial.webp";
    const frontPhoto = product.localViews ? cardPackshot(product, color) : banner?.detailImage || photo(product, color, "1-mobile");
    const hasStudioBack = product.id === "al62";
    const backPhoto = product.localViews
      ? product.localViews[color[0]].find(({ label }) => label.startsWith("Pandangan belakang"))?.src || product.localViews[color[0]][2]?.src
      : banner?.backImage || (hasStudioBack ? studio + "-back-flat.webp?v=2" : photo(product, color, "6-mobile"));
    const frontViewClass = banner?.detailImage ? "hero-angle-upload" : "hero-angle-packshot";
    const backViewClass = banner?.backImage ? "hero-angle-upload" : hasStudioBack ? "" : "hero-angle-model-back";

    return `<article class="hero" data-product="${product.id}" role="group" aria-roledescription="slide" aria-label="${index + 2} of ${totalSlides}">
      <div class="hero-copy">
        <p class="eyebrow"><span>${product.code}</span><span class="hero-badge">${htmlText(banner?.badge || offer.badge || (offer.qty === 1 ? "Shop Velura" : "Bundle offer"))}</span></p>
        <h2>${htmlText(title)}</h2>
        <p class="hero-deal">${htmlText(banner?.offerText || offer.label)}</p>
        <div class="hero-pricing">${offerPriceMarkup(offer)}</div>
        ${offer.shipping === 0 ? '<p class="hero-shipping">Free shipping</p>' : ""}
        <a class="button primary" href="${detailsUrl(product, color)}${malaysia ? "" : "?bundle"}">${htmlText(malaysia ? "Lihat produk" : banner?.buttonText || "Shop this offer")}</a>
      </div>
      <div class="hero-visual">
        <div class="hero-photo">
          <img src="${htmlText(main)}" ${banner?.mainImage || product.marketGallery ? "" : `srcset="${studio}-editorial-small.webp 520w, ${studio}-editorial.webp 820w"`}
            sizes="(max-width: 540px) 75vw, 38vw" width="820" height="1025" loading="lazy"
            alt="Model wearing the ${product.name} in ${color[1]}" data-photo-fallback="${studio}-front.webp">
        </div>
        <div class="hero-insets${images?.productFirst === false ? " hero-insets-colours-first" : ""}${images?.fit === "cover" ? " hero-insets-cover" : ""}">
          <div class="hero-angles" role="group" aria-label="Front and back product views">
            <figure class="hero-angle ${frontViewClass}">
              <div class="hero-angle-media"><img src="${htmlText(frontPhoto)}" loading="lazy" alt="${htmlText("Front view of " + title)}"></div>
              <figcaption>${malaysia ? "Hadapan" : "Front"}</figcaption>
            </figure>
            <figure class="hero-angle ${backViewClass}">
              <div class="hero-angle-media"><img src="${htmlText(backPhoto)}" loading="lazy" alt="${htmlText("Back view of " + title)}"></div>
              <figcaption>${malaysia ? "Sisi / belakang" : "Back"}</figcaption>
            </figure>
          </div>
          ${heroColourPalette(product, banner?.colourPaletteImage)}
        </div>
      </div>
    </article>`;
  }).join("");
  const slides = [...track.children];
  const dots = slides.map((slide, index) => {
    const dot = document.createElement("button");
    const label = catalog[index - 1]?.name ?? "Velura Studio Edit";
    dot.type = "button";
    dot.className = "hero-dot";
    dot.setAttribute("aria-label", "Show " + label + ", " + slide.getAttribute("aria-label"));
    dot.setAttribute("aria-controls", "hero-track");
    dot.addEventListener("click", () => activate(index, true));
    return dot;
  });
  pagination.replaceChildren(...dots);

  function schedule() {
    clearTimeout(timer);
    const interacting = carousel.contains(document.activeElement)
      || (finePointer.matches && viewport.matches(":hover"));
    if (playing && initialArtReady && visible && !document.hidden && !interacting) {
      const seconds = malaysia ? 8 : firstVisit ? timing?.firstSeconds ?? 2 : timing?.intervalSeconds ?? 2;
      timer = setTimeout(() => activate(current + 1), seconds * 1000);
    }
  }

  function activate(index, announce = false, initial = false) {
    if (!initial) firstVisit = false;
    const next = (index + totalSlides) % totalSlides;
    const wraps = Math.abs(current - next) > 1;
    track.classList.toggle("hero-jump", wraps || initial);
    current = next;
    carousel.classList.toggle("hero-showing-campaign", current === 0);
    track.style.setProperty("--current-slide", current);
    slides.forEach((slide, position) => {
      slide.inert = position !== current;
      slide.setAttribute("aria-hidden", position !== current);
      if (position === current) dots[position].setAttribute("aria-current", "true");
      else dots[position].removeAttribute("aria-current");
    });
    for (const offset of [-1, 0, 1]) {
      slides[(current + offset + slides.length) % slides.length].querySelectorAll("img").forEach((image) => { image.loading = "eager"; });
    }
    if (wraps && !initial && !reducedMotion.matches) {
      track.animate([{ opacity: 0.38 }, { opacity: 1 }], { duration: malaysia ? 650 : 340, easing: "ease-out" });
    }
    if (announce) {
      const product = catalog[current - 1];
      status.textContent = product ? product.name + ", " + product.offers.at(-1).label : "Velura Studio Edit, shop the collection";
    }
    schedule();
  }

  function syncAutoplay() {
    autoplay.textContent = marketText(playing ? "Stop automatic slideshow" : "Start automatic slideshow");
    autoplay.setAttribute("aria-pressed", String(!playing));
    schedule();
  }

  carousel.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    activate(current + (event.key === "ArrowRight" ? 1 : -1), true);
    if (pagination.contains(event.target)) dots[current].focus();
  });
  autoplay.addEventListener("click", () => {
    playing = !playing;
    syncAutoplay();
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) playing = false;
    syncAutoplay();
  });
  viewport.addEventListener("pointerenter", schedule);
  viewport.addEventListener("pointerleave", schedule);
  carousel.addEventListener("focusin", schedule);
  carousel.addEventListener("focusout", () => setTimeout(schedule, 0));
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, { threshold: 0.25 }).observe(carousel);

  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") touchStart = { x: event.clientX, y: event.clientY };
  });
  viewport.addEventListener("pointercancel", () => { touchStart = undefined; });
  viewport.addEventListener("pointerup", (event) => {
    if (!touchStart || event.pointerType !== "touch") return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = undefined;
    if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    blockClickUntil = performance.now() + 350;
    activate(current + (dx < 0 ? 1 : -1), true);
  });
  viewport.addEventListener("click", (event) => {
    if (performance.now() < blockClickUntil) event.preventDefault();
  }, true);

  const featured = catalog.findIndex((product) => product.code === timing?.firstSlide);
  activate(featured < 0 ? 0 : featured + 1, false, true);
  syncAutoplay();

  const initialImages = [...slides[current].querySelectorAll("img")].filter((image) => image.getClientRects().length);
  Promise.race([
    Promise.allSettled(initialImages.map((image) => image.decode())),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]).then(() => requestAnimationFrame(() => {
    initialArtReady = true;
    schedule();
  }));
}

function setupGalleryRotation(gallery, step) {
  const frame = gallery.querySelector(".gallery-frame");
  const toggle = gallery.querySelector("[data-gallery-motion]");
  const controller = new AbortController();
  const eventOptions = { signal: controller.signal };
  let playing = false;
  let visible = false;
  let timer;
  let touch;

  function sync() {
    clearInterval(timer);
    toggle.setAttribute("aria-label", marketText(playing ? "Pause photo slideshow" : "Play photo slideshow"));
    toggle.querySelector("[data-pause-icon]").toggleAttribute("hidden", !playing);
    toggle.querySelector("[data-play-icon]").toggleAttribute("hidden", playing);
    if (playing && visible && !document.hidden) timer = setInterval(() => step(1), 3000);
  }

  function pause() {
    playing = false;
    sync();
  }

  for (const button of gallery.querySelectorAll("[data-gallery-step]")) {
    button.addEventListener("click", () => {
      pause();
      step(Number(button.dataset.galleryStep));
    });
  }
  toggle.addEventListener("click", () => {
    playing = !playing;
    sync();
  });
  frame.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" && !event.target.closest("button")) {
      touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  });
  frame.addEventListener("pointercancel", () => { touch = undefined; });
  frame.addEventListener("pointerup", (event) => {
    if (touch?.id !== event.pointerId) return;
    const dx = event.clientX - touch.x;
    const dy = event.clientY - touch.y;
    touch = undefined;
    if (Math.abs(dx) < 38 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
    pause();
    step(dx < 0 ? 1 : -1);
  });
  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) pause();
  }, eventOptions);
  document.addEventListener("visibilitychange", sync, eventOptions);
  const observer = new IntersectionObserver(([entry]) => {
    if (!frame.isConnected) return;
    visible = entry.intersectionRatio >= 0.2;
    sync();
  }, { threshold: 0.2 });
  observer.observe(frame);
  sync();
  return {
    pause,
    dispose() {
      clearInterval(timer);
      observer.disconnect();
      controller.abort();
    },
  };
}

function sizeTable(product) {
  return `<div class="size-table-wrap">
    <table class="detail-size-table" aria-label="${product.code} size guide">
      <thead><tr><th scope="col">Size</th><th scope="col">Weight</th></tr></thead>
      <tbody>${product.sizes.map((entry) => {
        const [size, weight] = entry.split(" · ");
        return `<tr><th scope="row">${htmlText(size)}</th><td>${htmlText(weight)}</td></tr>`;
      }).join("")}</tbody>
    </table>
  </div>`;
}

function detailDescription(product) {
  return `<div class="product-description">
    <p>${htmlText(product.overview)}</p>
    <h3>Key features</h3>
    <ul>${product.highlights.map(([feature, explanation]) =>
      `<li><strong>${htmlText(feature)}</strong> ${htmlText(explanation)}</li>`).join("")}</ul>
    <h3>Specifications</h3>
    <dl>${product.specifications.map(([name, value]) =>
      `<div><dt>${htmlText(name)}</dt><dd>${htmlText(value)}</dd></div>`).join("")}</dl>
    <h3>Fit &amp; care</h3>
    ${product.care.map((instruction) => `<p>${htmlText(instruction)}</p>`).join("")}
  </div>`;
}

function renderDetail(product, routeColor, showBundle) {
  const firstColor = product.colors.find((entry) => entry[0] === routeColor) || product.colors[0];
  let color = firstColor;
  let galleryViews = product.localViews?.[color[0]] ?? views;
  let shot = 0;
  const bestOffer = product.offers.reduce((best, offer, index) =>
    offer.price / (offer.qty ?? packSizes[product.id][index]) < product.offers[best].price / (product.offers[best].qty ?? packSizes[product.id][best]) ? index : best, 0);
  const selectedOffer = showBundle || product.id === "al62" ? product.offers.length - 1 : 0;
  const policyLink = product.shippingAndReturns
    ? '<button type="button" class="text-button" data-product-section="policy">Returns &amp; exchanges</button>'
    : '<a href="/policy/returns">Returns &amp; exchanges</a>';
  document.title = product.name + " " + product.code + " | VELURA";
  detail.innerHTML = `
    <nav class="breadcrumb" aria-label="Breadcrumb"><a href="#top">Home</a><span aria-hidden="true">/</span><a href="#collection">Shop</a><span aria-hidden="true">/</span><span aria-current="page">${product.code}</span></nav>
    <div class="detail-grid">
      <div class="gallery">
        <div class="gallery-frame">
          <img id="gallery-image" sizes="(max-width: 540px) 90vw, (max-width: 1380px) 44vw, 570px" width="885" height="1180" alt="" draggable="false">
          <div class="gallery-arrows" aria-label="Gallery navigation">
            <button type="button" data-gallery-motion aria-label="Pause photo slideshow">
              <svg aria-hidden="true" data-pause-icon viewBox="0 0 20 20"><path d="M7 5v10m6-10v10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              <svg aria-hidden="true" data-play-icon viewBox="0 0 20 20" hidden><path d="m7 4 9 6-9 6Z" fill="currentColor"/></svg>
            </button>
            <button type="button" data-gallery-step="-1" aria-label="Previous photo">‹</button>
            <button type="button" data-gallery-step="1" aria-label="Next photo">›</button>
          </div>
        </div>
        ${malaysia ? '<p class="section-note" data-gallery-caption></p>' : ""}
        <div class="thumbnail-grid" role="group" aria-label="Product views">
          ${galleryViews.map((view, index) => `<button type="button" data-shot="${index}" aria-pressed="${index === 0}"><img width="65" height="87" alt="${view.label}"></button>`).join("")}
        </div>
        <div class="gallery-colours">
          <p class="detail-label">Photo colour <strong id="color-name">${color[1]}</strong></p>
          <div class="swatches detail-swatches" role="group" aria-label="Choose photo colour">${swatches(product, color)}</div>
        </div>
      </div>
      <div class="detail-info">
        <p class="eyebrow">${product.code}</p>
        <h1 tabindex="-1">${product.name}</h1>
        ${product.description ? `<p class="description">${product.description}</p>` : ""}
        ${product.marketInStock === false ? "<p>Stok habis</p>" : ""}
        <form id="offer-form">
          <p class="detail-price" aria-live="polite"></p>
          ${malaysia ? `<fieldset class="offer-options my-variant-options"><legend>Pilih warna dan saiz</legend>
            <div class="piece-choice">
              <div class="piece-option-row"><span class="piece-option-label">Warna</span>
                <div class="piece-options-group" role="group" aria-label="Warna" data-market-colors>${product.colors.map(([key, label, hex]) => `<label class="piece-pill colour-pill"><input type="radio" name="market-color" value="${htmlText(key)}"><span><i aria-hidden="true" style="--piece-colour:${hex}"></i>${htmlText(label)}</span></label>`).join("")}</div>
              </div>
              <div class="piece-option-row"><span class="piece-option-label">Saiz</span>
                <div class="piece-options-group" role="group" aria-label="Saiz" data-market-sizes></div>
              </div>
            </div>
          </fieldset>` : `<fieldset class="offer-options"><legend>Choose your bundle</legend>
            ${product.offers.map((offer, index) => {
              const paid = offer.paid ?? paidSizes[product.id][index];
              const total = offer.qty ?? packSizes[product.id][index];
              const gift = offer.gift === undefined
                ? offer.label.split(" + ").slice(1).join(" + ")
                : [total > paid ? (total - paid) + " free " + (total - paid === 1 ? "bra" : "bras") : "", offer.gift].filter(Boolean).join(" + ");
              const shipping = offer.shipping === undefined ? "" : offer.shipping ? "+" + money(offer.shipping) + " shipping" : "Free shipping";
              const perPiece = total > 1 && Number.isFinite(offer.price) ? money(Math.round(offer.price / total)) + " per bra" : "";
              return `<label class="offer-option">
                <input type="radio" name="offer" value="${index}" ${index === selectedOffer ? "checked" : ""}>
                <span>
                  <strong>${htmlText(offer.optionLabel || (paid === 1 ? "1 piece" : "Buy " + paid))}</strong>
                  <small>${[perPiece, shipping].filter(Boolean).join(" · ")}</small>
                  ${gift ? `<small class="offer-gift">${htmlText(gift)}</small>` : ""}
                  ${offer.reference ? `<small class="offer-reference">${htmlText(offer.reference)}</small>` : ""}
                </span>
                <span class="offer-price">${offerPriceMarkup(offer, true)}</span>
                ${index === bestOffer && product.offers.length > 1 ? '<span class="offer-best">Best value</span>' : ""}
              </label>`;
            }).join("")}
          </fieldset>`}
          ${product.giftNote ? `<p class="offer-gift-note">${htmlText(product.giftNote)}</p>` : ""}
          <div id="piece-options" class="piece-options"></div>
          ${malaysia ? "" : `<p class="purchase-fit-note">Check the size guide for each bra before ordering. ${policyLink}</p>`}
          <p class="purchase-message checkout-note" role="status"></p>
          <div class="detail-actions">
            <div class="pack-quantity" role="group" aria-label="Number of packs">
              <button type="button" data-qty-step="-1" aria-label="Decrease quantity" disabled>−</button>
              <output class="pack-count" aria-live="polite">1</output>
              <button type="button" data-qty-step="1" aria-label="Increase quantity">+</button>
            </div>
            <button type="submit" class="button outline" value="bag" disabled>Add to bag</button>
            <button type="submit" class="button primary detail-buy" value="checkout" disabled>Buy now</button>
            <p class="checkout-note detail-shipping"></p>
          </div>
        </form>
        ${malaysia ? `<div class="detail-accordions">
          <details open><summary>Butiran produk</summary><p>${htmlText(product.overview)}</p>
            <dl><dt>Kod model</dt><dd>${product.code}</dd><dt>Saiz dalam stok</dt><dd>${product.sizes.map(htmlText).join(", ")}</dd></dl>
          </details>
          <details open><summary>Ulasan pelanggan</summary><p>Belum ada ulasan pelanggan untuk produk ini.</p></details>
        </div>` : `<div class="detail-services">
          <button type="button" data-product-section="policy"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>Cash on delivery</button>
          <button type="button" data-product-section="policy"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7a8 8 0 1 1 0 10M4 3v5h5"/></svg>Returns &amp; exchanges</button>
          <span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3 3 7v10l9 4 9-4V7l-9-4Zm0 18V11m-9-4 9 4 9-4M7 5l9 4"/></svg>Discreet packaging</span>
        </div>
        <div class="detail-accordions">
          <details open><summary>Description</summary>${detailDescription(product)}</details>
          <details open data-product-information="size"><summary>Size guide</summary>
            ${sizeTable(product)}
            ${product.id === "al62" ? "" : '<a href="/size-guide">View the Velura size guide</a>'}
          </details>
          <details open data-product-information="policy"><summary>Shipping &amp; returns</summary>
            <ul class="detail-policy-list">
              <li>Cash on delivery · Pay when it arrives</li>
              ${product.shippingAndReturns
                ? product.shippingAndReturns.map(([title, text]) => `<li><strong>${htmlText(title)}</strong> ${htmlText(text)}</li>`).join("")
                : '<li>Nationwide shipping · Usually 3–5 days</li><li>30-day returns for unused items with original tags · <a href="/policy/returns">Returns &amp; exchanges</a></li>'}
              <li>Discreet packaging · Sealed, no product name</li>
            </ul>
            ${product.shippingAndReturns ? "" : '<a href="/policy/shipping">Shipping &amp; payment</a>'}
          </details>
        </div>`}
        ${malaysia ? "" : `<button type="button" class="text-button detail-feedback-link" data-jump-feedback>See sample ratings &amp; comments</button>`}
      </div>
    </div>
    ${malaysia ? "" : feedbackMarkup(product)}`;

  const galleryImage = detail.querySelector("#gallery-image");
  const thumbnails = detail.querySelector(".thumbnail-grid");
  let galleryButtons = [...thumbnails.querySelectorAll("[data-shot]")];
  const slideshow = setupGalleryRotation(detail.querySelector(".gallery"), (step) => {
    shot = (shot + step + galleryViews.length) % galleryViews.length;
    updateGallery(step);
  });
  detail.querySelector("[data-jump-feedback]")?.addEventListener("click", () => {
    detail.querySelector(".product-feedback").scrollIntoView({ block: "start" });
  });
  const colourButtons = [...detail.querySelectorAll("[data-color]")];
  const gallerySources = ({ src, number }) => src ? [src, ""] : [
    photo(product, color, number),
    photo(product, color, number + "-mobile") + " 520w, " + photo(product, color, number) + " 885w",
  ];
  function updateGallery(direction = 0) {
    const view = galleryViews[shot];
    if (malaysia) detail.querySelector("[data-gallery-caption]").textContent = view.label;
    smoothImage(
      galleryImage, ...gallerySources(view),
      product.name + (product.marketGallery ? "" : " in " + color[1]) + " · " + view.label,
      { direction, duration: 580, easing: "ease-in-out" },
    );
    if (!reducedMotion.matches) {
      const [src, srcset] = gallerySources(galleryViews[(shot + 1) % galleryViews.length]);
      const next = new Image();
      next.fetchPriority = "low";
      next.sizes = galleryImage.sizes;
      next.srcset = srcset;
      next.src = src;
    }
    galleryButtons.forEach((button, index) => {
      smoothImage(button.firstElementChild, galleryViews[index].src ?? photo(product, color, galleryViews[index].number + "-thumb"));
      button.setAttribute("aria-pressed", index === shot);
    });
  }
  thumbnails.addEventListener("click", (event) => {
    const button = event.target.closest("[data-shot]");
    if (!button) return;
    slideshow.pause();
    const index = Number(button.dataset.shot);
    const direction = Math.sign(index - shot);
    shot = index;
    updateGallery(direction);
  });
  function setPhotoColour(colour) {
    if (color === colour) return;
    slideshow.pause();
    color = colour;
    if (product.localViews) {
      galleryViews = product.localViews[color[0]];
      shot = 0;
      thumbnails.innerHTML = galleryViews.map((view, index) =>
        `<button type="button" data-shot="${index}"><img width="65" height="87" alt="${htmlText(view.label)}"></button>`).join("");
      galleryButtons = [...thumbnails.querySelectorAll("[data-shot]")];
    }
    detail.querySelector("#color-name").textContent = color[1];
    colourButtons.forEach((entry) => entry.setAttribute("aria-pressed", entry.dataset.color === color[0]));
    history.replaceState(null, "", detailsUrl(product, color) + (showBundle ? "?bundle" : ""));
    updateGallery();
  }
  const form = detail.querySelector("form");
  let selectMarketColor;
  if (malaysia) {
    selectMarketColor = configureMalaysiaPurchase(product, form, color, (key) => {
      const match = product.colors.find(([colorKey]) => colorKey === key);
      if (match) setPhotoColour(match);
    });
  } else {
    configurePurchase(product, form, () => color, (key) => {
      const match = product.colors.find((entry) => matchingColour(entry[0], [{ color: key }]) === key);
      if (match) setPhotoColour(match);
    });
  }
  colourButtons.forEach((button, index) => button.addEventListener("click", () => {
    const choice = product.colors[index];
    setPhotoColour(choice);
    selectMarketColor?.(choice[0]);
  }));
  updateGallery();
  setupFeedback(product);
  return slideshow.dispose;
}

function renderSearch() {
  const query = search.value.trim().toLowerCase();
  const matches = catalog.filter((product) => [product.code, product.name, product.collection, ...product.colors.map((color) => color[1])].join(" ").toLowerCase().includes(query));
  document.querySelector("#search-results").innerHTML = matches.length ? matches.map((product) => `
    <a href="${detailsUrl(product)}"><img src="${photo(product, product.colors[0], "card")}" alt="" width="50" height="62"><span><strong>${product.name}</strong><small>${product.code}</small></span></a>
  `).join("") : '<p>No matching styles. Try another colour or product code.</p>';
}

function renderBag() {
  const container = document.querySelector("#bag-contents");
  const { lines } = readPurchaseCart();
  if (!lines.length) {
    container.innerHTML = '<p>Your bag is empty.</p><a href="#collection" class="button primary" data-close>Shop the collection</a>';
    return;
  }
  container.innerHTML = `<ul class="bag-list">${lines.map((item, index) => {
    const live = [...liveCatalog.values()].find((entry) => entry.id === item.productId);
    const product = catalog.find((entry) => entry.code === live?.code);
    const offer = live?.offers.find((entry) => entry.id === item.offerId);
    const pieces = Array.isArray(item.variantIds) ? item.variantIds.map((id) => live?.variants.find((entry) => entry.id === id)).filter(Boolean) : [];
    const firstColour = product?.colors.find((color) => malaysia ? color[0] === pieces[0]?.colorKey : matchingColour(color[0], pieces) === pieces[0]?.color) ?? product?.colors[0];
    const unitPrice = malaysia ? pieces[0]?.price : offer?.price ?? live?.price;
    return `<li>
      ${product && firstColour ? `<img src="${photo(product, firstColour, "card")}" alt="" width="66" height="84">` : ""}
      <div><strong>${product?.name ?? "Saved item"}</strong>
        ${pieces.map((piece, unit) => `<small>Bra ${unit + 1} · ${htmlText(piece.colorName)} · ${htmlText(piece.size)}</small>`).join("")}
        ${offer?.gift ? `<small>${htmlText(offer.gift)}</small>` : ""}
        <small>${item.count} ${malaysia ? "helai" : "pack(s)"}${unitPrice != null ? " · " + money(unitPrice * item.count) : ""}</small>
        <button class="text-button" type="button" data-remove="${index}">Remove</button>
      </div>
    </li>`;
  }).join("")}</ul><div class="bag-actions">${malaysia ? malaysiaCheckoutMarkup(lines) : `<a class="button outline" href="/cart">View bag</a>${checkoutAvailable ? '<a class="button primary" href="/checkout">Checkout</a>' : '<p>Checkout is temporarily unavailable.</p>'}`}</div>`;
}

function openDialog(name) {
  const dialog = document.querySelector("#" + name + "-dialog");
  if (!dialog?.open) dialog?.showModal();
}

function route() {
  disposeProductGallery?.();
  disposeProductGallery = undefined;
  const hash = location.hash.slice(1);
  const [path, option] = hash.split("?");
  const [, id, color] = path.split("/");
  const product = path.startsWith("product/") && find(id);
  home.hidden = Boolean(product);
  if (product) home.querySelectorAll("video").forEach((video) => video.pause());
  detail.hidden = !product;
  if (product) {
    disposeProductGallery = renderDetail(product, color, option === "bundle");
    window.scrollTo(0, 0);
    translateMarketCopy(detail);
    detail.querySelector("h1").focus({ preventScroll: true });
    return;
  }
  document.title = storefrontTitle;
  if (path === "collection") category = "All";
  if (path === "lace" || path === "everyday") category = path === "lace" ? "Lace" : "Everyday";
  renderProducts();
  const target = ["lace", "everyday"].includes(path) ? "collection" : path;
  if (target) requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView());
  else window.scrollTo(0, 0);
}

document.addEventListener("click", (event) => {
  const button = event.target.closest(".product-card [data-color]");
  if (!button) return;
  const card = button.closest(".product-card");
  const product = find(card.dataset.id);
  const color = product.colors.find((entry) => entry[0] === button.dataset.color);
  activeCardColors.set(product.id, color[0]);
  for (const match of document.querySelectorAll(`.product-card[data-id="${product.id}"]`)) {
    smoothImage(match.querySelector("img.card-packshot:not([data-outgoing-image])"), cardPackshot(product, color));
    if (product.marketVariants) {
      const sizes = cardSizes(product, color);
      const list = match.querySelector(".card-sizes");
      list.hidden = sizes.length === 0;
      list.innerHTML = sizes.map((size) => `<li>${htmlText(size)}</li>`).join("");
    }
    smoothImage(match.querySelector("img.card-model:not([data-outgoing-image])"), cardModelPhoto(product, color, match.dataset.studioPose));
    match.querySelector(".product-image").setAttribute("aria-label", product.name + " in " + color[1]);
    match.querySelectorAll("[data-card-link]").forEach((link) => { link.href = cardUrl(product, color, match.dataset.mode); });
    match.querySelectorAll(".swatch").forEach((entry) => entry.setAttribute("aria-pressed", entry.dataset.color === color[0]));
  }
});

document.addEventListener("click", (event) => {
  const control = event.target.closest("button, a");
  const dialog = event.target.closest("dialog");
  if (event.target === dialog) dialog.close();
  if (!control) return;
  if (control.dataset.productSection) {
    const section = detail.querySelector(`[data-product-information="${control.dataset.productSection}"]`);
    section.open = true;
    section.querySelector("summary").focus({ preventScroll: true });
    section.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
  }
  if (control.hasAttribute("data-close") || (dialog?.id === "search-dialog" && control.tagName === "A")) dialog.close();
  if (control.dataset.open) openDialog(control.dataset.open);
  if (control.matches("button[data-category]")) {
    category = control.dataset.category;
    history.replaceState(null, "", category === "All" ? "#collection" : "#" + category.toLowerCase());
    renderProducts();
  }
  if (control.hasAttribute("data-remove")) {
    const index = Number(control.dataset.remove);
    const cart = readPurchaseCart();
    cart.lines.splice(index, 1);
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { return; }
    saveBag();
    (dialog.querySelectorAll("[data-remove]")[index] || dialog.querySelector("[data-close]")).focus();
  }
  if (control.tagName === "A" && control.hash && control.getAttribute("href").startsWith("#") && control.hash === location.hash) route();
});

sort.addEventListener("change", renderProducts);
search.addEventListener("input", renderSearch);
window.addEventListener("hashchange", route);
async function initializeShop() {
  await loadCheckoutCatalog();
  setupHero();
  setupStorefront();
  translateMarketCopy(home);
  renderSearch();
  saveBag();
  route();
}
initializeShop();
