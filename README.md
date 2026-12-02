# Xe Điện Minh Long

Website kinh doanh xe đạp điện – Bài tập lớn **Thiết kế và triển khai website (TMĐT-EC21)**, **đề số 2309**.

Demo: https://sucalb.github.io/XeDienMinhLong/

## Công cụ
- **Photoshop:** logo, 3 banner trang chủ, 5 banner đầu trang danh mục, ảnh khối đăng ký lái thử, thiết kế 14 trang (thư mục `01. PHOTOSHOP`).
- **Dreamweaver:** dựng trang bằng Template `Templates/main-layout.dwt` (header, menu sản phẩm, thanh khuyến mãi, dải cam kết, footer, nút liên hệ, hộp trả góp dùng chung).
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
- Trang chủ: banner trượt, công cụ định giá thu cũ đổi mới, sản phẩm bán chạy (chuyển mẫu xe), lưới xe theo tab danh mục, số liệu cửa hàng, tin tức, form đăng ký lái thử (kiểm tra số điện thoại), hệ thống cửa hàng.
- Tìm kiếm: gợi ý ngay khi gõ, tìm không dấu.
- Danh mục: lọc theo hãng (nút bo tròn), mức giá, tìm trong danh mục; sắp xếp theo giá, tên, mới nhất.
- Chi tiết: ảnh nhiều góc, chọn màu (chấm màu) / công suất / phiên bản, số lượng, mua ngay, thêm vào giỏ, tính trả góp 0%, quà tặng, mục "Ngắm nhìn cận cảnh" dạng accordion, bảng thông số chia nhóm, sản phẩm liên quan.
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
