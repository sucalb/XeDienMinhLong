/**
 * app.js – Xe Điện Minh Long
 * Structure:
 *   Store       – read/write localStorage safely
 *   Cart        – cart lines (sku + color + qty) and add-on services
 *   CompareList – up to 3 bikes to compare
 *   UI          – shared header, mini cart, compare bar, modals, toast
 *   Pages       – one init function per page (picked by <main data-page="...">)
 */
"use strict";

/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const vnd = n => Math.round(n).toLocaleString("vi-VN") + "đ";
const million = n => (n / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " triệu";
const query = name => new URLSearchParams(location.search).get(name);
const plain = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const bySku = sku => BIKES.find(b => b.sku === sku);
const categoryOf = key => CATEGORIES.find(c => c.key === key);
const img = b => "assets/images/products/" + b.image;
const discount = b => b.listPrice ? Math.round((1 - b.price / b.listPrice) * 100) : 0;
const monthly = (price, prepay = 0.3, months = 12) => Math.ceil(price * (1 - prepay) / months / 1000) * 1000;
const isBike = b => b.category !== "accessory";
const stars = r => "★★★★★".slice(0, Math.round(r)) + "☆☆☆☆☆".slice(0, 5 - Math.round(r));

class Store {
  static get(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; } catch (e) { return fallback; }
  }
  static set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ } }
}

/* ---------- Cart ---------- */
const SERVICES = [
  { id: "warranty", name: "Bảo hành mở rộng thêm 12 tháng", note: "Áp dụng cho động cơ, bộ điều khiển và pin", price: 390000 },
  { id: "care", name: "Gói bảo dưỡng tại nhà 12 tháng", note: "Kỹ thuật viên đến tận nhà 3 lần/năm", price: 250000 }
];
class Cart {
  constructor() { this.key = "minhlong.cart"; }
  get lines() { return Store.get(this.key, []).filter(l => bySku(l.sku)); }
  save(lines) { Store.set(this.key, lines); UI.refreshBadges(); }
  add(sku, qty = 1, color) {
    const bike = bySku(sku); color = color || bike.colors[0];
    const lines = this.lines, hit = lines.find(l => l.sku === sku && l.color === color);
    if (hit) hit.qty += qty; else lines.push({ sku, color, qty });
    this.save(lines);
    UI.toast(`Đã thêm <b>${esc(bike.name)}</b> (${esc(color)}) vào giỏ <a href="cart.html">Xem giỏ hàng</a>`);
  }
  setQty(index, qty) { const lines = this.lines; if (!lines[index]) return; lines[index].qty = Math.max(1, Math.min(10, qty)); this.save(lines); }
  remove(index) { const lines = this.lines; lines.splice(index, 1); this.save(lines); }
  clear() { this.save([]); Store.set("minhlong.services", []); }
  get count() { return this.lines.reduce((n, l) => n + l.qty, 0); }
  get bikeCount() { return this.lines.filter(l => isBike(bySku(l.sku))).reduce((n, l) => n + l.qty, 0); }
  get subtotal() { return this.lines.reduce((s, l) => s + bySku(l.sku).price * l.qty, 0); }
  get services() { return this.bikeCount ? Store.get("minhlong.services", []) : []; }
  set services(ids) { Store.set("minhlong.services", ids); }
  get serviceTotal() { return SERVICES.filter(s => this.services.includes(s.id)).reduce((t, s) => t + s.price * this.bikeCount, 0); }
  shipping(method, city) {
    if (!this.count || method === "store") return 0;
    if (this.bikeCount) return !city || city === "hn" ? 0 : 300000 * this.bikeCount;  // chưa chọn tỉnh thì chưa tính
    return this.subtotal >= 500000 ? 0 : 30000;  // chỉ có phụ kiện
  }
}

/* ---------- Compare ---------- */
class CompareList {
  constructor() { this.key = "minhlong.compare"; }
  get items() { return Store.get(this.key, []).filter(bySku); }
  has(sku) { return this.items.includes(sku); }
  toggle(sku) {
    let items = this.items;
    if (items.includes(sku)) items = items.filter(s => s !== sku);
    else if (items.length >= 3) { UI.toast("Chỉ so sánh tối đa 3 xe cùng lúc"); return false; }
    else items.push(sku);
    Store.set(this.key, items); UI.renderCompareBar(); return true;
  }
  clear() { Store.set(this.key, []); UI.renderCompareBar(); }
}

