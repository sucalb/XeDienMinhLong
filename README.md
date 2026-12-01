# Xe Điện Minh Long

Website kinh doanh xe đạp điện – Bài tập lớn **Thiết kế và triển khai website (TMĐT-EC21)**, **đề số 2309**.

Demo: https://sucalb.github.io/XeDienMinhLong/

## Công cụ
| Công việc | Công cụ |
|---|---|
| Logo, banner trang chủ, banner danh mục, mockup 14 trang | Adobe Photoshop (`*.psd`) |
| Dựng trang, quản lý phần dùng chung | Adobe Dreamweaver – Template `Templates/main-layout.dwt` |
| Giao diện, xử lý | HTML5, CSS3, JavaScript (ES6) |

### Làm việc với Dreamweaver
- **Site → New Site**, chọn thư mục này.
- Header, menu, footer, giỏ hàng mini, hộp so sánh, form lái thử nằm trong `Templates/main-layout.dwt`. Sửa xong bấm Save → **Update** để áp dụng cho cả 10 trang.
- Mỗi trang chỉ sửa trong vùng `page_body` (và `page_head` nếu cần thêm CSS riêng).

## Cấu trúc trang (4 cấp)
```
index.html                                   Cấp 1 – Trang chủ
 ├── category-urban.html      Xe đạp điện đô thị   ┐
 ├── category-mini.html       Xe đạp điện mini      │
 ├── category-ebike.html      Xe điện trợ lực       │ Cấp 2 – 5 trang danh mục
 ├── category-folding.html    Xe đạp điện gấp       │
 └── category-accessory.html  Phụ kiện             ┘
        └── product.html?sku=ML-xxx                  Cấp 3 – Chi tiết (30 sản phẩm)
               └── cart.html → checkout.html         Cấp 4 – Giỏ hàng, đặt hàng
search.html?q=...                                    Tìm kiếm
```

## Chức năng
- **Xem xe:** banner trượt, danh mục, xe bán chạy, chọn xe theo nhu cầu (đi học / đi làm / đi phượt / gọn nhẹ).
- **Tìm kiếm:** theo tên, hãng, thông số, nhu cầu; gõ không dấu được. `search.html?sale=1` lọc hàng giảm giá.
- **Lọc danh mục:** giá tối đa (thanh kéo), quãng đường mỗi lần sạc, thương hiệu; sắp xếp; xem dạng lưới / danh sách.
- **So sánh:** tích tối đa 3 xe, bảng so sánh tô xanh giá thấp nhất và quãng đường xa nhất.
- **Chi tiết xe:** chọn màu, số lượng, bảng thông số, máy tính trả góp 0%, đánh giá, hỏi đáp, đăng ký lái thử.
- **Giỏ hàng:** giỏ mini dạng ngăn kéo, sửa số lượng, thêm dịch vụ bảo hành mở rộng / bảo dưỡng.
- **Đặt hàng:** giao tận nhà (Hà Nội miễn phí, tỉnh khác 300.000đ/xe) hoặc nhận ở showroom; tiền mặt / chuyển khoản / trả góp; kiểm tra dữ liệu từng ô.

## Thư mục
```
Templates/main-layout.dwt
assets/css/main.css
assets/js/products.js   danh mục, 30 sản phẩm, showroom
assets/js/app.js        Store, Cart, CompareList, UI, Pages
assets/images/          logo, banners/, products/, news/
```

Ảnh xe, phụ kiện: ảnh thật từ Unsplash (giấy phép Unsplash). Tên cửa hàng, thương hiệu xe là giả định cho bài tập.
