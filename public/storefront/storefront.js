"use strict";

const feedbackExamples = {
  al62: [
    [5, 5, "sand", "Floral cup close-up", "Ang floral pattern ang unang mapapansin. The fabric-detail view makes it easier to see the stitching."],
    [4, 3, "taupe", "Side coverage", "Useful ang side view kapag gusto mong tingnan kung gaano kalapad ang band sa gilid."],
    [5, 4, "sand", "Warm beige in front", "The front view shows how the wide straps sit next to the neckline."],
    [4, 6, "black", "Check the back too", "Magandang tingnan ang back view bago pumili. The front photo alone does not show the band shape."],
    [5, 2, "sand", "Inside the cup", "The inside photo shows the cup shape and inner lining in the same view."],
    [4, 1, "taupe", "Picking a colour", "Compare Warm Beige and Taupe in the same front angle before choosing."],
    [5, 3, "black", "Strap placement", "The side angle helps show where the wide strap meets the cup."],
    [4, 5, "taupe", "Lace texture", "Zoom in on the floral surface if the texture under a fitted top matters to you."]
  ],
  al23: [
    [5, 6, "teal", "The lace back", "The back photo is the easiest way to see how much of the panel is covered in lace."],
    [4, 4, "sand", "Scoop neckline", "The lace trim sits high in the front photo. Compare it with the neckline of the tops you wear."],
    [5, 1, "teal", "Deep Teal colour", "Deep Teal and Black look quite different in the same product angle."],
    [4, 2, "black", "Fixed cup shape", "Check the inside view to see the cup construction before selecting your size."],
    [5, 5, "rose", "The lace border", "Mas kita ang pattern sa close-up. Use it to compare the trim with the lace at the back."],
    [4, 3, "sand", "Side band depth", "The side image shows the band depth better than the straight-on photo."],
    [5, 4, "teal", "Front fit on the model", "The scoop and the broad straps are both visible in the front fit picture."],
    [4, 6, "black", "Back under a top", "If your top has a low back, check where the lace panel sits in this rear angle."]
  ],
  al03: [
    [5, 5, "sand", "Ribbed finish", "The close-up makes the fine ribs visible. You can compare the texture across the colour options."],
    [4, 3, "mocha", "Side silhouette", "The side photo helps show the curve of the cups and where the band starts."],
    [5, 1, "sand", "Adjustable straps", "The front product shot shows the strap adjusters and where the straps attach."],
    [4, 4, "black", "Neckline depth", "A useful reference for checking how low the front sits before choosing a top."],
    [5, 2, "sand", "Cup interior", "The inside-cup shot gives a clearer view of the cup shape than the on-model front photo."],
    [4, 6, "mocha", "Back view before choosing", "Tingnan din ang likod if the back neckline of your top sits low."],
    [5, 4, "ivory", "Ivory and Beige", "Compare the lighter colourways in the same pose to see the difference in tone."],
    [4, 5, "black", "Texture under a fitted top", "The ribbing is visible up close. Consider whether you want a textured or smooth finish."]
  ],
  dg01: [
    [5, 5, "nude", "Four front snaps", "The detailed front image makes the row of four snaps easy to see."],
    [4, 6, "sage", "Smooth U-back", "The rear angle shows how the smooth back differs from the lace front."],
    [5, 4, "sage", "Scalloped lace", "The scalloped edge is visible around the neckline in the model photo."],
    [4, 2, "nude", "Inside view of the front", "The inside photo is useful for comparing the lining with the outside lace."],
    [5, 1, "sage", "Sage next to nude", "The same flat product photo makes it easy to compare Sage Green with Peach Nude."],
    [4, 3, "black", "Check the side fit", "The side angle gives a better idea of the strap width and band height."],
    [5, 4, "nude", "Front closure placement", "Kita sa front view kung saan nakapuwesto ang snaps when worn."],
    [4, 5, "black", "Lace versus lining", "Zoom in on the lace and switch to the inside view for a better look at both surfaces."]
  ],
  dg15: [
    [5, 4, "gray", "Contrast V-neck", "The model photo shows how the contrast stripes trace the V and the lower edge."],
    [4, 3, "black", "Side angle of the band", "The side view makes the shape and height of the underband easier to judge."],
    [5, 1, "gray", "Slate Gray and cream", "Use the straight-on photos to compare the contrast of the stripes in each colour."],
    [4, 6, "gray", "Back with an open neckline", "Check the back view if you plan to wear a top with a wide or low back."],
    [5, 5, "cream", "Contrast trim detail", "The detail photo shows where the darker trim meets the lighter fabric."],
    [4, 2, "gray", "Look at the inside first", "The inside angle is useful for checking the shape and the cup lining."],
    [5, 4, "cream", "Front view under a V-neck", "Compare the depth of the V here with the neckline of an outfit you own."],
    [4, 5, "black", "Picking an everyday colour", "Swatch Beige-toned Cream and Black, then compare the same detail shot to see the edges clearly."]
  ]
};

