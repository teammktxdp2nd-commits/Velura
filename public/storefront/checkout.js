"use strict";

const liveCatalog = new Map();
let checkoutAvailable = false;
const packSizes = {
  al62: [1, 2, 3], al23: [1, 2, 3], al03: [1, 3, 5], dg01: [1, 3, 5], dg15: [1, 2, 3],
};
const paidSizes = {
  al62: [1, 2, 3], al23: [1, 2, 3], al03: [1, 2, 3], dg01: [1, 2, 3], dg15: [1, 2, 3],
};
const colourAliases = {
  sand: ["NUDE", "BEIGE", "SKIN"], taupe: ["TAUPE", "GRAY", "GREY", "PURPLE"],
  black: ["BLACK"], teal: ["TEAL", "GREEN", "DARKGREEN"], rose: ["PINK", "ROSE"],
  mocha: ["BROWN", "MOCHA", "COFFEE"], ivory: ["IVORY", "WHITE", "CREAM"],
  nude: ["NUDE", "BEIGE", "PEACH"], sage: ["SAGE", "GREEN"], gray: ["GRAY", "GREY", "BLUE"],
  cream: ["CREAM", "NUDE", "BEIGE", "IVORY", "WHITE"],
};

const htmlText = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

function checkoutOffer(product, index) {
  return product.offers[index]?.checkout;
}

function storefrontOffers(product, live) {
  const previous = product.offers;
  const result = [];
  if (live.price > 0) {
    result.push({
      ...previous[0], price: live.price, comparePrice: live.comparePrice, label: "1 bra", qty: 1, paid: 1,
      checkout: { id: null, qty: 1, price: live.price, comparePrice: live.comparePrice, gift: "" },
    });
  }
  for (const offer of live.offers) {
    if (offer.qty < 1 || offer.qty > 50 || offer.price <= 0) continue;
    const knownIndex = packSizes[product.id].findIndex((qty, index) => index > 0 && qty === offer.qty);
    const known = knownIndex >= 0 ? previous[knownIndex] : undefined;
    const initialLabel = (offer.label ?? "").trim();
    const defaultPaid = /^(Buy \d+)(, get \d+ free)?$/i.test(initialLabel) && known
      ? paidSizes[product.id][knownIndex] : offer.qty;
    const paid = Math.min(defaultPaid, offer.qty);
    const freeBras = offer.qty - paid;
    const storedGift = (offer.gift ?? "").trim();
    const gift = product.id === "al62" && /^\d+\s+free\s+(?:premium\s+)?panties$/i.test(storedGift)
      ? storedGift.replace(/\s+(premium\s+)?panties$/i, " DQ08 panties").replace(/\bfree\b/i, "free")
      : storedGift;
    const customLabel = initialLabel && !/^Buy \d+(?:, get \d+ free)?$/i.test(initialLabel);
    const label = customLabel ? initialLabel
      : paid + (paid === 1 ? " bra" : " bras") + (freeBras ? " + " + freeBras + (freeBras === 1 ? " free bra" : " free bras") : "");
    const comparePrice = offer.comparePrice || live.comparePrice * offer.qty;
    const discount = comparePrice > offer.price ? Math.round(100 * (comparePrice - offer.price) / comparePrice) : 0;
    result.push({
      ...known, price: offer.price, comparePrice, qty: offer.qty, paid, gift,
      label: label + (gift && !label.toLowerCase().includes(gift.toLowerCase()) ? " + " + gift : ""),
      optionLabel: customLabel ? initialLabel : "",
      badge: discount ? discount + "% OFF" : "",
      shipping: offer.freeShipping ? 0 : undefined,
      checkout: offer,
    });
  }
  return result;
}

let storefrontBanner;
let storefrontAppearance;

