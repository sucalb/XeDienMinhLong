/* ===== Xe Điện Minh Long – app.js =====
 * Cart (giỏ hàng lưu localStorage), UI chung (header, gợi ý tìm kiếm, toast, modal trả góp)
 * và hàm khởi tạo cho từng trang (main#page[data-page]).
 */
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => Math.round(n).toLocaleString("vi-VN").replace(/\./g, ",") + "₫";
const param = k => new URLSearchParams(location.search).get(k);
const fold = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const IMG = "assets/images/products/";
const findP = id => PRODUCTS.find(p => p.slug === id || p.id === +id);
const catOf = key => CATEGORIES.find(c => c.key === key);
const pct = p => p.oldPrice ? Math.round(100 - p.price * 100 / p.oldPrice) : 0;

/* ---------- Cart ---------- */
class Cart {
  static KEY = "ml_cart";
  static all() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (e) { return []; } }
  static save(items) { try { localStorage.setItem(this.KEY, JSON.stringify(items)); } catch (e) {} UI.count(); }
  static add(id, qty, variant) {
    const items = this.all(), key = id + "|" + variant;
    const hit = items.find(i => i.key === key);
    hit ? (hit.qty += qty) : items.push({ key, id, variant, qty });
    this.save(items);
  }
  static setQty(key, qty) { const items = this.all(); const it = items.find(i => i.key === key); if (it) it.qty = Math.min(20, Math.max(1, qty)); this.save(items); }
  static remove(key) { this.save(this.all().filter(i => i.key !== key)); }
  static total() { return this.all().reduce((s, i) => s + (findP(i.id) ? findP(i.id).price * i.qty : 0), 0); }
  static qty() { return this.all().reduce((s, i) => s + i.qty, 0); }
}

/* ---------- Shared UI ---------- */
const UI = {
  count() { $("#cartCount").textContent = Cart.qty(); },
  toast(html) {
    const t = $("#toast"); t.innerHTML = html; t.classList.add("on");
    clearTimeout(this.tt); this.tt = setTimeout(() => t.classList.remove("on"), 3000);
  },
  added(p, variant) { this.toast(`<img src="${IMG + p.images[0]}" alt=""><div>Đã thêm vào giỏ hàng<br><b>${esc(p.name)}</b>${variant ? "<br><small>" + esc(variant) + "</small>" : ""}<br><a href="cart.html">Xem giỏ hàng ›</a></div>`); },
  close() { $$(".modal.on, .overlay.on, .hdr__sub.open, .filter.open").forEach(e => e.classList.remove("on", "open")); },
  installment(p) {
    const body = $("#installBody");
    const draw = () => {
      const pre = +$("#instPre").value, m = +$("#instMonth").value, first = p.price * pre, per = Math.ceil((p.price - first) / m / 1000) * 1000;
      $("#instTable").innerHTML = `<tr><td>Giá xe</td><td>${money(p.price)}</td></tr><tr><td>Trả trước</td><td>${money(first)}</td></tr><tr><td>Số tiền vay</td><td>${money(p.price - first)}</td></tr><tr><td>Góp mỗi tháng (lãi 0%)</td><td class="big">${money(per)}</td></tr>`;
    };
    body.innerHTML = `<p><b>${esc(p.name)}</b></p>
      <label>Trả trước <select id="instPre"><option value="0.2">20%</option><option value="0.3" selected>30%</option><option value="0.4">40%</option><option value="0.5">50%</option></select></label>
      <label>Kỳ hạn <select id="instMonth"><option>6</option><option>9</option><option selected>12</option></select> tháng</label>
      <table id="instTable"></table>
      <p class="muted">Áp dụng qua HD Saison, FE Credit, Home Credit. Chỉ cần CCCD gắn chip, duyệt hồ sơ trong 15 phút.</p>
      <button class="btn-pay" type="button" id="instBuy" style="margin-top:12px">ĐẶT MUA TRẢ GÓP</button>`;
    $("#instPre").onchange = $("#instMonth").onchange = draw; draw();
    $("#instBuy").onclick = () => { Cart.add(p.slug, 1, $(".opt__vals button.on") ? $$(".opt__vals button.on").map(b => b.textContent).join(" / ") : ""); location.href = "checkout.html?pay=gop"; };
    $("#installModal").classList.add("on"); $("#overlay").classList.add("on");
  },
  init() {
    this.count();
    if ($("#page").dataset.page === "home") document.body.classList.add("is-home");
    const q = param("q"); if (q) $("#q").value = q;
    // gợi ý khi gõ tìm kiếm
    $("#q").addEventListener("input", e => {
      const w = fold(e.target.value.trim()), box = $("#suggest");
      if (w.length < 2) { box.style.display = "none"; return; }
      const list = PRODUCTS.filter(p => fold(p.name + " " + p.brand).includes(w)).slice(0, 6);
      box.innerHTML = list.length ? list.map(p => `<a href="product.html?id=${p.slug}"><img src="${IMG + p.images[0]}" alt=""><span>${esc(p.name)}</span><b>${money(p.price)}</b></a>`).join("") : '<a>Không có gợi ý phù hợp</a>';
      box.style.display = "block";
    });
    document.addEventListener("click", e => {
      if (!e.target.closest(".hdr__search")) $("#suggest").style.display = "none";
      const act = e.target.closest("[data-act]");
      if (act && act.dataset.act === "drawer") { $(".hdr__sub").classList.add("open"); $("#overlay").classList.add("on"); }
      if (act && act.dataset.act === "filter") { $("#filter").classList.toggle("open"); }
      if (act && act.dataset.act === "close") this.close();
      if (e.target.id === "overlay" || e.target.classList.contains("modal")) this.close();
    });
    document.addEventListener("keydown", e => e.key === "Escape" && this.close());
  }
};

