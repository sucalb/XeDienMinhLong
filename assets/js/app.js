/* ===== Xe Điện Minh Long – app.js =====
 * Cart (giỏ hàng lưu localStorage), UI chung (header, tìm kiếm, toast, modal trả góp)
 * và hàm khởi tạo cho từng trang (main#page[data-page]).
 */
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => Math.round(n).toLocaleString("vi-VN") + "đ";
const param = k => new URLSearchParams(location.search).get(k);
const fold = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const IMG = "assets/images/products/";
const findP = id => PRODUCTS.find(p => p.slug === id || p.id === +id);
const catOf = key => CATEGORIES.find(c => c.key === key);
const pct = p => p.oldPrice ? Math.round(100 - p.price * 100 / p.oldPrice) : 0;
const model = p => p.name.replace(/^(xe (máy|đạp) điện( trợ lực| mini)?|xe đạp trợ lực điện)\s*/i, "");
// tên màu -> mã màu cho chấm màu (thứ tự quan trọng: "xanh lá" trước "xanh")
const COLORS = [["trắng", "#f5f5f3"], ["đen", "#16181a"], ["đỏ", "#c8102e"], ["xanh lá", "#4f8a5b"], ["xanh rêu", "#5b6b4a"], ["xanh ngọc", "#2bb3a3"], ["xanh", "#2f6fb5"],
  ["xám", "#8a8f96"], ["ghi", "#9aa0a6"], ["bạc", "#c4c7cc"], ["trà sữa", "#c9a27e"], ["nâu", "#9a6b4b"], ["kem", "#efe3c8"], ["be", "#e6d6b8"], ["hồng", "#f2a7b8"], ["vàng", "#e8c547"], ["cam", "#f08a24"], ["tím", "#8e6bbf"]];
const hexOf = name => { const n = name.toLowerCase(); const hit = COLORS.find(([k]) => n.includes(k)); return hit ? hit[1] : "#cfd2d6"; };
const colorsOf = p => (p.options.find(o => /màu/i.test(o.name)) || { values: [] }).values;
const variantNow = () => $$(".opt__vals button.on").map(b => b.dataset.v).join(" / ");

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
  close() { $$(".modal.on, .overlay.on, .hd__nav.open").forEach(e => e.classList.remove("on", "open")); },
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
    $("#instBuy").onclick = () => { Cart.add(p.slug, 1, variantNow()); location.href = "checkout.html?pay=gop"; };
    $("#installModal").classList.add("on"); $("#overlay").classList.add("on");
  },
  init() {
    this.count();
    const q = param("q"); if (q) $("#q").value = q;
    try { if (sessionStorage.getItem("ml_strip")) $("#strip").classList.add("off"); } catch (e) {}
    // gợi ý khi gõ tìm kiếm
    $("#q").addEventListener("input", e => {
      const w = fold(e.target.value.trim()), box = $("#suggest");
      if (w.length < 2) { box.style.display = "none"; return; }
      const list = PRODUCTS.filter(p => fold(p.name + " " + p.brand).includes(w)).slice(0, 6);
      box.innerHTML = list.length ? list.map(p => `<a href="product.html?id=${p.slug}"><img src="${IMG + p.images[0]}" alt=""><span>${esc(p.name)}</span><b>${money(p.price)}</b></a>`).join("") : '<a>Không có gợi ý phù hợp</a>';
      box.style.display = "block";
    });
    document.addEventListener("click", e => {
      if (!e.target.closest(".hd__search")) $("#suggest").style.display = "none";
      const act = e.target.closest("[data-act]"), a = act && act.dataset.act;
      if (a === "menu") { $("#nav").classList.add("open"); $("#overlay").classList.add("on"); }
      if (a === "search") { const f = $("#hdSearch"); f.classList.toggle("open"); if (f.classList.contains("open")) $("#q").focus(); }
      if (a === "strip") { $("#strip").classList.add("off"); try { sessionStorage.setItem("ml_strip", "1"); } catch (x) {} }
      if (a === "top") { e.preventDefault(); window.scrollTo(0, 0); }
      if (a === "close") this.close();
      if (e.target.id === "overlay" || e.target.classList.contains("modal") || e.target.closest(".hd__nav a[href*='#']")) this.close();
    });
    document.addEventListener("keydown", e => e.key === "Escape" && this.close());
  }
};