async function loadCheckoutCatalog() {
  if (malaysia) {
    for (const product of catalog) {
      product.offers = [{ label: "1 bra", qty: 1 }];
      product.shippingAndReturns = [];
      product.giftNote = "";
    }
  }
  try {
    const response = await fetch("/api/storefront/catalog");
    if (!response.ok) throw new Error("Catalog unavailable");
    const payload = await response.json();
    if (malaysia) {
      storefrontAppearance = { images: payload.appearance?.images };
      const existing = new Map(catalog.map((product) => [product.code, product]));
      const shades = {
        HITAM: "#27252a", BLACK: "#27252a", KULIT: "#d9b99b", NUDE: "#d9b99b", BEIGE: "#d9b99b",
        BROWN: "#76574b", COKLAT: "#76574b", "CHOCOLATE BROWN": "#523b31", GREY: "#8d8a88",
        GREEN: "#45634a", HIJAU: "#45634a", PURPLE: "#776491", UNGU: "#776491", "PASTEL PURPLE": "#baa9c9",
        BLUE: "#435771", BIRU: "#435771", "LIGHT BLUE": "#a9bfda", WHITE: "#f6f3ec", PUTIH: "#f6f3ec",
        PINK: "#b96775", "LIGHT PINK": "#e9b5c2", "MERAH JAMBU": "#cc8e99", RED: "#922b3c", MERAH: "#922b3c",
      };
      const labels = ["Produk dari hadapan", "Perincian produk", "Dipakai dari sisi", "Dipakai dari hadapan", "Perincian fabrik", "Pandangan belakang atau sisi"];
      const earlierLabels = ["Dipakai dari hadapan", "Dipakai dari sisi", "Produk dari hadapan", "Perincian tali", "Perincian cawan", "Perincian jalur bawah"];
      const available = payload.products.filter(({ code }) => malaysiaProductCopy[code]).map(({ code, name, price, colors, sizes, images, galleries, variants }) => {
        const product = existing.get(code);
        const [marketName, marketCollection, description, overview] = malaysiaProductCopy[code];
        const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const colorOptions = colors.length ? colors : [""];
        const localViews = Object.fromEntries(colorOptions.map((color) => {
          const { generated = [], photos = [] } = galleries[color] ?? {};
          return [slug(color) || "pos", [
            ...generated.map(({ src, index, layout }) => ({ src, label: (layout === "reference" ? labels : earlierLabels)[index] })),
            ...(color ? photos : images).map((src, index) => ({ src, label: "Foto POS " + (index + 1) })),
          ]];
        }));
        const shownColors = colorOptions.map((color) => [slug(color) || "pos", color || "Warna belum tersedia", shades[color] || "#e6d9cb"]);
        if (code === "AL62") {
          for (const [color, folder] of [["hitam", "black"], ["kulit", "sand"]]) {
            if (!localViews[color]?.length && localViews[color]) {
              localViews[color] = [4, 3, 6, 1, 2, 5].map((number, index) => ({
                src: `assets/al62/${folder}/${number}.webp`,
                label: [labels[3], labels[2], labels[5], labels[0], labels[1], labels[4]][index],
              }));
            }
          }
        }
        const showcaseColors = shownColors.filter(([key]) => localViews[key].length >= 6);
        shownColors.sort((a, b) => Number(showcaseColors.includes(b)) - Number(showcaseColors.includes(a)));
        for (const [key] of shownColors) {
          if (!localViews[key]?.length) localViews[key] = [{ src: "assets/mark.svg", label: "Foto warna ini belum tersedia" }];
        }
        const marketGallery = localViews[shownColors[0][0]];
        const item = {
          overview: "", highlights: [], specifications: [], care: [], description: "", ...product,
          id: code.toLowerCase(), code, name: marketName, collection: marketCollection, description, overview, showcaseColors,
          localViews, marketGallery, marketVariants: variants.map((variant) => ({ ...variant, colorKey: slug(variant.color) || "pos" })),
          colors: shownColors, sizes, offers: [{ label: "1 bra", qty: 1, paid: 1, price }],
        };
        liveCatalog.set(code, { id: code, code, price, variants: item.marketVariants.map((v) => ({ ...v, colorName: v.color || "—" })), offers: [] });
        return item;
      }).filter((item) => item.showcaseColors.length);
      catalog.splice(0, catalog.length, ...available);
      return;
    }
    for (const product of payload.products) liveCatalog.set(product.code, product);
    storefrontBanner = payload.banner;
    storefrontAppearance = payload.appearance;
    renderStoreHotlines(payload.hotlines);
    for (const product of catalog) {
      const live = liveCatalog.get(product.code);
      const available = live ? storefrontOffers(product, live) : [];
      if (available.length) product.offers = available;
    }
    checkoutAvailable = true;
  } catch {
    if (malaysia) catalog.length = 0;
    checkoutAvailable = false;
  }
}

