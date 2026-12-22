"use strict";

const malaysia = document.cookie.split(";").some((entry) => entry.trim() === "velura_lang=ms");
const storefrontLocale = malaysia ? "ms-MY" : "en-PH";
const storefrontTitle = malaysia ? "VELURA | Pakaian Dalam Malaysia" : "VELURA | Intimates Philippines";
const marketSwitch = document.querySelector("[data-market-switch]");

document.documentElement.lang = storefrontLocale;
document.title = storefrontTitle;
const currentMarket = malaysia ? "ms" : "en";
const marketSummary = marketSwitch.querySelector("summary");
const marketLabel = malaysia ? "Pilih pasaran: Malaysia" : "Select market: Philippines";
marketSummary.setAttribute("aria-label", marketLabel);
marketSummary.title = marketLabel;
marketSwitch.querySelector("[data-market-flag]").src = malaysia ? "assets/flag-my.svg" : "assets/flag-ph.svg";
marketSwitch.querySelector(`[data-market="${currentMarket}"]`).setAttribute("aria-current", "true");
marketSwitch.addEventListener("toggle", () => {
  if (!marketSwitch.open) return;
  for (const link of marketSwitch.querySelectorAll("[data-market]")) {
    const destination = new URL(link.href);
    destination.search = location.search;
    destination.hash = location.hash;
    link.href = destination.href;
  }
});
document.addEventListener("click", (event) => {
  if (!marketSwitch.contains(event.target)) marketSwitch.open = false;
});
marketSwitch.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && marketSwitch.open) {
    marketSwitch.open = false;
    marketSummary.focus();
  }
});