const journalPosts = [
  {
    id: "fit", product: "al62", shot: 4, title: "Three checks for your bra fit",
    intro: "A short fitting-room check for the band, cups and straps.",
    paragraphs: [
      "Start with the band. It should sit level around your body and feel comfortably snug when you breathe and move.",
      "Check the cups from the front and side. Look for gaps or spilling around the edges. Adjust the straps last, just enough to sit securely without digging in. Recheck the fit when you raise your arms."
    ]
  },
  {
    id: "closures", product: "dg01", shot: 5, title: "Front closure or back closure?",
    intro: "Use the front and back photos to compare how the two closures are positioned.",
    paragraphs: [
      "A front closure brings the fastening to the centre of the cups. Look at the detail photo to see the fastening itself and where it sits.",
      "With a back closure, look at the back photo for the position and width of the fastening. If you wear low-backed tops, compare where both the band and straps would show."
    ]
  },
  {
    id: "care", product: "al23", shot: 6, title: "Caring for your lace bras",
    intro: "Check the care label and protect the details you want to keep looking new.",
    paragraphs: [
      "Follow the garment’s care label first. If it permits a machine wash, fasten any hooks and put the bra in a wash bag to protect the lace from snagging on other garments.",
      "Reshape the cups gently after washing and follow the label’s drying instructions. Store molded cups without folding one cup into the other."
    ]
  },
  {
    id: "packs", product: "al03", shot: 1, title: "How to choose a Velura pack",
    intro: "Compare the number of bras, the gifts, shipping and sizes before checking out.",
    paragraphs: [
      "Read what each bundle includes. One pack can include extra bras while another includes panties. Review the final price and shipping in checkout.",
      "If you are buying a style for the first time, compare the photos and size guidance for that specific bra. Choose the colour and size of each bra before placing the order."
    ]
  }
];

function feedbackMarkup(product) {
  const examples = feedbackExamples[product.id];
  return `<section class="product-feedback" aria-labelledby="feedback-title">
    <div class="section-heading merch-heading">
      <div><p class="eyebrow">Sample feedback</p><h2 id="feedback-title">Ratings &amp; comments</h2></div>
    </div>
    <p class="feedback-notice"><strong>Examples only.</strong> These comments and star ratings are for preview. Images are from the Velura catalog, and no customer ratings have been collected here.</p>
    <div class="feedback-toolbar">
      <div class="filters" role="group" aria-label="Filter example ratings">
        <button type="button" data-feedback-rating="all" aria-pressed="true">All examples</button>
        ${[5, 4, 3, 2, 1].map((rating) => `<button type="button" data-feedback-rating="${rating}" aria-pressed="false">${rating} ${rating === 1 ? "star" : "stars"}</button>`).join("")}
      </div>
      <p class="feedback-count" aria-live="polite">${examples.length} examples</p>
    </div>
    <div class="feedback-grid">
      ${examples.map(([stars, number, colourId, title, text], index) => {
        const color = product.colors.find((entry) => entry[0] === colourId);
        const view = views.find((entry) => entry.number === number);
        return `<article class="feedback-card" data-stars="${stars}">
          <div class="sample-top"><span class="sample-stars" role="img" aria-label="Sample rating, ${stars} out of 5 stars"><span aria-hidden="true">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</span></span><span class="sample-label">Sample</span></div>
          <h3>${title}</h3><p>${text}</p>
          <button class="feedback-image" type="button" data-feedback-photo="${index}" aria-label="Enlarge catalog image, ${view.label}, ${color[1]}">
            <img src="${photo(product, color, number + "-thumb")}" width="72" height="84" alt="" loading="lazy">
            <span>Catalog photo</span>
          </button>
        </article>`;
      }).join("")}
    </div>
    <p class="feedback-empty" hidden>No information available for this rating.</p>
  </section>`;
}