function matchingColour(photoId, choices) {
  const known = colourAliases[photoId] ?? [];
  return choices.find((choice) => known.includes(choice.color.toUpperCase().replace(/[^A-Z]/g, "")))?.color;
}

function configurePurchase(product, form, getGalleryColour, previewColour) {
  const offerRadios = [...form.querySelectorAll("[name='offer']")];
  const selection = form.querySelector("#piece-options");
  const message = form.querySelector(".purchase-message");
  const buttons = [...form.querySelectorAll("button[type='submit']")];
  const buy = form.querySelector(".detail-buy");
  const quantity = form.querySelector(".pack-count");
  const reduce = form.querySelector('[data-qty-step="-1"]');
  const increase = form.querySelector('[data-qty-step="1"]');
  const priceSummary = form.querySelector(".detail-price");
  const shippingSummary = form.querySelector(".detail-shipping");
  const live = liveCatalog.get(product.code);
  const choices = live?.variants ?? [];
  const colours = [...new Map(choices.map((choice) => [choice.color, choice])).values()];
  const sizes = [...new Set(choices.map((choice) => choice.size))];
  const availableColours = colours.filter((choice) => choices.some((variant) => variant.color === choice.color && variant.stock > 0));
  const picks = [];
  const selectedIndex = () => Number(form.querySelector('[name="offer"]:checked').value);
  let count = 1;

  function availableSizes(color) {
    return choices.filter((choice) => choice.color === color && choice.stock > 0).map((choice) => choice.size);
  }

  function updateSizeOptions(row, pick) {
    const available = availableSizes(pick.color);
    for (const input of row.querySelectorAll('[data-part="size"]')) {
      input.disabled = !available.includes(input.value);
      input.checked = input.value === pick.size;
    }
    row.classList.remove("needs-size");
  }

  function renderTotal() {
    const offer = product.offers[selectedIndex()];
    const canOrder = Boolean(checkoutOffer(product, selectedIndex()) && availableColours.length);
    quantity.textContent = count;
    reduce.disabled = count === 1 || !canOrder;
    increase.disabled = count === 20 || !canOrder;
    buy.textContent = marketText("Buy now") + (offer.price ? " · " + money(offer.price * count) : "");
  }

  function renderPieces() {
    const index = selectedIndex();
    const offer = checkoutOffer(product, index);
    const displayOffer = product.offers[index];
    const saving = (displayOffer.comparePrice ?? 0) - displayOffer.price;
    priceSummary.innerHTML = offerPriceMarkup(displayOffer, true) + (saving > 0 ? `<span class="price-saving">Save ${money(saving)}</span>` : "");
    shippingSummary.textContent = displayOffer.shipping === 0 ? "Free shipping" : "Shipping calculated at checkout";
    const canOrder = Boolean(offer && availableColours.length);
    buttons.forEach((button) => { button.disabled = !canOrder; });
    selection.hidden = !canOrder;
    renderTotal();
    message.textContent = !checkoutAvailable ? "Checkout is temporarily unavailable."
      : !offer ? "This offer is not available for ordering."
      : !availableColours.length ? "This style is currently out of stock." : "";
    if (!canOrder) {
      selection.replaceChildren();
      return;
    }
    const paid = paidSizes[product.id][index];
    const defaultColour = matchingColour(getGalleryColour()[0], availableColours) ?? availableColours[0].color;
    for (let unit = 0; unit < offer.qty; unit++) {
      picks[unit] ??= { color: defaultColour, size: "" };
    }
    selection.innerHTML = `
      <div class="size-row"><p class="detail-label">${offer.qty > 1 ? "Choose the colour and size of each bra" : "Choose your colour and size"}</p><button class="text-button" type="button" data-product-section="size">Size guide</button></div>
      ${picks.slice(0, offer.qty).map((pick, unit) => {
        const label = unit < paid ? "Item " + (unit + 1) : "Free bra " + (unit + 1 - paid);
        return `<fieldset class="piece-choice" data-piece="${unit}">
          <legend class="visually-hidden">${label}</legend>
          <p class="piece-number" aria-hidden="true">${label}</p>
          <div class="piece-option-row">
            <span class="piece-option-label" aria-hidden="true">Colour</span>
            <div class="piece-options-group" role="group" aria-label="Colour">${colours.map((choice) => {
              const hex = /^#[0-9a-f]{6}$/i.test(choice.hex) ? choice.hex : "#e6d9d0";
              return `<label class="piece-pill colour-pill">
                <input type="radio" name="piece-color-${unit}" data-part="color" value="${htmlText(choice.color)}"
                  ${choice.color === pick.color ? "checked" : ""} ${availableColours.includes(choice) ? "" : "disabled"}>
                <span><i aria-hidden="true" style="--piece-colour:${hex}"></i>${htmlText(choice.colorName)}</span>
              </label>`;
            }).join("")}</div>
          </div>
          <div class="piece-option-row">
            <span class="piece-option-label" aria-hidden="true">Size</span>
            <div class="piece-options-group" role="group" aria-label="Size">${sizes.map((size) => `
              <label class="piece-pill size-pill"><input type="radio" name="piece-size-${unit}" data-part="size" value="${htmlText(size)}">
                <span>${htmlText(size)}</span>
              </label>`).join("")}</div>
          </div>
        </fieldset>`;
      }).join("")}
      ${offer.qty > 1 ? '<button type="button" class="text-button" data-copy-size>Use Item 1’s size for all</button>' : ""}`;
    for (const row of selection.querySelectorAll("[data-piece]")) {
      updateSizeOptions(row, picks[Number(row.dataset.piece)]);
    }
  }

  for (const radio of offerRadios) radio.addEventListener("change", renderPieces);
  for (const button of [reduce, increase]) {
    button.addEventListener("click", () => {
      count += Number(button.dataset.qtyStep);
      renderTotal();
    });
  }
  selection.addEventListener("change", (event) => {
    const input = event.target.closest("[data-part]");
    if (!input) return;
    const row = input.closest("[data-piece]");
    const pick = picks[Number(row.dataset.piece)];
    if (input.dataset.part === "color") {
      pick.color = input.value;
      if (!availableSizes(pick.color).includes(pick.size)) pick.size = "";
      updateSizeOptions(row, pick);
      if (row.dataset.piece === "0") previewColour(pick.color);
    } else {
      pick.size = input.value;
      row.classList.remove("needs-size");
    }
    message.textContent = "";
  });
  selection.addEventListener("click", (event) => {
    if (!event.target.closest("[data-copy-size]")) return;
    const size = picks[0].size;
    if (!size) {
      message.textContent = "Choose a size for Item 1 first.";
      selection.querySelector('[data-part="size"]:enabled')?.focus();
      return;
    }
    for (const row of selection.querySelectorAll("[data-piece]")) {
      const pick = picks[Number(row.dataset.piece)];
      if (!availableSizes(pick.color).includes(size)) continue;
      pick.size = size;
      updateSizeOptions(row, pick);
    }
    message.textContent = picks.slice(0, checkoutOffer(product, selectedIndex()).qty).some((pick) => pick.size !== size)
      ? "Choose a different size for any colour where this size is unavailable." : "";
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const offer = checkoutOffer(product, selectedIndex());
    if (!offer || !live) return;
    const variants = picks.slice(0, offer.qty).map((pick) =>
      choices.find((choice) => choice.color === pick.color && choice.size === pick.size && choice.stock > 0));
    const missing = variants.findIndex((variant) => !variant);
    if (missing >= 0) {
      message.textContent = "Choose an available size for every bra.";
      variants.forEach((variant, unit) => {
        selection.querySelector(`[data-piece="${unit}"]`).classList.toggle("needs-size", !variant);
      });
      selection.querySelector(`[data-piece="${missing}"] [data-part="size"]:enabled`)?.focus();
      return;
    }
    if (!addPurchase(live, offer, variants, count, message)) return;
    if (event.submitter?.value === "checkout") goToCheckout();
    else openDialog("bag");
  });

  renderPieces();
}