/* ---------- Product card ---------- */
function card(p) {
  const d = pct(p), c = p.card || {};
  const specs = p.cat === "phu-tung" ? [["Hãng", p.brand], ["Bảo hành", "6 tháng"], ["Lắp đặt", "Miễn phí"]] : [["Quãng đường", c.range], ["Công suất", c.power], ["Vận tốc", c.speed]];
  const url = "product.html?id=" + p.slug;
  return `<div class="card">${d ? `<span class="card__tag">-${d}%</span>` : p.id % 4 === 1 ? '<span class="card__tag card__tag--new">Mới</span>' : ""}
    <a class="card__img" href="${url}"><img src="${IMG + p.images[0]}" alt="${esc(p.name)}" loading="lazy"></a>
    <div class="card__body">
      <div class="dots">${colorsOf(p).slice(0, 5).map(n => `<i style="background:${hexOf(n)}" title="${esc(n)}"></i>`).join("")}</div>
      <a class="card__name" href="${url}">${esc(p.name)}</a>
      <div class="card__price">${money(p.price)}${d ? `<s>${money(p.oldPrice)}</s>` : ""}</div>
      <div class="card__specs">${specs.map(([k, v]) => `<span>${k}<b>${esc(v || "—")}</b></span>`).join("")}</div>
      <a class="btn btn--red btn--block" href="${url}">MUA NGAY</a>
    </div>
  </div>`;
}
const fill = (el, list) => { el.innerHTML = list.length ? list.map(card).join("") : '<div class="empty">Chưa có sản phẩm phù hợp.</div>'; };