/* ---------- Product card ---------- */
function card(p) {
  const spec = [p.card.range, p.card.speed, p.card.power].filter(Boolean).join(" · ");
  const d = pct(p);
  return `<div class="pcard">${p.oldPrice ? "" : (p.id % 4 === 1 ? '<span class="pcard__tag">Mới</span>' : "")}
    <a class="pcard__img" href="product.html?id=${p.slug}"><img src="${IMG + p.images[0]}" alt="${esc(p.name)}" loading="lazy"></a>
    <a class="pcard__name" href="product.html?id=${p.slug}">${esc(p.name)}</a>
    <div class="pcard__spec">${esc(spec)}</div>
    <div class="pcard__price"><b>${money(p.price)}</b><br>${d ? `<s>${money(p.oldPrice)}</s><span class="sale">-${d}%</span>` : ""}</div>
  </div>`;
}
const fill = (el, list) => { el.innerHTML = list.length ? list.map(card).join("") : '<div class="empty">Chưa có sản phẩm phù hợp.</div>'; };

/* ---------- Pages ---------- */
const Pages = {
  home() {
    const items = $$(".slider__item"); let i = 0;
    const go = n => { items[i].classList.remove("on"); i = (n + items.length) % items.length; items[i].classList.add("on"); };
    $(".slider .prev").onclick = () => go(i - 1); $(".slider .next").onclick = () => go(i + 1);
    setInterval(() => go(i + 1), 5000);

    const hot = ["yadea-ova", "yadea-odora-h", "yadea-i8", "osakar-x8", "yadea-icandy", "halim-vespa-sv", "yadea-x-bull-h", "osakar-nispa-limited", "tailg-js32", "yadea-vekoo"].map(findP);
    fill($("#hotGrid"), hot);

    $$("[data-section]").forEach(sec => {
      const list = PRODUCTS.filter(p => p.cat === sec.dataset.section);
      const brands = [...new Set(list.map(p => p.brand))].filter(b => list.filter(p => p.brand === b).length > 1).slice(0, 3);
      const pills = $(".pills", sec), grid = $(".pgrid", sec);
      if (sec.dataset.section !== "phu-tung") pills.innerHTML = brands.map(b => `<button type="button" data-b="${esc(b)}">Xe ${esc(b)}</button>`).join("");
      fill(grid, list.slice(0, 10));
      pills.addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b) return;
        const on = !b.classList.contains("on");
        $$("button", pills).forEach(x => x.classList.remove("on"));
        if (on) b.classList.add("on");
        fill(grid, (on ? list.filter(p => p.brand === b.dataset.b) : list).slice(0, 10));
      });
    });

    $("#stores").innerHTML = STORES.map(s => `<div class="store"><b>${s.name}</b><p>${s.address}</p><p>Hotline: ${s.phone} · Mở cửa ${s.hours}</p>
      <a href="https://www.google.com/maps/search/${encodeURIComponent(s.address)}" target="_blank" rel="noopener">Xem bản đồ ›</a></div>`).join("");
  },

  category() {
    const key = $("#page").dataset.cat, cat = catOf(key), all = PRODUCTS.filter(p => p.cat === key);
    const brands = [...new Set(all.map(p => p.brand))];
    $("#brandBox").innerHTML = brands.map(b => `<label><input type="checkbox" name="brand" value="${esc(b)}"> ${esc(b.toUpperCase())}</label>`).join("");
    let sort = "new";
    const draw = () => {
      const bs = $$("[name=brand]:checked").map(c => c.value);
      const ps = $$("[name=price]:checked").map(c => c.value.split("-").map(Number));
      let list = all.filter(p => (!bs.length || bs.includes(p.brand)) && (!ps.length || ps.some(([a, b]) => p.price >= a && p.price <= b)));
      const fn = { az: (a, b) => a.name.localeCompare(b.name, "vi"), za: (a, b) => b.name.localeCompare(a.name, "vi"), asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, new: (a, b) => a.id - b.id }[sort];
      fill($("#catGrid"), list.sort(fn));
    };
    $("#filter").addEventListener("change", draw);
    $$("[data-sort]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); sort = a.dataset.sort; $$("[data-sort]").forEach(x => x.classList.toggle("on", x === a)); draw(); }));
    draw();
    const min = Math.min(...all.map(p => p.price));
    $("#catSeo").innerHTML = key === "phu-tung"
      ? `<h2>Phụ tùng xe điện chính hãng</h2><p>Minh Long cung cấp sạc, lốp, ruột, đèn, bo mạch điều khiển... cho các dòng xe đạp điện, xe máy điện phổ biến. Mua phụ tùng tại cửa hàng được thay lắp miễn phí.</p>`
      : `<h2>Mua ${cat.name.toLowerCase()} ở đâu uy tín tại Hà Nội?</h2><p>Xe Điện Minh Long là đại lý chính thức của ${brands.join(", ")}. Giá ${cat.name.toLowerCase()} tại cửa hàng chỉ từ ${money(min)}, được kiểm tra, chạy thử trước khi nhận, giao xe tận nhà miễn phí nội thành.</p><p>Tất cả xe đều có phiếu bảo hành điện tử của hãng, bảo hành động cơ lên tới 3 năm và ắc quy 12 tháng.</p>`;
  },

  product() {
    const p = findP(param("id")) || PRODUCTS[0], cat = catOf(p.cat);
    document.title = p.name + " – Xe Điện Minh Long";
    $("#crumb").innerHTML = `<a href="index.html">Trang chủ</a> / <a href="${cat.page}">${cat.name}</a> / <span>${esc(p.name)}</span>`;
    const big = $("#bigImg"); big.src = IMG + p.images[0]; big.alt = p.name;
    $("#thumbs").innerHTML = p.images.map((im, i) => `<button type="button" class="${i ? "" : "on"}" data-img="${im}"><img src="${IMG + im}" alt=""></button>`).join("");
    $("#thumbs").onclick = e => { const b = e.target.closest("button"); if (!b) return; big.src = IMG + b.dataset.img; $$("#thumbs button").forEach(x => x.classList.toggle("on", x === b)); };

    const opts = p.options.filter(o => o.values.length);
    const d = pct(p);
    $("#pdInfo").innerHTML = `<h1>${esc(p.name)}</h1>
      <div class="pd__meta">Thương hiệu: <a href="search.html?q=${encodeURIComponent(p.brand)}">${esc(p.brand.toUpperCase())}</a> &nbsp;|&nbsp; Mã sản phẩm: ML${String(p.id).padStart(4, "0")}</div>
      <div class="pd__price">${money(p.price)}${d ? `<s>${money(p.oldPrice)}</s> <span class="sale">-${d}%</span>` : ""}</div>
      ${opts.map((o, k) => `<div class="opt"><span>${esc(o.name)}:</span><div class="opt__vals" data-k="${k}">${o.values.map((v, i) => `<button type="button" class="${i ? "" : "on"}">${esc(v)}</button>`).join("")}</div></div>`).join("")}
      <div class="opt"><span>Số lượng:</span><div class="qty"><button type="button" data-q="-1">−</button><input id="qty" type="number" value="1" min="1"><button type="button" data-q="1">+</button></div></div>
      <div class="promo"><span class="promo__title">🎁 KHUYẾN MÃI &amp; QUÀ TẶNG</span><ul>
        ${p.cat === "phu-tung" ? "<li>Lắp đặt miễn phí khi mua tại cửa hàng</li><li>Đổi mới trong 7 ngày nếu lỗi do nhà sản xuất</li>"
          : `<li>Tặng ngay <b>mũ bảo hiểm</b> + <b>áo mưa cao cấp</b> trị giá <b>250.000đ</b></li><li>Miễn phí ra biển số, giao xe tận nhà nội thành</li><li>Thu cũ đổi mới – trợ giá đến <b>2.000.000đ</b></li>`}</ul></div>
      <button class="btn-buy" type="button" id="buyNow">MUA NGAY<small>Giao hàng tận nơi hoặc nhận tại cửa hàng</small></button>
      <div class="btn-row">
        <button class="btn-line" type="button" id="addCart">THÊM VÀO GIỎ<small>Mua tiếp sản phẩm khác</small></button>
        ${p.cat === "phu-tung" ? `<a class="btn-line" href="tel:0968230909" style="text-align:center">GỌI TƯ VẤN<small>0968 230 909</small></a>` : `<button class="btn-line" type="button" id="buyInst">MUA TRẢ GÓP<small>Duyệt hồ sơ trong 15 phút</small></button>`}
      </div>
      <p class="call">Gọi đặt mua <a href="tel:0968230909">0968 230 909</a> (7:30 – 21:00)</p>`;

    $$(".opt__vals").forEach(g => g.onclick = e => { const b = e.target.closest("button"); if (!b) return; $$("button", g).forEach(x => x.classList.toggle("on", x === b)); });
    const qty = $("#qty");
    $$("[data-q]").forEach(b => b.onclick = () => { qty.value = Math.max(1, (+qty.value || 1) + +b.dataset.q); });
    const variant = () => $$(".opt__vals button.on").map(b => b.textContent).join(" / ");
    const add = () => { const n = Math.max(1, +qty.value || 1); Cart.add(p.slug, n, variant()); UI.added(p, variant()); };
    $("#addCart").onclick = add;
    $("#buyNow").onclick = () => { add(); location.href = "cart.html"; };
    if ($("#buyInst")) $("#buyInst").onclick = () => UI.installment(p);

    $("#desc").innerHTML = p.desc.map(t => `<p>${esc(t)}</p>`).join("") + `<p><img src="${IMG + (p.images[1] || p.images[0])}" alt="${esc(p.name)}" style="max-width:420px;margin:6px auto"></p>`;
    $("#spec").innerHTML = (p.specs.length ? p.specs : [["Thương hiệu", p.brand], ["Bảo hành", "6 tháng"], ["Tình trạng", "Mới 100%"]])
      .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
    $$("[data-more]").forEach(b => {
      const box = $("#" + b.dataset.more);
      if (box.id === "specWrap" && box.scrollHeight <= 380) { box.classList.add("open"); b.hidden = true; }
      b.onclick = () => { const open = box.classList.toggle("open"); b.textContent = open ? "Thu gọn" : "Xem thêm"; };
    });
    fill($("#related"), PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 5));
  },

  search() {
    const q = (param("q") || "").trim(), sale = param("sale");
    const words = fold(q).split(/\s+/).filter(Boolean);
    let list = PRODUCTS.filter(p => { const t = fold([p.name, p.brand, catOf(p.cat).name, p.desc.join(" ")].join(" ")); return words.every(w => t.includes(w)); });
    if (sale) list = list.filter(p => p.oldPrice);
    $("#sTitle").textContent = q ? `Kết quả tìm kiếm: "${q}"` : sale ? "Xe đang giảm giá" : "Tất cả sản phẩm";
    $("#sCount").textContent = `Có ${list.length} sản phẩm`;
    fill($("#sGrid"), list); $("#sEmpty").hidden = list.length > 0;
    if (!list.length) $("#sGrid").innerHTML = "";
  },

  cart() {
    const view = $("#cartView");
    const draw = () => {
      const items = Cart.all().filter(i => findP(i.id));
      if (!items.length) { view.innerHTML = '<div class="cart-empty"><h2>GIỎ HÀNG</h2><p>Giỏ hàng của bạn đang trống.</p><a class="btn-outline" href="index.html">Tiếp tục mua hàng</a></div>'; return; }
      view.innerHTML = `<div class="cart"><div class="box" style="margin-top:0"><h1 class="box__title">Giỏ hàng của bạn (${Cart.qty()} sản phẩm)</h1>
        <table><thead><tr><th colspan="2">Sản phẩm</th><th>Đơn giá</th><th>Số lượng</th><th>Thành tiền</th></tr></thead><tbody>
        ${items.map(i => { const p = findP(i.id); return `<tr><td><a href="product.html?id=${p.slug}"><img src="${IMG + p.images[0]}" alt=""></a></td>
          <td><a class="nm" href="product.html?id=${p.slug}">${esc(p.name)}</a>${i.variant ? `<small>${esc(i.variant)}</small>` : ""}<button class="del" type="button" data-del="${esc(i.key)}">Xóa</button></td>
          <td>${money(p.price)}</td>
          <td><div class="qty"><button type="button" data-k="${esc(i.key)}" data-d="-1">−</button><input type="number" min="1" value="${i.qty}" data-k="${esc(i.key)}"><button type="button" data-k="${esc(i.key)}" data-d="1">+</button></div></td>
          <td class="money">${money(p.price * i.qty)}</td></tr>`; }).join("")}
        </tbody></table><a class="link-back" href="index.html">‹ Tiếp tục mua hàng</a></div>
        <div class="box" style="margin-top:0"><h2 class="box__title">Thông tin đơn hàng</h2>
          <div class="sum-row sum-total"><span>Tổng tiền:</span><span>${money(Cart.total())}</span></div>
          <p class="muted" style="font-size:13px;margin-top:6px">Phí vận chuyển sẽ được tính ở trang thanh toán. Bạn có thể nhập mã giảm giá ở trang thanh toán.</p>
          <textarea id="cartNote" rows="3" placeholder="Ghi chú đơn hàng">${esc(localStorage.getItem("ml_note") || "")}</textarea>
          <a class="btn-pay" href="checkout.html">THANH TOÁN</a></div></div>`;
      $("#cartNote").oninput = e => { try { localStorage.setItem("ml_note", e.target.value); } catch (x) {} };
    };
    view.addEventListener("click", e => {
      const t = e.target;
      if (t.dataset.d) { const it = Cart.all().find(i => i.key === t.dataset.k); Cart.setQty(t.dataset.k, it.qty + +t.dataset.d); draw(); }
      if (t.dataset.del && confirm("Bạn muốn xóa sản phẩm này khỏi giỏ hàng?")) { Cart.remove(t.dataset.del); draw(); }
    });
    view.addEventListener("change", e => { if (e.target.dataset.k && e.target.tagName === "INPUT") { Cart.setQty(e.target.dataset.k, parseInt(e.target.value) || 1); draw(); } });
    draw();
  },

  checkout() {
    const items = Cart.all().filter(i => findP(i.id));
    if (!items.length) { $("#coView").innerHTML = '<div class="cart-empty"><p>Giỏ hàng trống, chưa có gì để thanh toán.</p><a class="btn-outline" href="index.html">Quay lại mua hàng</a></div>'; return; }
    const f = $("#coForm");
    if (param("pay") === "gop") f.querySelector('[value="Trả góp 0%"]').checked = true;
    if (localStorage.getItem("ml_note")) f.note.value = localStorage.getItem("ml_note");
    const hasBike = items.some(i => findP(i.id).cat !== "phu-tung");
    let coupon = "";
    const COUPONS = { MINHLONG500: { min: 10000000, off: 500000, text: "Giảm 500.000₫ cho đơn từ 10 triệu" }, PHUTUNG10: { min: 300000, off: 0.1, text: "Giảm 10% (tối đa 100.000₫)" } };
    const ship = () => {
      if (f.ship.value === "store") return 0;
      if (!f.city.value) return null;
      if (hasBike) return f.city.value === "Hà Nội" ? 0 : 350000;
      return Cart.total() >= 500000 ? 0 : 30000;
    };
    const discount = () => { const c = COUPONS[coupon], t = Cart.total(); if (!c || t < c.min) return 0; return c.off < 1 ? Math.min(100000, Math.round(t * c.off)) : c.off; };
    const draw = () => {
      const s = ship(), dc = discount(), total = Cart.total() - dc + (s || 0);
      $("#shipNote").textContent = hasBike ? "(miễn phí nội thành Hà Nội, tỉnh khác 350.000₫/đơn)" : "(miễn phí đơn từ 500.000₫)";
      $("#bank").hidden = f.pay.value !== "Chuyển khoản ngân hàng";
      $("#coSummary").innerHTML = `<h2 class="box__title">Đơn hàng (${Cart.qty()} sản phẩm)</h2>
        ${items.map(i => { const p = findP(i.id); return `<div class="co-item"><div class="co-item__img"><img src="${IMG + p.images[0]}" alt=""><em>${i.qty}</em></div><div>${esc(p.name)}<small>${esc(i.variant)}</small></div><b>${money(p.price * i.qty)}</b></div>`; }).join("")}
        <div class="coupon"><input id="cpInput" placeholder="Mã giảm giá" value="${coupon}"><button type="button" id="cpBtn">Sử dụng</button></div>
        <p class="coupon-msg" id="cpMsg"></p>
        <div class="sum-row"><span>Tạm tính</span><span>${money(Cart.total())}</span></div>
        ${dc ? `<div class="sum-row"><span>Giảm giá (${coupon})</span><span>-${money(dc)}</span></div>` : ""}
        <div class="sum-row"><span>Phí vận chuyển</span><span>${s === null ? "—" : s ? money(s) : "Miễn phí"}</span></div>
        <div class="sum-row sum-total"><span>Tổng cộng</span><span>${money(total)}</span></div>
        <button class="btn-pay" type="submit" style="margin-top:12px">HOÀN TẤT ĐƠN HÀNG</button>
        <a class="link-back" href="cart.html">‹ Quay về giỏ hàng</a>`;
      $("#cpBtn").onclick = () => {
        const code = $("#cpInput").value.trim().toUpperCase(), c = COUPONS[code];
        if (!c) { coupon = ""; draw(); $("#cpMsg").className = "coupon-msg bad"; $("#cpMsg").textContent = "Mã giảm giá không hợp lệ."; return; }
        if (Cart.total() < c.min) { coupon = ""; draw(); $("#cpMsg").className = "coupon-msg bad"; $("#cpMsg").textContent = `Mã ${code} áp dụng cho đơn từ ${money(c.min)}.`; return; }
        coupon = code; draw(); $("#cpMsg").className = "coupon-msg ok"; $("#cpMsg").textContent = "Đã áp dụng: " + c.text;
      };
      return total;
    };
    f.addEventListener("change", e => { if (e.target.id !== "cpInput") draw(); });
    const rules = {
      name: v => v.trim().length >= 2 || "Vui lòng nhập họ tên",
      phone: v => /^0[35789]\d{8}$/.test(v.replace(/\s/g, "")) || "Số điện thoại không đúng",
      email: v => !v || /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v) || "Email không đúng định dạng",
      address: v => f.ship.value === "store" || v.trim().length >= 5 || "Vui lòng nhập địa chỉ",
      city: v => f.ship.value === "store" || !!v || "Vui lòng chọn tỉnh / thành",
      district: v => f.ship.value === "store" || v.trim().length >= 2 || "Vui lòng nhập quận / huyện"
    };
    const check = n => { const r = rules[n](f[n].value), box = f[n].closest(".f"); box.classList.toggle("err", r !== true); $("small", box).textContent = r === true ? "" : r; return r === true; };
    Object.keys(rules).forEach(n => f[n].addEventListener("blur", () => check(n)));
    f.addEventListener("submit", e => {
      e.preventDefault();
      if (!Object.keys(rules).map(check).every(Boolean)) { $(".f.err", f).scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      const total = draw(), code = "#" + (100000 + Math.floor(Math.random() * 900000));
      const addr = f.ship.value === "store" ? "Nhận tại cửa hàng" : `${f.address.value}, ${f.district.value}, ${f.city.value}`;
      Cart.save([]); try { localStorage.removeItem("ml_note"); } catch (x) {}
      $("#coView").innerHTML = `<div class="done"><div class="done__tick">✓</div><h1>Đặt hàng thành công</h1><p>Cảm ơn bạn đã mua hàng tại Xe Điện Minh Long. Nhân viên sẽ gọi xác nhận trong 15 – 30 phút.</p>
        <table><tr><td>Mã đơn hàng</td><td><b>${code}</b></td></tr><tr><td>Người nhận</td><td>${esc(f.name.value)} – ${esc(f.phone.value)}</td></tr><tr><td>Giao đến</td><td>${esc(addr)}</td></tr>
        <tr><td>Thanh toán</td><td>${esc(f.pay.value)}</td></tr><tr><td>Tổng tiền</td><td><b style="color:#e2231a">${money(total)}</b></td></tr></table>
        <a class="btn-outline" href="index.html">Tiếp tục mua hàng</a></div>`;
      window.scrollTo(0, 0); UI.count();
    });
    draw();
  }
};

document.addEventListener("DOMContentLoaded", () => {
  UI.init();
  const page = $("#page").dataset.page;
  if (Pages[page]) Pages[page]();
});