function configureMalaysiaPurchase(product, form, initialColor, previewColour) {
  const colors = form.querySelector("[data-market-colors]");
  const sizes = form.querySelector("[data-market-sizes]");
  const price = form.querySelector(".detail-price");
  const message = form.querySelector(".purchase-message");
  const output = form.querySelector(".pack-count");
  const [minus, plus] = form.querySelectorAll("[data-qty-step]");
  const buttons = [...form.querySelectorAll("button[type=submit]")];
  let quantity = 1;
  let selectedColor = initialColor[0];
  let selectedSize = "";
  const choices = () => product.marketVariants.filter(({ colorKey }) => colorKey === selectedColor);
  const selected = () => choices().find(({ size }) => size === selectedSize);
  function refresh() {
    const variant = selected();
    const limit = Math.min(20, variant?.stock ?? 1);
    quantity = Math.min(quantity, limit);
    output.value = String(quantity);
    minus.disabled = quantity <= 1;
    plus.disabled = quantity >= limit;
    price.textContent = variant?.price != null ? money(variant.price) : "Harga belum tersedia";
    const canBuy = variant?.price != null;
    buttons.forEach((button) => { button.disabled = !canBuy; });
    buttons.at(-1).textContent = canBuy ? "Beli sekarang · " + money(variant.price * quantity) : "Beli sekarang";
    message.textContent = "";
  }
  function selectColor(key) {
    selectedColor = key;
    colors.querySelectorAll("input").forEach((input) => { input.checked = input.value === key; });
    const stockSizes = [...new Set(choices().map(({ size }) => size))];
    if (!stockSizes.includes(selectedSize)) selectedSize = stockSizes[0] ?? "";
    sizes.innerHTML = stockSizes.map((size) => `<label class="piece-pill"><input type="radio" name="market-size" value="${htmlText(size)}" ${size === selectedSize ? "checked" : ""}><span>${htmlText(size || "Satu saiz")}</span></label>`).join("");
    refresh();
  }
  colors.addEventListener("change", (event) => {
    selectColor(event.target.value);
    previewColour(event.target.value);
  });
  sizes.addEventListener("change", (event) => { selectedSize = event.target.value; refresh(); });
  minus.addEventListener("click", () => { quantity--; refresh(); });
  plus.addEventListener("click", () => { quantity++; refresh(); });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const variant = selected();
    if (variant?.price == null) return;
    if (addPurchase(liveCatalog.get(product.code), { id: null }, [variant], quantity, message)) {
      openDialog("bag");
    }
  });
  selectColor(selectedColor);
  return selectColor;
}
const CART_KEY = malaysia ? "velura_cart_my_v1" : "velura_cart_v1";