const malayCopy = {
  "Skip to content": "Langkau ke kandungan",
  "Shop all": "Beli semua",
  "Home": "Utama",
  "Shop": "Kedai",
  "Shop this offer": "Lihat tawaran ini",
  "Front": "Depan",
  "Back": "Belakang",
  "Front fit": "Padanan dari depan",
  "Side view": "Pandangan sisi",
  "Back fit": "Padanan dari belakang",
  "Product front": "Bahagian depan produk",
  "Inside the cups": "Bahagian dalam cawan",
  "Fabric detail": "Perincian fabrik",
  "Previous photo": "Foto sebelumnya",
  "Next photo": "Foto seterusnya",
  "Previous video": "Video sebelumnya",
  "Next video": "Video seterusnya",
  "Open this video": "Buka video ini",
  "Product details": "Butiran produk",
  "1 bra": "1 helai bra",
  "Delivery": "Penghantaran",
  "Delivery & returns": "Penghantaran dan pemulangan",
  "Use the order number from your confirmation to track your order.": "Gunakan nombor pesanan daripada pengesahan anda untuk menjejak pesanan.",
  "Check the available sizes on the product page. Each style has its own size range.": "Semak saiz yang tersedia pada halaman produk. Setiap gaya mempunyai julat saiz tersendiri.",
  "When trying it on, the band should sit level and feel snug. The cups should sit against your body without gaping or spilling over. Adjust the straps so they sit comfortably.": "Semasa mencuba, pastikan jalur bra rata dan kemas. Cawan perlu rapat pada badan tanpa ruang longgar atau limpahan. Laraskan tali supaya selesa.",
  "Lace": "Renda",
  "Everyday": "Harian",
  "Sale": "Jualan",
  "Packs": "Pek",
  "Journal": "Jurnal",
  "About": "Tentang kami",
  "Search": "Cari",
  "Shopping bag": "Beg beli-belah",
  "Bag": "Beg",
  "Free shipping on selected bundles": "Penghantaran percuma untuk pek terpilih",
  "Cash on delivery": "Bayar semasa penghantaran",
  "Choose a featured slide": "Pilih slaid pilihan",
  "Stop automatic slideshow": "Hentikan tayangan automatik",
  "Start automatic slideshow": "Mulakan tayangan automatik",
  "Pause photo slideshow": "Jeda tayangan foto",
  "Play photo slideshow": "Mainkan tayangan foto",
  "Velura bundle offers": "Tawaran pek Velura",
  "Bundle offers": "Tawaran pek",
  "Bundle offer": "Tawaran pek",
  "Bundle": "Pek",
  "Buy bras, get free panties": "Beli bra, dapat seluar dalam percuma",
  "Compare packs": "Bandingkan pek",
  "Current promotions": "Promosi semasa",
  "Flash Sale": "Jualan Kilat",
  "Up to 70% off selected bra bundles.": "Diskaun untuk pek bra terpilih.",
  "Shop all offers": "Lihat semua tawaran",
  "Velura in motion": "Velura dalam video",
  "The AL62 bundle": "Pek AL62",
  "See the floral cups and wide side panels in motion.": "Lihat cawan bercorak bunga dan panel sisi lebar dalam video.",
  "Shop the AL62 offer": "Lihat tawaran AL62",
  "Find your fit": "Cari saiz yang sesuai",
  "Shop the collection": "Beli koleksi",
  "Sort by": "Isih mengikut",
  "Featured": "Pilihan",
  "Price: low to high": "Harga: rendah ke tinggi",
  "Price: high to low": "Harga: tinggi ke rendah",
  "Name A–Z": "Nama A–Z",
  "All styles": "Semua gaya",
  "Multi-buy offers": "Tawaran beli lebih",
  "Savings packs": "Pek jimat",
  "See how many pieces and gifts come with each pack.": "Lihat bilangan helai dan hadiah dalam setiap pek.",
  "Browse styles": "Lihat gaya",
  "Explore the collection": "Terokai koleksi",
  "Styles in the spotlight": "Gaya pilihan",
  "Previous": "Sebelumnya",
  "Next": "Seterusnya",
  "About Velura": "Tentang Velura",
  "Intimates for the way you dress every day.": "Pakaian dalam untuk gaya harian anda.",
  "Velura is an intimates shop for women in the Philippines. Our collection ranges from lace bras and front-close styles to simple everyday shapes.": "Velura ialah kedai pakaian dalam wanita. Koleksi kami merangkumi bra renda, bra dengan pengancing hadapan dan gaya harian yang ringkas.",
  "Compare the photos and size guides to find a style that suits you. With a Velura bundle, you can choose the colour and size of each bra separately.": "Bandingkan foto dan panduan saiz untuk mencari gaya yang sesuai. Dalam pek Velura, anda boleh memilih warna dan saiz setiap bra secara berasingan.",
  "Fit, fabric and care": "Padanan, fabrik dan penjagaan",
  "The Velura Journal": "Jurnal Velura",
  "Velura Journal": "Jurnal Velura",
  "Read article": "Baca artikel",
  "Free shipping": "Penghantaran percuma",
  "Available on selected bundles": "Tersedia untuk pek terpilih",
  "Returns & exchanges": "Pemulangan dan pertukaran",
  "Find the terms for your order": "Lihat terma untuk pesanan anda",
  "See payment options at checkout": "Lihat pilihan bayaran semasa daftar keluar",
  "Need help with an order?": "Perlukan bantuan dengan pesanan?",
  "Track an order or read our delivery and return policies.": "Jejaki pesanan atau baca dasar penghantaran dan pemulangan kami.",
  "Order support": "Bantuan pesanan",
  "Philippines · PHP ₱": "Malaysia · MYR RM",
  "Shop Velura": "Beli di Velura",
  "Customer care": "Khidmat pelanggan",
  "Fit guide": "Panduan saiz",
  "Delivery, payment & returns": "Penghantaran, bayaran dan pemulangan",
  "Contact": "Hubungi kami",
  "Search by style, colour, or code": "Cari mengikut gaya, warna atau kod",
  "Try AL62 or lace": "Cuba AL62 atau renda",
  "Your bag": "Beg anda",
  "Your bag is empty.": "Beg anda kosong.",
  "Regular price": "Harga biasa",
  "Shop now": "Beli sekarang",
  "Buy now": "Beli sekarang",
  "Add to bag": "Tambah ke beg",
  "Checkout": "Daftar keluar",
  "Checkout is temporarily unavailable.": "Daftar keluar tidak tersedia buat masa ini.",
  "Shipping calculated at checkout": "Kos penghantaran dikira semasa daftar keluar",
  "Delivery policy": "Dasar penghantaran",
  "Returns and exchanges": "Pemulangan dan pertukaran",
  "Track an order": "Jejaki pesanan",
};

function marketText(text) {
  return malaysia && Object.hasOwn(malayCopy, text) ? malayCopy[text] : text;
}

function translateMarketCopy(root) {
  if (!malaysia) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.data.trim();
    const translated = marketText(text);
    if (translated !== text) node.data = node.data.replace(text, translated);
  }
  for (const element of root.querySelectorAll("[aria-label], [placeholder], [title], [alt]")) {
    for (const attribute of ["aria-label", "placeholder", "title", "alt"]) {
      const text = element.getAttribute(attribute);
      if (text !== null && marketText(text) !== text) element.setAttribute(attribute, marketText(text));
    }
  }
}

if (malaysia) {
  document.querySelector(".video-offer").replaceChildren();
  document.querySelector("#footer-hotlines").replaceChildren();
  translateMarketCopy(document.body);
}