const cart = new Cart();
const compare = new CompareList();

/* ---------- Shared UI ---------- */
const UI = {
  init() {
    this.refreshBadges();
    this.markCurrentNav();
    this.renderCompareBar();
    const q = query("q"); if (q && $("#searchInput")) $("#searchInput").value = q;

    document.addEventListener("click", e => {
      const btn = e.target.closest("[data-action]");
      if (btn) this.handleAction(btn.dataset.action, btn, e);
      if (e.target.classList.contains("drawer") || e.target.classList.contains("modal")) this.closeAll();
      const addBtn = e.target.closest("[data-add]");
      if (addBtn) cart.add(addBtn.dataset.add);
    });
    document.addEventListener("change", e => {
      if (e.target.matches("[data-compare]")) {
        if (!compare.toggle(e.target.dataset.compare)) e.target.checked = false;
      }
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") this.closeAll(); });
    $("#testRideForm").addEventListener("submit", e => this.submitTestRide(e));
    $("#testRideStore").innerHTML = SHOWROOMS.map(s => `<option>${s.name} – ${s.address}</option>`).join("");
  },
  handleAction(action, btn) {
    if (action === "menu") $("#mainNav").classList.toggle("is-open");
    if (action === "search") { $("#searchBar").classList.toggle("is-open"); $("#searchInput").focus(); }
    if (action === "minicart") this.openMiniCart();
    if (action === "compare" || action === "compare-open") this.openCompare();
    if (action === "compare-clear") { compare.clear(); $$("[data-compare]").forEach(c => (c.checked = false)); }
    if (action === "compare-remove") { compare.toggle(btn.dataset.sku); $$(`[data-compare="${btn.dataset.sku}"]`).forEach(c => (c.checked = false)); }
    if (action === "close") this.closeAll();
    if (action === "test-ride") this.openTestRide(btn.dataset.sku);
  },
  markCurrentNav() {
    const file = location.pathname.split("/").pop() || "index.html";
    $$(".mainnav a").forEach(a => { if (a.getAttribute("href") === file) a.classList.add("is-current"); });
  },
  refreshBadges() {
    const c = cart.count, n = compare.items.length;
    $("#cartBadge").textContent = c || ""; $("#compareBadge").textContent = n || "";
  },
  toast(html) {
    const t = $("#toast"); t.innerHTML = html; t.classList.add("is-on");
    clearTimeout(this._t); this._t = setTimeout(() => t.classList.remove("is-on"), 3200);
  },
  closeAll() { $$(".drawer, .modal").forEach(m => { m.classList.remove("is-open"); m.setAttribute("aria-hidden", "true"); }); },
  open(id) { this.closeAll(); const m = $(id); m.classList.add("is-open"); m.setAttribute("aria-hidden", "false"); },

  openMiniCart() {
    const lines = cart.lines;
    $("#miniCartBody").innerHTML = lines.length ? lines.map(l => {
      const b = bySku(l.sku);
      return `<div class="mini-line"><img src="${img(b)}" alt=""><div><a href="product.html?sku=${b.sku}">${esc(b.name)}</a><small>${esc(l.color)} · SL ${l.qty}</small><b>${vnd(b.price * l.qty)}</b></div></div>`;
    }).join("") : '<p class="muted" style="padding:24px 0">Chưa có sản phẩm nào trong giỏ.</p>';
    $("#miniCartFoot").innerHTML = lines.length
      ? `<div class="sum-row"><span>Tạm tính</span><b>${vnd(cart.subtotal)}</b></div><a class="btn btn--ghost btn--block" href="cart.html">Xem giỏ hàng</a><a class="btn btn--yellow btn--block" href="checkout.html">Đặt hàng</a>`
      : '<a class="btn btn--navy btn--block" href="search.html">Xem các mẫu xe</a>';
    this.open("#miniCart");
  },

  renderCompareBar() {
    const items = compare.items;
    $("#compareItems").innerHTML = items.map(sku => {
      const b = bySku(sku);
      return `<span class="cmp-pill"><img src="${img(b)}" alt="">${esc(b.name.split(" ").slice(0, 3).join(" "))}<button type="button" data-action="compare-remove" data-sku="${sku}" aria-label="Bỏ">×</button></span>`;
    }).join("") + (items.length < 3 ? `<span class="muted" style="color:#9fb0c6;align-self:center">Chọn thêm ${3 - items.length} xe để so sánh</span>` : "");
    $("#compareBar").classList.toggle("is-on", items.length > 0);
    document.body.classList.toggle("has-compare", items.length > 0);
    this.refreshBadges();
  },
  openCompare() {
    const list = compare.items.map(bySku);
    if (list.length < 2) { this.toast("Hãy tích chọn ít nhất 2 xe (ô “So sánh” trên mỗi xe)"); return; }
    const keys = [...new Set(list.flatMap(b => Object.keys(b.specs)))];
    const maxRange = Math.max(...list.map(b => b.range || 0)), minPrice = Math.min(...list.map(b => b.price));
    const row = (label, cell) => `<tr><th>${label}</th>${list.map(cell).join("")}</tr>`;
    $("#compareTable").innerHTML = `<div style="overflow-x:auto"><table class="cmp-table">
      ${row("", b => `<td><img src="${img(b)}" alt=""><a href="product.html?sku=${b.sku}"><b>${esc(b.name)}</b></a></td>`)}
      ${row("Giá bán", b => `<td class="${b.price === minPrice ? "best" : ""}">${vnd(b.price)}</td>`)}
      ${row("Trả góp từ", b => `<td>${vnd(monthly(b.price))}/tháng</td>`)}
      ${keys.map(k => row(k, b => `<td class="${k === "Quãng đường" && b.range === maxRange ? "best" : ""}">${esc(b.specs[k] || "–")}</td>`)).join("")}
      ${row("", b => `<td><button class="btn btn--yellow btn--sm" data-add="${b.sku}">Thêm vào giỏ</button></td>`)}
    </table></div>`;
    this.open("#compareModal");
  },
  openTestRide(sku) {
    const b = bySku(sku);
    $("#testRideBike").textContent = "Mẫu xe: " + b.name;
    $("#testRideForm").dataset.sku = sku;
    $("#testRideForm [name=date]").min = new Date().toISOString().slice(0, 10);
    $("#testRideError").textContent = "";
    this.open("#testRideModal");
  },
  submitTestRide(e) {
    e.preventDefault();
    const f = e.target, err = $("#testRideError");
    if (f.name.value.trim().length < 2) return (err.textContent = "Vui lòng nhập họ tên.");
    if (!/^0\d{9}$/.test(f.phone.value.replace(/\s/g, ""))) return (err.textContent = "Số điện thoại gồm 10 số, bắt đầu bằng 0.");
    if (!f.date.value) return (err.textContent = "Vui lòng chọn ngày đến showroom.");
    this.closeAll(); f.reset();
    this.toast("Đã nhận lịch lái thử. Showroom sẽ gọi xác nhận trong 30 phút!");
  }
};

/* ---------- Card template ---------- */
function bikeCard(b) {
  const d = discount(b);
  const specs = isBike(b) ? `<div class="bike-card__specs"><span class="chip">${b.range} km</span><span class="chip">${b.speed} km/h</span><span class="chip">${esc(b.specs["Pin"].split(" – ")[0].replace("Lithium ", ""))}</span></div>` : "";
  const inst = isBike(b) ? `<span class="bike-card__installment">Trả góp ${vnd(monthly(b.price))}/tháng</span>` : "";
  const cmp = isBike(b) ? `<label class="compare-check"><input type="checkbox" data-compare="${b.sku}" ${compare.has(b.sku) ? "checked" : ""}> So sánh</label>` : "";
  return `<article class="bike-card">
    <a class="bike-card__media" href="product.html?sku=${b.sku}"><img src="${img(b)}" alt="${esc(b.name)}" loading="lazy">
      ${b.badge ? `<span class="bike-card__badge">${b.badge}</span>` : ""}${d ? `<span class="bike-card__badge bike-card__badge--sale">-${d}%</span>` : ""}</a>
    <div class="bike-card__body">
      <span class="bike-card__brand">${esc(b.brand)}</span>
      <a class="bike-card__title" href="product.html?sku=${b.sku}">${esc(b.name)}</a>
      ${specs}
      <div class="price"><b>${vnd(b.price)}</b>${b.listPrice ? `<s>${vnd(b.listPrice)}</s>` : ""}</div>
      ${inst}
      <div class="bike-card__actions"><button class="btn btn--navy btn--sm" type="button" data-add="${b.sku}">Thêm vào giỏ</button>${cmp}</div>
    </div></article>`;
}
const renderGrid = (el, list) => { el.innerHTML = list.map(bikeCard).join(""); };
function sortBikes(list, mode) {
  const s = list.slice();
  const fn = { "price-asc": (a, b) => a.price - b.price, "price-desc": (a, b) => b.price - a.price,
    "range": (a, b) => (b.range || 0) - (a.range || 0), "new": (a, b) => (b.badge === "Mới") - (a.badge === "Mới"),
    "popular": (a, b) => b.sold - a.sold }[mode];
  return fn ? s.sort(fn) : s;
}

/* ---------- Pages ---------- */
const Pages = {
  home() {
    // hero slider
    const slides = $$(".hero__slide"), dots = $(".hero__dots"); let i = 0, timer;
    slides.forEach((_, k) => dots.insertAdjacentHTML("beforeend", `<button type="button" aria-label="Slide ${k + 1}"></button>`));
    const show = k => { i = (k + slides.length) % slides.length; slides.forEach((s, n) => s.classList.toggle("is-active", n === i));
      $$("button", dots).forEach((d, n) => d.classList.toggle("is-on", n === i)); clearInterval(timer); timer = setInterval(() => show(i + 1), 5500); };
    $$("button", dots).forEach((d, n) => d.addEventListener("click", () => show(n)));
    $(".hero__nav--prev").addEventListener("click", () => show(i - 1));
    $(".hero__nav--next").addEventListener("click", () => show(i + 1));
    show(0);

    $("#catTiles").innerHTML = CATEGORIES.map(c => {
      const items = BIKES.filter(b => b.category === c.key), from = Math.min(...items.map(b => b.price));
      return `<a class="cat-tile" href="${c.page}"><img src="${c.cover}" alt="${c.name}" loading="lazy"><span class="cat-tile__label"><b>${c.name}</b><span>${items.length} mẫu · từ ${from >= 1e6 ? million(from) : vnd(from)}</span></span></a>`;
    }).join("");
    renderGrid($("#bestSellers"), sortBikes(BIKES.filter(isBike), "popular").slice(0, 8));

    const tabs = $("#needTabs");
    tabs.innerHTML = Object.entries(NEEDS).map(([k, v], n) => `<button type="button" data-need="${k}" class="${n ? "" : "is-on"}">${v}</button>`).join("");
    const showNeed = k => renderGrid($("#needGrid"), sortBikes(BIKES.filter(b => b.needs.includes(k)), "popular").slice(0, 4));
    tabs.addEventListener("click", e => { const b = e.target.closest("[data-need]"); if (!b) return;
      $$("button", tabs).forEach(x => x.classList.toggle("is-on", x === b)); showNeed(b.dataset.need); });
    showNeed("di-hoc");

    $("#storeList").innerHTML = SHOWROOMS.map(s => `<div class="store"><h3>${s.name}</h3>
      <p><svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>${s.address}</p>
      <p>☎ ${s.phone} · ${s.hours}</p>
      <a class="btn btn--ghost btn--sm" href="https://www.google.com/maps/search/${encodeURIComponent(s.address)}" target="_blank" rel="noopener">Chỉ đường</a></div>`).join("");
  },

  category() {
    const key = $("#page").dataset.category, cat = categoryOf(key);
    const all = BIKES.filter(b => b.category === key);
    $("#catIntro").textContent = cat.intro;
    const max = Math.ceil(Math.max(...all.map(b => b.price)) / 500000) * 500000;
    const range = $("#priceMax"); range.max = max; range.value = max;
    if (key === "accessory") $("#rangeGroup").hidden = true;
    const brands = [...new Set(all.map(b => b.brand))];
    $("#brandList").innerHTML = brands.map(br => `<label><input type="checkbox" name="brand" value="${esc(br)}"> ${esc(br)} <span class="muted">(${all.filter(b => b.brand === br).length})</span></label>`).join("");
    const grid = $("#productGrid");

    const apply = () => {
      $("#priceOut").textContent = vnd(+range.value);
      const ranges = $$("[name=range]:checked").map(c => c.value.split("-").map(Number));
      const picked = $$("[name=brand]:checked").map(c => c.value);
      let list = all.filter(b => b.price <= +range.value
        && (!picked.length || picked.includes(b.brand))
        && (!ranges.length || ranges.some(([lo, hi]) => b.range >= lo && b.range < hi)));
      list = sortBikes(list, $("#sortBy").value);
      $("#resultCount").innerHTML = `Hiển thị <b>${list.length}</b> / ${all.length} sản phẩm`;
      if (list.length) renderGrid(grid, list);
      else grid.innerHTML = '<div class="empty" style="grid-column:1/-1">Không có xe phù hợp bộ lọc. <button class="link" type="button" id="resetInline">Bỏ lọc</button></div>';
    };
    $("#filters").addEventListener("input", apply);
    $("#sortBy").addEventListener("change", apply);
    const reset = () => { $$("#filters input[type=checkbox]").forEach(c => (c.checked = false)); range.value = max; apply(); };
    $("#filterReset").addEventListener("click", reset);
    grid.addEventListener("click", e => { if (e.target.id === "resetInline") reset(); });
    $$(".view-toggle button").forEach(btn => btn.addEventListener("click", () => {
      $$(".view-toggle button").forEach(x => x.classList.toggle("is-on", x === btn));
      grid.classList.toggle("grid--list", btn.dataset.view === "list");
    }));
    apply();
  },

  product() {
    const b = bySku(query("sku")) || BIKES[0], cat = categoryOf(b.category), d = discount(b);
    document.title = b.name + " – Xe Điện Minh Long";
    $("#crumbs").innerHTML = `<a href="index.html">Trang chủ</a><span>/</span><a href="${cat.page}">${cat.name}</a><span>/</span>${esc(b.name)}`;
    const hl = isBike(b) ? `<div class="pdp__highlights">
        <div class="hl"><b>${b.range} km</b><span>mỗi lần sạc</span></div><div class="hl"><b>${b.speed} km/h</b><span>tốc độ tối đa</span></div>
        <div class="hl"><b>${esc(b.specs["Pin"].split(" – ")[0].replace("Lithium ", ""))}</b><span>pin Lithium</span></div><div class="hl"><b>${esc(b.specs["Trọng lượng xe"])}</b><span>trọng lượng</span></div></div>` : "";
    $("#pdp").innerHTML = `
      <div class="pdp__media" id="zoom"><img src="${img(b)}" alt="${esc(b.name)}">${b.badge ? `<span class="bike-card__badge">${b.badge}</span>` : ""}</div>
      <div>
        <span class="pdp__brand">${esc(b.brand)} · Mã ${b.sku}</span>
        <h1 class="pdp__title">${esc(b.name)}</h1>
        <div class="pdp__meta"><span><span class="stars">${stars(b.rating)}</span> ${b.rating}/5</span><span>${b.reviews} đánh giá</span><span>Đã bán ${b.sold.toLocaleString("vi-VN")}</span></div>
        <div class="pdp__price"><div class="price"><b>${vnd(b.price)}</b>${b.listPrice ? `<s>${vnd(b.listPrice)}</s> <span class="chip" style="background:#fde8ea;color:#c0283a">Giảm ${d}%</span>` : ""}</div>
          ${isBike(b) ? `<p>Hoặc trả góp 0%: chỉ ${vnd(monthly(b.price))}/tháng (trả trước 30%, 12 tháng)</p>` : ""}</div>
        <p>${esc(b.summary)}</p>
        ${hl}
        <div class="opt-label">Màu sắc: <span id="colorName">${esc(b.colors[0])}</span></div>
        <div class="color-pick">${b.colors.map((c, k) => `<label><input type="radio" name="color" value="${esc(c)}" ${k ? "" : "checked"}><span>${esc(c)}</span></label>`).join("")}</div>
        <div class="opt-label">Số lượng</div>
        <div class="qty"><button type="button" data-step="-1" aria-label="Giảm">−</button><input id="qty" type="number" min="1" max="10" value="1" aria-label="Số lượng"><button type="button" data-step="1" aria-label="Tăng">+</button></div>
        <div class="pdp__buy"><button class="btn btn--navy" type="button" id="addToCart">Thêm vào giỏ</button><button class="btn btn--yellow" type="button" id="buyNow">Mua ngay</button></div>
        <div class="pdp__extra">${isBike(b) ? `<button type="button" data-action="test-ride" data-sku="${b.sku}">🗓 Đăng ký lái thử</button><label><input type="checkbox" data-compare="${b.sku}" ${compare.has(b.sku) ? "checked" : ""}> Thêm vào so sánh</label>` : ""}<a href="tel:19002309" style="color:var(--navy);font-weight:600">☎ Gọi tư vấn 1900 2309</a></div>
        <ul class="pdp__perks"><li>Giao xe tận nhà miễn phí nội thành Hà Nội</li><li>${isBike(b) ? "Bảo hành khung 5 năm, pin 3 năm, động cơ 2 năm" : "Đổi mới trong 30 ngày nếu lỗi nhà sản xuất"}</li><li>Đổi trả trong 7 ngày nếu chưa hài lòng</li></ul>
      </div>`;

    $$("[name=color]").forEach(r => r.addEventListener("change", () => ($("#colorName").textContent = r.value)));
    const qty = $("#qty");
    $$("[data-step]").forEach(btn => btn.addEventListener("click", () => { qty.value = Math.max(1, Math.min(10, (+qty.value || 1) + +btn.dataset.step)); }));
    const color = () => $("[name=color]:checked").value, q = () => Math.max(1, Math.min(10, +qty.value || 1));
    $("#addToCart").addEventListener("click", () => cart.add(b.sku, q(), color()));
    $("#buyNow").addEventListener("click", () => { cart.add(b.sku, q(), color()); location.href = "cart.html"; });
    $("#zoom").addEventListener("click", function () { this.classList.toggle("is-zoom"); $("img", this).style.transform = this.classList.contains("is-zoom") ? "scale(1.7)" : ""; });

    $("#specTable").innerHTML = Object.entries(b.specs).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")
      + `<tr><th>Màu sắc</th><td>${b.colors.map(esc).join(", ")}</td></tr><tr><th>Xuất xứ</th><td>Lắp ráp tại Việt Nam, linh kiện nhập khẩu</td></tr>`;

    if (isBike(b)) {
      const calc = () => { const pre = +$("#calcPrepay").value, m = +$("#calcMonths").value;
        $("#calcResult").innerHTML = `Trả trước ${vnd(b.price * pre)} · Góp mỗi tháng<b>${vnd(monthly(b.price, pre, m))}</b>`; };
      $("#calcPrepay").addEventListener("change", calc); $("#calcMonths").addEventListener("change", calc); calc();
    } else { $("#installment").remove(); $('.subnav a[href="#installment"]').remove(); }

    const people = [["Nguyễn Thu Hà", "Cầu Giấy", 5, "Xe đi êm, pin đúng như quảng cáo, mình đi làm 12km/ngày mà 5 ngày mới sạc một lần."],
                    ["Trần Minh Đức", "Long Biên", 5, "Nhân viên showroom tư vấn nhiệt tình, cho chạy thử 2 mẫu rồi mới chọn. Giao xe tận nhà trong ngày."],
                    ["Lê Phương Anh", "Hoàng Mai", 4, "Xe đẹp, chắc chắn. Trừ 1 sao vì hôm nhận xe phải chờ lắp phụ kiện hơi lâu."]];
    $("#reviewList").innerHTML = people.map(([n, w, r, t], k) => `<div class="review"><div class="review__head"><span class="review__avatar">${n.split(" ").pop()[0]}</span><b>${n}</b><small>${w} · ${k * 6 + 3} ngày trước · màu ${esc(b.colors[k % b.colors.length])}</small><span class="stars">${stars(r)}</span></div><p>${t}</p></div>`).join("");

    renderGrid($("#related"), BIKES.filter(x => x.category === b.category && x.sku !== b.sku).slice(0, 4));
  },

  search() {
    const q = (query("q") || "").trim(), sale = query("sale");
    const words = plain(q).split(/\s+/).filter(Boolean);
    let list = BIKES.filter(b => {
      const text = plain([b.name, b.brand, categoryOf(b.category).name, b.summary, b.colors.join(" "), Object.values(b.specs).join(" "), b.needs.map(n => NEEDS[n]).join(" ")].join(" "));
      return words.every(w => text.includes(w));
    });
    if (sale) list = list.filter(b => b.listPrice);
    $("#searchTitle").textContent = q ? `Kết quả cho “${q}”` : sale ? "Sản phẩm đang khuyến mãi" : "Tất cả sản phẩm";
    $("#searchAgain").value = q;
    const draw = () => {
      const sorted = sortBikes(list, $("#sortBy").value);
      $("#resultCount").innerHTML = `Tìm thấy <b>${sorted.length}</b> sản phẩm`;
      renderGrid($("#productGrid"), sorted);
      $("#emptyState").hidden = sorted.length > 0;
    };
    $("#sortBy").addEventListener("change", draw); draw();
  },

  cart() {
    const view = $("#cartView");
    const draw = () => {
      const lines = cart.lines;
      if (!lines.length) {
        view.innerHTML = '<div class="cart-empty"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#0b2545" stroke-width="1.5"><circle cx="5.5" cy="17" r="3.5"/><circle cx="18.5" cy="17" r="3.5"/><path d="M5.5 17l4-8h6l3 8M9.5 9L8 6H6M15.5 9l-3 8"/></svg><p>Giỏ hàng đang trống.</p><a class="btn btn--yellow" href="search.html">Chọn xe ngay</a></div>';
        return;
      }
      const chosen = cart.services;
      view.innerHTML = `<div class="cart"><div>
        ${lines.map((l, k) => { const b = bySku(l.sku); return `<div class="cart-line"><a href="product.html?sku=${b.sku}"><img src="${img(b)}" alt=""></a>
          <div><a class="cart-line__name" href="product.html?sku=${b.sku}">${esc(b.name)}</a><div class="cart-line__meta">Màu: ${esc(l.color)} · Đơn giá ${vnd(b.price)}</div>
          <div class="qty"><button type="button" data-line="${k}" data-delta="-1">−</button><input type="number" min="1" max="10" value="${l.qty}" data-line="${k}" aria-label="Số lượng"><button type="button" data-line="${k}" data-delta="1">+</button></div></div>
          <div class="cart-line__right"><b>${vnd(b.price * l.qty)}</b><button class="remove" type="button" data-remove="${k}">Xóa</button></div></div>`; }).join("")}
        ${cart.bikeCount ? `<div class="services"><h3>Dịch vụ thêm cho xe</h3>${SERVICES.map(s => `<label><input type="checkbox" value="${s.id}" ${chosen.includes(s.id) ? "checked" : ""}><span><b>${s.name}</b><small>${s.note}</small></span><em>+${vnd(s.price)}/xe</em></label>`).join("")}</div>` : ""}
        <p style="margin-top:16px"><a class="link" href="search.html">← Tiếp tục xem xe</a></p>
      </div>
      <aside class="panel summary"><h3>Tóm tắt đơn hàng</h3>
        <div class="sum-row"><span>Tạm tính (${cart.count} sản phẩm)</span><span>${vnd(cart.subtotal)}</span></div>
        ${cart.serviceTotal ? `<div class="sum-row"><span>Dịch vụ thêm</span><span>${vnd(cart.serviceTotal)}</span></div>` : ""}
        <div class="sum-row"><span>Vận chuyển</span><span>Tính ở bước sau</span></div>
        <div class="sum-row sum-row--total"><span>Tổng cộng</span><span>${vnd(cart.subtotal + cart.serviceTotal)}</span></div>
        ${cart.bikeCount ? `<p class="muted" style="margin-top:6px">Hoặc trả góp từ ${vnd(monthly(cart.subtotal + cart.serviceTotal))}/tháng</p>` : ""}
        <a class="btn btn--yellow btn--block" href="checkout.html">Tiến hành đặt hàng</a>
      </aside></div>`;
    };
    view.addEventListener("click", e => {
      const t = e.target;
      if (t.dataset.delta) { const k = +t.dataset.line; cart.setQty(k, cart.lines[k].qty + +t.dataset.delta); draw(); }
      if (t.dataset.remove !== undefined) { if (confirm("Xóa sản phẩm này khỏi giỏ hàng?")) { cart.remove(+t.dataset.remove); draw(); } }
    });
    view.addEventListener("change", e => {
      const t = e.target;
      if (t.dataset.line) { cart.setQty(+t.dataset.line, parseInt(t.value, 10) || 1); draw(); }
      if (t.closest(".services")) { cart.services = $$(".services input:checked").map(c => c.value); draw(); }
    });
    draw();
  },

  checkout() {
    if (!cart.count) {
      $("#checkoutView").innerHTML = '<div class="cart-empty"><p>Bạn chưa chọn sản phẩm nào.</p><a class="btn btn--yellow" href="search.html">Xem các mẫu xe</a></div>';
      return;
    }
    const form = $("#checkoutForm");
    $("#storeSelect").innerHTML = SHOWROOMS.map(s => `<option value="${esc(s.name)}">${s.name} – ${s.address}</option>`).join("");
    const draw = () => {
      const method = form.delivery.value, ship = cart.shipping(method, form.city.value), total = cart.subtotal + cart.serviceTotal + ship;
      $("#storeField").hidden = method !== "store";
      $("#addressRow").hidden = method === "store";
      const inst = form.payment.value === "installment";
      $("#installmentPick").hidden = !inst;
      if (inst) $("#installmentNote").textContent = `Trả trước 30% (${vnd(total * 0.3)}), góp ${vnd(monthly(total, 0.3, +form.months.value))}/tháng`;
      $("#orderSummary").innerHTML = `<h3>Đơn hàng</h3>
        ${cart.lines.map(l => { const b = bySku(l.sku); return `<div class="sum-item"><img src="${img(b)}" alt=""><div>${esc(b.name)}<small>${esc(l.color)} × ${l.qty}</small></div><b>${vnd(b.price * l.qty)}</b></div>`; }).join("")}
        <div class="sum-row" style="margin-top:8px"><span>Tạm tính</span><span>${vnd(cart.subtotal)}</span></div>
        ${cart.serviceTotal ? `<div class="sum-row"><span>Dịch vụ thêm</span><span>${vnd(cart.serviceTotal)}</span></div>` : ""}
        <div class="sum-row"><span>Vận chuyển</span><span>${method === "store" ? "Nhận tại showroom" : (form.city.value ? (ship ? vnd(ship) : "Miễn phí") : "Chọn tỉnh/thành")}</span></div>
        <div class="sum-row sum-row--total"><span>Tổng thanh toán</span><span>${vnd(total)}</span></div>
        <button class="btn btn--yellow btn--block" type="submit">Xác nhận đặt hàng</button>
        <p class="muted" style="margin-top:8px">Nhân viên Minh Long sẽ gọi xác nhận trước khi giao.</p>`;
      return total;
    };
    form.addEventListener("change", draw);

    const rules = {
      fullName: v => v.trim().length >= 2 || "Nhập họ tên người nhận",
      phone: v => /^0(3|5|7|8|9)\d{8}$/.test(v.replace(/[\s.]/g, "")) || "Số điện thoại di động gồm 10 số",
      email: v => !v || /^\S+@\S+\.\S{2,}$/.test(v) || "Email chưa đúng",
      city: v => form.delivery.value === "store" || !!v || "Chọn tỉnh / thành phố",
      address: v => form.delivery.value === "store" || v.trim().length >= 6 || "Nhập địa chỉ đầy đủ"
    };
    const check = name => {
      const el = form[name], res = rules[name](el.value), field = el.closest(".field");
      field.classList.toggle("has-error", res !== true);
      $(".field__msg", field).textContent = res === true ? "" : res;
      return res === true;
    };
    Object.keys(rules).forEach(n => form[n].addEventListener("blur", () => check(n)));

    form.addEventListener("submit", e => {
      e.preventDefault();
      const ok = Object.keys(rules).map(check).every(Boolean);
      if (!ok) { $(".has-error", form).scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      const total = draw(), code = "ML-2309-" + String(Date.now()).slice(-5);
      const pay = { cod: "Tiền mặt khi nhận xe", bank: "Chuyển khoản Techcombank", installment: `Trả góp 0% – ${form.months.value} tháng` }[form.payment.value];
      const where = form.delivery.value === "store" ? "Nhận tại " + form.store.value : esc(form.address.value) + ", " + esc(form.city.selectedOptions[0].text);
      cart.clear();
      $("#checkoutView").innerHTML = `<div class="done"><div class="done__icon">✓</div><h2>Đặt hàng thành công</h2>
        <p>Cảm ơn ${esc(form.fullName.value)}. Đơn hàng của bạn đã được ghi nhận.</p>
        <table><tr><td>Mã đơn</td><td><b>${code}</b></td></tr><tr><td>Điện thoại</td><td>${esc(form.phone.value)}</td></tr>
          <tr><td>Nhận hàng</td><td>${where}</td></tr><tr><td>Thanh toán</td><td>${pay}</td></tr><tr><td>Tổng tiền</td><td><b>${vnd(total)}</b></td></tr></table>
        <ol><li>Trong 30 phút, nhân viên gọi xác nhận đơn và lịch giao.</li><li>Kỹ thuật viên lắp ráp, chạy thử xe trước khi giao.</li><li>Bạn kiểm tra xe, nhận phiếu bảo hành điện tử qua SMS.</li></ol>
        <a class="btn btn--navy" href="index.html">Về trang chủ</a></div>`;
      window.scrollTo({ top: 0 });
    });
    draw();
  }
};

document.addEventListener("DOMContentLoaded", () => {
  UI.init();
  const page = $("#page") && $("#page").dataset.page;
  if (page && Pages[page]) Pages[page]();
});