const storefrontCoupon = new URLSearchParams(location.search).get("coupon");
if (storefrontCoupon && /^[A-Za-z0-9_-]{2,40}$/.test(storefrontCoupon)) {
  const cart = readPurchaseCart();
  cart.coupon = storefrontCoupon.toUpperCase();
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
}

function readPurchaseCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
    return {
      lines: Array.isArray(saved.lines) ? saved.lines : [],
      coupon: typeof saved.coupon === "string" ? saved.coupon : "",
    };
  } catch {
    return { lines: [], coupon: "" };
  }
}

function addPurchase(live, offer, variants, count, message) {
  try {
    const saved = readPurchaseCart();
    const variantIds = variants.map((variant) => variant.id);
    const same = saved.lines.find((line) => line.productId === live.id && line.offerId === offer.id
      && Array.isArray(line.variantIds) && line.variantIds.join(",") === variantIds.join(","));
    if (same && same.count + count > 20) {
      message.textContent = "You can add up to 20 of this pack per order.";
      return false;
    }
    if (!same && saved.lines.length >= 30) {
      message.textContent = "Your bag has reached the 30-item limit.";
      return false;
    }
    const demand = new Map();
    for (const id of variantIds) demand.set(id, (demand.get(id) ?? 0) + count);
    for (const line of saved.lines.filter((entry) => entry.productId === live.id && Array.isArray(entry.variantIds))) {
      for (const id of line.variantIds) {
        if (demand.has(id)) demand.set(id, demand.get(id) + line.count);
      }
    }
    if (variants.some((variant) => demand.get(variant.id) > variant.stock)) {
      message.textContent = "There are not enough bras in that colour and size for this quantity and your current bag.";
      return false;
    }
    if (same) same.count += count;
    else saved.lines.push({ key: crypto.randomUUID(), productId: live.id, offerId: offer.id, variantIds, count });
    localStorage.setItem(CART_KEY, JSON.stringify(saved));
    saveBag();
    return true;
  } catch {
    message.textContent = "Your browser could not save the bag. Allow storage for this site and try again.";
    return false;
  }
}