function setupFeedback(product) {
  const section = detail.querySelector(".product-feedback");
  const cards = [...section.querySelectorAll(".feedback-card")];
  const filters = [...section.querySelectorAll("[data-feedback-rating]")];
  const empty = section.querySelector(".feedback-empty");
  const count = section.querySelector(".feedback-count");
  section.addEventListener("click", (event) => {
    const filter = event.target.closest("[data-feedback-rating]");
    if (filter) {
      const rating = filter.dataset.feedbackRating;
      let shown = 0;
      for (const card of cards) {
        card.hidden = rating !== "all" && card.dataset.stars !== rating;
        if (!card.hidden) shown++;
      }
      filters.forEach((button) => button.setAttribute("aria-pressed", button === filter));
      empty.hidden = shown > 0;
      count.textContent = shown ? shown + (shown === 1 ? " example" : " examples") : empty.textContent;
      count.classList.toggle("visually-hidden", shown === 0);
    }
    const attachment = event.target.closest("[data-feedback-photo]");
    if (attachment) {
      const index = Number(attachment.dataset.feedbackPhoto);
      const [, number, colourId] = feedbackExamples[product.id][index];
      const color = product.colors.find((entry) => entry[0] === colourId);
      const image = document.querySelector("#feedback-full-image");
      const view = views.find((entry) => entry.number === number);
      image.src = photo(product, color, number);
      image.alt = product.name + " · " + color[1] + " · " + view.label;
      openDialog("feedback-photo");
    }
  });
}

function renderSaleShelves() {
  const gifts = catalog.filter((product) => product.offers.at(-1).label.toLowerCase().includes("panti"));
  const flash = catalog.filter((product) => product.offers.at(-1).badge);
  const bundles = malaysia ? catalog.filter((product) => product.offers.some(({ qty }) => qty > 1)) : catalog;
  const shelves = [["gift-grid", gifts], ["flash-grid", flash], ["bundle-grid", bundles]];
  for (const [id, products] of shelves) {
    const shelf = document.getElementById(id);
    if (malaysia && products.length === 0) shelf.closest("section").hidden = true;
    shelf.innerHTML = products.map((product, index) => {
      const pose = id === "gift-grid" || (id === "bundle-grid" && index % 2) ? "alternate" : "editorial";
      return productCard(product, "bundle", pose, id === "gift-grid");
    }).join("");
  }
  const product = find("al62");
  if (!product) {
    document.querySelector("#sale-video").hidden = true;
    return;
  }
  const offer = product.offers.at(-1);
  const title = storefrontAppearance?.motion?.title;
  document.querySelector("#sale-video-heading").textContent = title || (offer.badge ? offer.badge + " the AL62 bundle" : malaysia ? "AL62" : "The AL62 bundle");
  document.querySelector(".video-offer").innerHTML = `<span class="video-price">${offerPriceMarkup(offer)}</span><span>${htmlText(offer.label)}${offer.shipping === 0 ? " · Free shipping" : ""}</span>`;
}

function renderStoreHotlines(hotlines) {
  if (!Array.isArray(hotlines)) return;
  const links = hotlines.filter((number) => typeof number === "string").map((number) => {
    const digits = number.replace(/[^\d+]/g, "");
    if (!/^(?:0\d{10}|\+63\d{10})$/.test(digits)) return null;
    const link = document.createElement("a");
    link.href = "tel:" + (digits.startsWith("0") ? "+63" + digits.slice(1) : digits);
    link.textContent = number;
    const item = document.createElement("li");
    item.append(link);
    return item;
  }).filter(Boolean);
  document.querySelector("#footer-hotlines").replaceChildren(...links);
}