/* ---------- Pages ---------- */
const Pages = {
  home() {
    // banner trượt
    const items = $$(".hero__slide"), dots = $("#dots"); let i = 0, timer;
    dots.innerHTML = items.map((_, k) => `<button type="button" aria-label="Ảnh ${k + 1}"></button>`).join("");
    const go = n => {
      items[i].classList.remove("on"); dots.children[i].classList.remove("on");
      i = (n + items.length) % items.length; items[i].classList.add("on"); dots.children[i].classList.add("on");
      clearInterval(timer); timer = setInterval(() => go(i + 1), 5000);
    };
    $(".hero .prev").onclick = () => go(i - 1); $(".hero .next").onclick = () => go(i + 1);
    dots.onclick = e => { const b = e.target.closest("button"); if (b) go([...dots.children].indexOf(b)); };
    go(0);

    // thu cũ đổi mới
    const td = () => {
      const old = Math.round(+$("#tdType").value * +$("#tdAge").value * +$("#tdState").value / 50000) * 50000;
      $("#tdOld").textContent = money(old); $("#tdSum").textContent = money(old + 2000000);
    };
    ["#tdType", "#tdAge", "#tdState"].forEach(s => $(s).onchange = td); td();

    // sản phẩm bán chạy
    const feat = ["yadea-ova", "halim-vespa-sv", "osakar-nispa-limited", "yadea-i8"].map(findP);
    const show = k => {
      const p = feat[k], c = p.card;
      $("#show").innerHTML = `<div class="show__item"><a class="show__pic" href="product.html?id=${p.slug}"><img src="${IMG + p.images[0]}" alt="${esc(p.name)}"></a>
        <div class="show__info"><div class="show__brand">${esc(model(p))}</div>
          <p class="show__name">${esc(catOf(p.cat).name)} · Quãng đường ${esc(c.range)} một lần sạc</p>
          <p class="show__lbl">Giá từ</p><p class="show__price">${money(p.price).replace("đ", "")}<small>VNĐ</small></p>
          <a class="btn btn--red" href="product.html?id=${p.slug}">Xem chi tiết →</a>
          <div class="show__specs"><div>Quãng đường<b>${esc(c.range)}</b></div><div>Động cơ<b>${esc(c.power)}</b></div><div>Vận tốc<b>${esc(c.speed)}</b></div></div></div></div>`;
      $$("#showTabs button").forEach((b, j) => b.classList.toggle("on", j === k));
    };
    $("#showTabs").innerHTML = feat.map(p => `<button type="button"><img src="${IMG + p.images[0]}" alt="">${esc(model(p))}</button>`).join("");
    $("#showTabs").onclick = e => { const b = e.target.closest("button"); if (b) show($$("#showTabs button").indexOf(b)); };
    show(0);

    // lưới sản phẩm theo tab danh mục
    const hot = ["yadea-ova", "yadea-odora-h", "yadea-i8", "osakar-x8", "yadea-icandy", "halim-vespa-sv", "yadea-x-bull-h", "tailg-js32"].map(findP);
    $("#homeTabs").innerHTML = '<button type="button" class="on" data-c="">Bán chạy</button>' + CATEGORIES.map(c => `<button type="button" data-c="${c.key}">${esc(c.name)}</button>`).join("");
    const tab = key => {
      fill($("#homeGrid"), key ? PRODUCTS.filter(p => p.cat === key).slice(0, 8) : hot);
      $("#homeMore").href = key ? catOf(key).page : "search.html";
      $$("#homeTabs button").forEach(b => b.classList.toggle("on", b.dataset.c === key));
    };
    $("#homeTabs").onclick = e => { const b = e.target.closest("button"); if (b) tab(b.dataset.c); };
    tab("");

    // đăng ký lái thử
    const f = $("#ltForm");
    $("#ltBike").innerHTML = PRODUCTS.filter(p => p.cat !== "phu-tung").map(p => `<option>${esc(p.name)}</option>`).join("");
    $("#ltStore").innerHTML = STORES.map(s => `<option>${esc(s.name)}</option>`).join("");
    const rules = { name: v => v.trim().length >= 2 || "Vui lòng nhập họ tên", phone: v => /^0[35789]\d{8}$/.test(v.replace(/\s/g, "")) || "Số điện thoại không đúng" };
    const check = n => { const r = rules[n](f[n].value), box = f[n].closest(".f"); box.classList.toggle("err", r !== true); $("small", box).textContent = r === true ? "" : r; return r === true; };
    f.addEventListener("submit", e => {
      e.preventDefault();
      if (!Object.keys(rules).map(check).every(Boolean)) return;
      try { const all = JSON.parse(localStorage.getItem("ml_laithu") || "[]"); all.push({ name: f.name.value, phone: f.phone.value, bike: f.bike.value, store: f.store.value, at: Date.now() }); localStorage.setItem("ml_laithu", JSON.stringify(all)); } catch (x) {}
      $("#ltOk").textContent = `Cảm ơn ${f.name.value.trim()}! Minh Long sẽ gọi số ${f.phone.value.trim()} trong 15 phút để hẹn lịch lái thử ${f.bike.value}.`;
      $("#ltOk").hidden = false; f.name.value = f.phone.value = "";
    });

    $("#stores").innerHTML = STORES.map(s => `<div class="store"><b>${s.name}</b><p>${s.address}</p><p>Hotline: ${s.phone} · Mở cửa ${s.hours}</p>
      <a href="https://www.google.com/maps/search/${encodeURIComponent(s.address)}" target="_blank" rel="noopener">Xem bản đồ ›</a></div>`).join("");
  },

  category() {
    const key = $("#page").dataset.cat, cat = catOf(key), all = PRODUCTS.filter(p => p.cat === key);
    const brands = [...new Set(all.map(p => p.brand))];
    let brand = "";
    $("#pills").innerHTML = '<button type="button" class="on" data-b="">Tất cả</button>' + brands.map(b => `<button type="button" data-b="${esc(b)}">${esc(b)}</button>`).join("");
    const SORT = { az: (a, b) => a.name.localeCompare(b.name, "vi"), asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, new: (a, b) => a.id - b.id };
    const draw = () => {
      const pr = $("#priceSel").value ? $("#priceSel").value.split("-").map(Number) : null, w = fold($("#catQ").value.trim());
      const list = all.filter(p => (!brand || p.brand === brand) && (!pr || (p.price >= pr[0] && p.price <= pr[1])) && (!w || fold(p.name).includes(w)))
        .sort(SORT[$("#sortSel").value]);
      $("#catCount").textContent = `Có ${list.length} sản phẩm`;
      fill($("#catGrid"), list);
    };
    $("#pills").onclick = e => { const b = e.target.closest("button"); if (!b) return; brand = b.dataset.b; $$("#pills button").forEach(x => x.classList.toggle("on", x === b)); draw(); };
    $("#priceSel").onchange = $("#sortSel").onchange = draw; $("#catQ").oninput = draw;
    draw();
    const min = Math.min(...all.map(p => p.price));
    $("#catSeo").innerHTML = key === "phu-tung"
      ? `<h2>Phụ tùng xe điện chính hãng</h2><p>Minh Long cung cấp sạc, lốp, ruột, đèn, bo mạch điều khiển... cho các dòng xe đạp điện, xe máy điện phổ biến. Mua phụ tùng tại cửa hàng được thay lắp miễn phí.</p>`
      : `<h2>Mua ${cat.name.toLowerCase()} ở đâu uy tín tại Hà Nội?</h2><p>Xe Điện Minh Long là đại lý chính thức của ${brands.join(", ")}. Giá ${cat.name.toLowerCase()} tại cửa hàng chỉ từ ${money(min)}, được kiểm tra, chạy thử trước khi nhận, giao xe tận nhà miễn phí nội thành.</p><p>Tất cả xe đều có phiếu bảo hành điện tử của hãng, bảo hành động cơ lên tới 3 năm và ắc quy 12 tháng.</p>`;
  },

  product() {
    const p = findP(param("id")) || PRODUCTS[0], cat = catOf(p.cat), bike = p.cat !== "phu-tung";
    document.title = p.name + " – Xe Điện Minh Long";
    $("#crumb").innerHTML = `<a href="index.html">Trang chủ</a><span>›</span><a href="${cat.page}">${cat.name}</a><span>›</span>${esc(p.name)}`;
    const big = $("#bigImg"); big.src = IMG + p.images[0]; big.alt = p.name;
    $("#thumbs").innerHTML = p.images.map((im, i) => `<button type="button" class="${i ? "" : "on"}" data-img="${im}" aria-label="Ảnh ${i + 1}"><img src="${IMG + im}" alt=""></button>`).join("");
    $("#thumbs").onclick = e => { const b = e.target.closest("button"); if (!b) return; big.src = IMG + b.dataset.img; $$("#thumbs button").forEach(x => x.classList.toggle("on", x === b)); };

    const colors = colorsOf(p), others = p.options.filter(o => o.values.length && !/màu/i.test(o.name));
    const d = pct(p), c = p.card || {};
    $("#pdInfo").innerHTML = `<h1>${esc(p.name)}</h1>
      <div class="pd__meta">Thương hiệu: <a href="search.html?q=${encodeURIComponent(p.brand)}">${esc(p.brand)}</a> · Mã sản phẩm: ML${String(p.id).padStart(4, "0")}</div>
      <p class="pd__lead">${esc(p.desc[0] || "")}</p>
      ${colors.length ? `<div class="opt"><p class="opt__t">Màu xe: <span id="colorName">${esc(colors[0])}</span></p><div class="opt__vals opt__vals--color" id="colorBox">${colors.map((v, i) => `<button type="button" class="${i ? "" : "on"}" style="background:${hexOf(v)}" title="${esc(v)}" aria-label="${esc(v)}" data-v="${esc(v)}"></button>`).join("")}</div></div>` : ""}
      ${others.map(o => `<div class="opt"><p class="opt__t">${esc(o.name)}</p><div class="opt__vals">${o.values.map((v, i) => `<button type="button" class="${i ? "" : "on"}" data-v="${esc(v)}">${esc(v)}</button>`).join("")}</div></div>`).join("")}
      <div class="pbox"><p class="pbox__lbl">${bike ? "Giá bán lẻ đề xuất (đã gồm VAT)" : "Giá bán"}</p>
        <p class="pbox__price">${money(p.price)}${d ? `<s>${money(p.oldPrice)}</s><em>-${d}%</em>` : ""}</p>
        ${bike ? `<div class="pbox__specs"><span>Quãng đường<b>${esc(c.range || "—")}</b></span><span>Công suất<b>${esc(c.power || "—")}</b></span><span>Vận tốc<b>${esc(c.speed || "—")}</b></span></div>` : ""}</div>
      <div class="buy">
        <div class="qty"><button type="button" data-q="-1" aria-label="Giảm">−</button><input id="qty" type="number" value="1" min="1" aria-label="Số lượng"><button type="button" data-q="1" aria-label="Tăng">+</button></div>
        <button class="btn btn--line" type="button" id="addCart">THÊM VÀO GIỎ</button>
        <button class="btn btn--red" type="button" id="buyNow">MUA NGAY</button>
      </div>
      <div class="pd__links">${bike ? '<button type="button" id="buyInst">Tính trả góp 0%</button><a href="index.html#lai-thu">Đăng ký lái thử</a>' : ""}<a href="tel:0968230909">Gọi 0968 230 909</a></div>
      <div class="gift"><b>🎁 Quà tặng khi mua tại Minh Long</b><ul>${bike
        ? "<li>Mũ bảo hiểm + áo mưa cao cấp trị giá 250.000đ</li><li>Miễn phí ra biển số, giao xe tận nhà nội thành</li><li>Thu cũ đổi mới – trợ giá đến 2.000.000đ</li>"
        : "<li>Lắp đặt miễn phí khi mua tại cửa hàng</li><li>Đổi mới trong 7 ngày nếu lỗi do nhà sản xuất</li>"}</ul></div>`;

    $$(".opt__vals").forEach(g => g.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      $$("button", g).forEach(x => x.classList.toggle("on", x === b));
      if (g.id === "colorBox") $("#colorName").textContent = b.dataset.v;
    });
    const qty = $("#qty");
    $$("[data-q]").forEach(b => b.onclick = () => { qty.value = Math.max(1, (+qty.value || 1) + +b.dataset.q); });
    const add = () => { const n = Math.max(1, +qty.value || 1); Cart.add(p.slug, n, variantNow()); UI.added(p, variantNow()); };
    $("#addCart").onclick = add;
    $("#buyNow").onclick = () => { add(); location.href = "cart.html"; };
    if ($("#buyInst")) $("#buyInst").onclick = () => UI.installment(p);

    // ngắm nhìn cận cảnh: accordion + ảnh đổi theo mục
    const acc = [["Tổng quan", p.desc.slice(0, 1)]];
    if (p.desc.length > 1) acc.push(["Thiết kế & trang bị", p.desc.slice(1)]);
    if (bike) acc.push(["Động cơ & pin", [`Động cơ ${p.power || c.power}, vận tốc tối đa ${p.speed || c.speed}.`, `Ắc quy/pin ${p.battery || "theo xe"}, quãng đường ${p.range || c.range}.`]]);
    acc.push(["Bảo hành & dịch vụ", bike ? ["Bảo hành động cơ đến 3 năm, ắc quy 12 tháng theo phiếu điện tử của hãng.", "Bảo dưỡng, kiểm tra xe miễn phí trọn đời tại 3 cửa hàng Minh Long."] : ["Bảo hành 6 tháng, lỗi do nhà sản xuất đổi mới trong 7 ngày."]]);
    $("#acc").innerHTML = acc.map(([t, ps], k) => `<details${k ? "" : " open"} data-k="${k}"><summary>${t}</summary><div>${ps.map(x => `<p>${esc(x)}</p>`).join("")}</div></details>`).join("");
    const closeImg = $("#closeImg"); closeImg.src = IMG + (p.images[1] || p.images[0]); closeImg.alt = p.name;
    $$("#acc details").forEach(dt => dt.addEventListener("toggle", () => {
      if (!dt.open) return;
      $$("#acc details").forEach(x => x !== dt && (x.open = false));
      closeImg.src = IMG + p.images[(+dt.dataset.k + 1) % p.images.length];
    }));

    // thông số chia nhóm
    const rows = p.specs.length ? p.specs : [["Thương hiệu", p.brand], ["Bảo hành", "6 tháng"], ["Tình trạng", "Mới 100%"]];
    const isPow = k => !/khối lượng|trọng lượng/i.test(k) && /công suất|vận tốc|tốc độ|ắc ?quy|acquy|pin|sạc|quãng đường|động cơ|điện áp/i.test(k);
    const groups = bike ? [["Động cơ & pin", rows.filter(r => isPow(r[0]))], ["Kích thước & khung xe", rows.filter(r => !isPow(r[0]))]].filter(g => g[1].length) : [["Thông tin sản phẩm", rows]];
    $("#specs").innerHTML = groups.map(([t, rs], k) => `<details${k ? "" : " open"}><summary>${t}</summary><table>${rs.map(([a, b]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join("")}</table></details>`).join("");
    fill($("#related"), PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4));
  },

  search() {
    const q = (param("q") || "").trim(), sale = param("sale");
    $("#sq").value = q;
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
      view.innerHTML = `<div class="cart"><div class="box"><h1 class="box__title">Giỏ hàng của bạn (${Cart.qty()} sản phẩm)</h1>
        <table><thead><tr><th colspan="2">Sản phẩm</th><th>Đơn giá</th><th>Số lượng</th><th>Thành tiền</th></tr></thead><tbody>
        ${items.map(i => { const p = findP(i.id); return `<tr><td><a href="product.html?id=${p.slug}"><img src="${IMG + p.images[0]}" alt=""></a></td>
          <td><a class="nm" href="product.html?id=${p.slug}">${esc(p.name)}</a>${i.variant ? `<small>${esc(i.variant)}</small>` : ""}<button class="del" type="button" data-del="${esc(i.key)}">Xóa</button></td>
          <td>${money(p.price)}</td>
          <td><div class="qty"><button type="button" data-k="${esc(i.key)}" data-d="-1">−</button><input type="number" min="1" value="${i.qty}" data-k="${esc(i.key)}"><button type="button" data-k="${esc(i.key)}" data-d="1">+</button></div></td>
          <td class="money">${money(p.price * i.qty)}</td></tr>`; }).join("")}
        </tbody></table><a class="link-back" href="index.html">‹ Tiếp tục mua hàng</a></div>
        <div class="box"><h2 class="box__title">Thông tin đơn hàng</h2>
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
        <tr><td>Thanh toán</td><td>${esc(f.pay.value)}</td></tr><tr><td>Tổng tiền</td><td><b style="color:#c8102e">${money(total)}</b></td></tr></table>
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