function malaysiaCheckoutLines(lines) {
  return lines.map((line) => {
    const entry = liveCatalog.get(line.productId);
    const variant = entry?.variants.find(({ id }) => id === line.variantIds?.[0]);
    return variant?.price != null ? { id: variant.id, count: line.count, unitSen: Math.round(variant.price * 100) } : null;
  });
}

function malaysiaCheckoutMarkup(cart) {
  const lines = malaysiaCheckoutLines(cart);
  if (lines.some((line) => !line)) return "<p>Semak semula pilihan dalam beg sebelum membuat pesanan.</p>";
  const subtotal = lines.reduce((sum, { unitSen, count }) => sum + unitSen * count, 0) / 100;
  return `<form class="my-order-form" data-malaysia-checkout>
    <h3>Maklumat penghantaran</h3>
    <p>Jumlah barang: <strong>${money(subtotal)}</strong>. Pasukan Velura akan mengesahkan caj penghantaran sebelum penghantaran.</p>
    <label>Nama penerima<input name="name" autocomplete="name" minlength="2" maxlength="100" required></label>
    <label>Nombor telefon<input name="phone" type="tel" autocomplete="tel" maxlength="22" placeholder="+60" required></label>
    <label>Alamat penghantaran<input name="address" autocomplete="street-address" minlength="5" maxlength="250" required></label>
    <label>Bandar<input name="city" autocomplete="address-level2" minlength="2" maxlength="80" required></label>
    <label>Negeri<input name="state" autocomplete="address-level1" minlength="2" maxlength="80" required></label>
    <label>Poskod<input name="postcode" autocomplete="postal-code" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" required></label>
    <label>Catatan (pilihan)<textarea name="note" maxlength="500"></textarea></label>
    <p>Bayar semasa penghantaran</p>
    <button type="submit" class="button primary">Hantar pesanan</button>
    <p role="status" data-malaysia-order-status></p>
  </form>`;
}

document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!form.matches("[data-malaysia-checkout]")) return;
  event.preventDefault();
  const submit = form.querySelector("[type=submit]");
  if (submit.disabled) return;
  const status = form.querySelector("[data-malaysia-order-status]");
  const lines = malaysiaCheckoutLines(readPurchaseCart().lines);
  if (!lines.length || lines.some((line) => !line)) return;
  const requestId = form.dataset.requestId ||= crypto.randomUUID();
  submit.disabled = true;
  status.textContent = "Sedang menghantar pesanan…";
  try {
    const response = await fetch("/api/storefront/malaysia-orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), requestId, lines }),
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      status.textContent = result.reason === "changed" ? "Harga atau stok telah berubah. Muat semula halaman dan semak beg anda."
        : result.reason === "input" ? "Semak nombor telefon Malaysia, poskod dan alamat anda." : "Pesanan belum diterima. Cuba lagi.";
      return;
    }
    localStorage.removeItem(CART_KEY);
    saveBag();
    const bag = document.querySelector("#bag-contents");
    bag.innerHTML = `<p role="status">Pesanan diterima. Nombor pesanan: <strong>${htmlText(result.code)}</strong>.</p>`;
  } catch {
    status.textContent = "Sambungan terputus. Cuba lagi untuk menyemak pesanan anda.";
  } finally {
    submit.disabled = false;
  }
});

function goToCheckout() {
  location.assign("/checkout");
}