function setupVideoCarousel() {
  const section = document.querySelector("#sale-video");
  const track = section.querySelector(".sale-video-track");
  const motion = storefrontAppearance?.motion;
  if (motion) {
    section.hidden = !motion.enabled || !motion.clips.length;
    if (section.hidden) return;
    for (const [selector, value] of [
      [".sale-video-head .eyebrow", motion.label],
      [".sale-video-copy .eyebrow", motion.eyebrow],
      [".sale-video-description", motion.description],
      [".sale-video-copy .button", motion.buttonText],
    ]) {
      if (value) section.querySelector(selector).textContent = value;
    }
    if (motion.buttonLink) section.querySelector(".sale-video-copy .button").href = motion.buttonLink;
    track.replaceChildren(...motion.clips.map((clip) => {
      const figure = document.createElement("figure");
      figure.className = "sale-video-slide";
      const video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.preload = "none";
      video.width = 432;
      video.height = 768;
      if (clip.poster) video.poster = clip.poster;
      video.setAttribute("aria-label", clip.caption);
      const src = new URL(clip.src, location.href);
      if (clip.start || clip.end !== null) src.hash = "t=" + clip.start + (clip.end === null ? "" : "," + clip.end);
      video.src = src.href;
      const caption = document.createElement("figcaption");
      caption.textContent = clip.caption;
      figure.append(video, caption);
      return figure;
    }));
  }
  const slides = [...track.querySelectorAll(".sale-video-slide")];
  const videos = [...track.querySelectorAll("video")];
  const prev = section.querySelector('[data-video-step="-1"]');
  const next = section.querySelector('[data-video-step="1"]');
  function updateButtons() {
    prev.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  }
  for (const button of [prev, next]) {
    button.addEventListener("click", () => {
      if (slides.length < 2) return;
      const width = slides[1].offsetLeft - slides[0].offsetLeft;
      track.scrollBy({ left: width * Number(button.dataset.videoStep), behavior: reducedMotion.matches ? "instant" : "smooth" });
    });
  }
  track.addEventListener("scroll", updateButtons, { passive: true });
  new ResizeObserver(updateButtons).observe(track);
  const visibility = new IntersectionObserver((items) => {
    for (const item of items) if (item.intersectionRatio < 0.5) item.target.pause();
  }, { root: track, threshold: [0.5] });
  for (const video of videos) {
    visibility.observe(video);
    video.addEventListener("play", () => {
      for (const other of videos) if (other !== video) other.pause();
    });
  }
  updateButtons();
}

function setupSpotlight() {
  const rail = document.querySelector("#featured-rail");
  const stage = rail.parentElement;
  let index = 0;
  let revision = 0;
  const slotProducts = () => [-1, 0, 1].map((step) => catalog[(index + step + catalog.length) % catalog.length]);

  async function render(direction = 0) {
    const target = ++revision;
    const positions = slotProducts();
    if (direction && !reducedMotion.matches) {
      await Promise.all(positions.map((product) => {
        const colour = product.colors.find((entry) => entry[0] === activeCardColors.get(product.id)) || product.colors[0];
        const image = new Image();
        image.src = cardModelPhoto(product, colour, "editorial");
        return image.decode().catch(() => {});
      }));
      if (target !== revision) return;
      stage.querySelector(".spotlight-outgoing")?.remove();
      const old = rail.cloneNode(true);
      old.removeAttribute("id");
      old.classList.add("spotlight-outgoing");
      old.inert = true;
      old.setAttribute("aria-hidden", "true");
      rail.after(old);
      const exit = old.animate([
        { opacity: 1, transform: "translateX(0)" },
        { opacity: 0, transform: `translateX(${-direction * 28}px)` },
      ], { duration: 280, easing: "ease-out", fill: "forwards" });
      exit.finished.finally(() => old.remove()).catch(() => {});
      rail.getAnimations().forEach((animation) => animation.cancel());
      rail.animate([
        { opacity: 0, transform: `translateX(${direction * 28}px)` },
        { opacity: 1, transform: "translateX(0)" },
      ], { duration: 310, easing: "ease-out" });
    }
    rail.innerHTML = positions.map((product, position) =>
      `<div class="spotlight-item ${position === 1 ? "current" : "neighbour"}">${productCard(product, malaysia ? "style" : "bundle", "editorial")}</div>`
    ).join("");
    translateMarketCopy(rail);
    document.querySelector("#featured-status").textContent = (malaysia ? "Gaya pilihan: " : "In the spotlight: ") + catalog[index].name;
  }

  for (const button of document.querySelectorAll("[data-feature-step]")) {
    button.addEventListener("click", () => {
      const step = Number(button.dataset.featureStep);
      index = (index + step + catalog.length) % catalog.length;
      render(step);
    });
  }
  render();
}

