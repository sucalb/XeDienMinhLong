# Xe Điện Minh Long

Website kinh doanh xe đạp điện – Bài tập lớn **Thiết kế và triển khai website (TMĐT-EC21)**, **đề số 2309**.

Demo: https://sucalb.github.io/XeDienMinhLong/

## Công cụ
- **Photoshop:** logo, 3 banner trang chủ, 2 banner ngang, thiết kế 14 trang (thư mục `01. PHOTOSHOP`).
- **Dreamweaver:** dựng trang bằng Template `Templates/main-layout.dwt` (header, menu danh mục, footer, nút liên hệ, hộp trả góp dùng chung).
- HTML, CSS, JavaScript.

### Mở bằng Dreamweaver
1. Site → New Site → chọn thư mục này.
2. Sửa phần dùng chung trong `Templates/main-layout.dwt`, lưu lại → chọn **Update** để cập nhật 10 trang.
3. Nội dung riêng của mỗi trang nằm trong vùng `page_body`.

## Sơ đồ trang
```
index.html                              Trang chủ
├── category-xe-dap-dien.html           Xe đạp điện
├── category-xe-dien-hoc-sinh.html      Xe điện học sinh
├── category-xe-may-dien.html           Xe máy điện
├── category-xe-dap-tro-luc.html        Xe đạp trợ lực điện
└── category-phu-tung.html              Phụ tùng & linh kiện
      └── product.html?id=...           Chi tiết sản phẩm (36 sản phẩm)
            └── cart.html               Giỏ hàng
                  └── checkout.html     Thanh toán
search.html?q=...                       Tìm kiếm
```

## Chức năng
- Trang chủ: menu danh mục, banner trượt, mẫu xe hot, khối sản phẩm theo danh mục có nút lọc theo hãng, thương hiệu, cẩm nang, hệ thống cửa hàng.
- Tìm kiếm: gợi ý ngay khi gõ, tìm không dấu.
- Danh mục: lọc theo hãng, khoảng giá; sắp xếp theo tên, giá, hàng mới.
- Chi tiết: ảnh nhiều góc, chọn màu / công suất / phiên bản, số lượng, khuyến mãi, mua ngay, thêm vào giỏ, tính trả góp 0%, đặc điểm nổi bật, bảng thông số kỹ thuật, sản phẩm liên quan.
- Giỏ hàng: sửa số lượng, xóa, ghi chú.
- Thanh toán: kiểm tra thông tin, giao tận nhà (Hà Nội miễn phí) hoặc nhận tại cửa hàng, COD / chuyển khoản / trả góp, mã giảm giá `MINHLONG500` (đơn từ 10 triệu), `PHUTUNG10`.

## Thư mục
```
Templates/main-layout.dwt
assets/css/main.css
assets/js/products.js     danh mục, 36 sản phẩm (giá, màu, phiên bản, thông số), cửa hàng
assets/js/app.js          giỏ hàng, tìm kiếm, lọc, trang chi tiết, thanh toán
assets/images/            logo, banners/, products/, news/
```

Ảnh và thông số sản phẩm: các mẫu xe thật của Yadea, Osakar, Tailg, Halim, Nijia, DK Bike, Sumotor, Powelldd... dùng cho mục đích học tập. Tên cửa hàng "Minh Long" là giả định.