function renderJournalAndSupport() {
  const dialog = document.querySelector("#article-dialog");
  const journal = document.querySelector("#journal-grid");
  const posts = malaysia ? catalog.map((product) => ({
    id: product.id, product: product.id, title: product.name, intro: product.description,
    paragraphs: [product.overview],
  })) : journalPosts.filter((post) => find(post.product));
  if (malaysia && !posts.length) journal.closest("section").hidden = true;
  if (malaysia) {
    document.querySelector("#journal-heading").textContent = "Kenali koleksi Velura";
    document.querySelector("#journal .eyebrow").textContent = "Panduan koleksi";
  }
  journal.innerHTML = posts.map((post) => {
    const product = find(post.product);
    return `<article class="journal-card">
      <button type="button" class="journal-entry" data-journal-post="${post.id}">
        <img src="${malaysia ? cardModelPhoto(product, product.colors[0], "editorial") : photo(product, product.colors[0], post.shot + "-mobile")}" loading="lazy" alt="" width="520" height="694">
        <span class="journal-copy"><strong>${post.title}</strong><span>${post.intro}</span><span class="merch-link">${malaysia ? "Lihat butiran" : "Read article"}</span></span>
      </button>
    </article>`;
  }).join("");
  journal.addEventListener("click", (event) => {
    const button = event.target.closest("[data-journal-post]");
    if (!button) return;
    const post = journalPosts.find((entry) => entry.id === button.dataset.journalPost);
    if (malaysia) {
      location.hash = detailsUrl(find(post.product));
      return;
    }
    dialog.querySelector("#article-title").textContent = post.title;
    dialog.querySelector("#article-body").innerHTML = post.paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join("");
    openDialog("article");
  });
  document.querySelector("#support-links").innerHTML = `
    <li><a href="/track"><strong>Track an order</strong></a></li>
    <li><a href="/policy/shipping"><span>Delivery policy</span></a></li>
    <li><a href="/policy/returns"><span>Returns and exchanges</span></a></li>`;
}

function applyHomeCopy(homeCopy) {
  if (!homeCopy) return;
  const targets = {
    shippingNote: ".announcement-group a",
    paymentNote: ".announcement-group span:nth-child(3)",
    giftsTitle: "#gifts-heading",
    flashTitle: "#flash-heading",
    flashNote: "#flash-sale .section-note",
    collectionTitle: "#collection-heading",
    packsTitle: "#bundles-heading",
    packsNote: "#bundles .section-note",
    featuredTitle: "#featured-heading",
    aboutTitle: "#about-heading",
    aboutText: ".about-copy > p:nth-of-type(2)",
    journalTitle: "#journal-heading",
  };
  for (const [key, selector] of Object.entries(targets)) {
    if (homeCopy[key]) document.querySelectorAll(selector).forEach((element) => { element.textContent = homeCopy[key]; });
  }
  if (homeCopy.aboutImage) document.querySelector(".about-photo img").src = homeCopy.aboutImage;
}

function setupStorefront() {
  applyHomeCopy(storefrontAppearance?.home);
  renderSaleShelves();
  if (!document.querySelector("#sale-video").hidden) setupVideoCarousel();
  if (catalog.length) setupSpotlight();
  else document.querySelector("#featured").hidden = true;
  renderJournalAndSupport();
}

function setupStickyMenu() {
  const header = document.querySelector('.header');
  const nav = header.querySelector('.main-nav');
  const bag = header.querySelector('.bag-icon');
  const stacked = window.matchMedia('(max-width: 760px)');
  const root = document.documentElement;
  function measure() {
    const bounds = header.getBoundingClientRect();
    const rowTop = Math.min(nav.getBoundingClientRect().top, bag.getBoundingClientRect().top);
    const offset = stacked.matches ? rowTop - bounds.top : 0;
    root.style.setProperty('--shop-nav-offset', offset + 'px');
    root.style.setProperty('--shop-header-visible', (bounds.height - offset) + 'px');
  }
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(header);
  observer.observe(nav);
  observer.observe(bag);
  stacked.addEventListener('change', measure);
}

setupStickyMenu();
