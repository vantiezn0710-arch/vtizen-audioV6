# VTizen Audio 2.1 — Báo cáo kiểm tra

Ngày kiểm tra: 20/12/2026

## Kết quả đã thực hiện

| Hạng mục | Kết quả | Phạm vi |
|---|---|---|
| Parse HTML | Đạt | `index.html`, `admin.html` |
| Kiểm tra ID HTML trùng lặp | Không phát hiện | Hai trang chính |
| Kiểm tra cú pháp JavaScript | Đạt | Script nội tuyến, `vt-extra.js`, `supabase-config.js` |
| Kiểm tra đường đọc dữ liệu công khai | Đạt | `index.html` và `vt-extra.js` chỉ dùng RPC `vt_public_site_content()`; không đọc bảng `site_content` trực tiếp |
| Mở trang độc giả trong Chromium | Đạt | Render giao diện và 3 thẻ truyện mẫu; không có lỗi JavaScript runtime |
| Mở trang Admin trong Chromium | Đạt | Hiển thị biểu mẫu đăng nhập; không có lỗi JavaScript runtime |
| Tạo bài đăng mới | Đạt | Mô phỏng backend; bài mới khởi tạo dạng nháp |
| Đăng công khai | Đạt | Kiểm tra yêu cầu tiêu đề/nội dung, trạng thái bài được chuyển sang đã đăng và dữ liệu được gửi tới backend mô phỏng |
| Tải nhiều chương | Đạt | Mô phỏng Storage; sắp xếp `01`, `02` theo số trong tên file và lưu hai URL audio vào truyện |
| Upload audio lớn | Đạt ở mức mô phỏng | Mô phỏng TUS; xác nhận endpoint direct-storage, header xác thực, metadata và chunk 6 MiB |
| Cấu hình triển khai | Đã rà soát | `netlify.toml`, `_headers`, `.nojekyll`, `.gitignore` |

## Những thay đổi chính

- Giữ lại thiết kế tối giản nền tối – điểm nhấn vàng, cấu trúc trang độc giả và các phần chức năng có sẵn.
- Thêm tạo bài đăng ở trạng thái nháp, kiểm tra nội dung trước khi đăng và thao tác ẩn/hiện bài.
- Thêm tải hàng loạt chương audio và nhạc nền; tự lấy tiêu đề theo tên file, sắp xếp tự nhiên theo số thứ tự.
- Kiểm tra định dạng và dung lượng file; giới hạn giao diện 50 MB mỗi file.
- Dùng TUS resumable upload cho file lớn hơn 6 MiB, có tiến độ và retry.
- Khi một file trong lô tải thất bại, giữ các file đã tải thành công, không tạo bản ghi URL rỗng.
- Thêm thao tác tạm khóa/kích hoạt tài khoản người dùng thường trong Admin.
- Tách thao tác xóa bình luận của Admin khỏi event handler bình luận ở trang độc giả.
- Hạn chế đọc công khai dữ liệu `site_content`; người đọc lấy nội dung qua RPC đã lọc bài nháp.
- Giữ lại bản nháp cục bộ nếu đồng bộ Supabase lỗi; khi mở lại Admin sẽ hỏi có khôi phục bản nháp hay dùng dữ liệu máy chủ.
- Admin dừng và báo lỗi khi không tải được dữ liệu máy chủ, tránh lấy dữ liệu mẫu để vô tình ghi đè dữ liệu thật.
- Cập nhật schema, RLS, Storage policies và hướng dẫn GitHub → Netlify.

## Giới hạn cần biết trước khi mở công khai

1. **Chưa thể kiểm thử backend thật.** Gói bàn giao không chứa Project URL, publishable/anon key, thông tin tài khoản hoặc quyền truy cập Supabase của bạn. Vì vậy SQL chưa được thực thi trên dự án thật; Auth, RLS thực tế, bucket và upload thật vẫn phải xác nhận sau khi bạn cấu hình.
2. **Netlify chưa được deploy từ tài khoản của bạn.** Tôi đã kiểm tra cấu hình tĩnh, nhưng không thể xác nhận URL website hoạt động trước khi repository và dự án Netlify của bạn được kết nối.
3. Kiểm thử upload và thao tác Admin dùng backend giả lập trong trình duyệt. Điều này xác nhận logic phía giao diện và dữ liệu gửi đi, không chứng minh Storage thật chấp nhận file.
4. Bucket `vtizen-media` được đặt công khai để khách truy cập có thể phát audio/xem ảnh bằng URL. Không lưu tài liệu riêng tư trong bucket này.
5. Chưa triển khai cổng thanh toán, subscription, khóa nội dung trả phí hoặc kiểm soát quyền nghe trả phí phía máy chủ. Không bật hoặc bán nội dung trả phí trước khi bổ sung và kiểm thử lớp quyền đó.
6. Schema cơ bản tạo unique index để chỉ có một Admin. Nếu database cũ đã có nhiều hồ sơ `role = 'admin'`, cần chọn giữ một Admin trước khi chạy SQL; nếu không câu lệnh tạo index sẽ báo lỗi.

## Thao tác sau khi giải nén

1. Mở `HUONG-DAN-A-Z.md` và làm theo thứ tự.
2. Tạo Supabase, chạy `supabase-schema.sql` trước, sau đó chạy `supabase-schema-v2.sql`.
3. Thay hai giá trị mẫu trong `supabase-config.js` bằng Project URL và publishable/anon key.
4. Đưa các file trong thư mục `vtizen-audio` lên thư mục gốc repository GitHub (phải nhìn thấy `index.html` ngay ở root).
5. Kết nối repository đó với Netlify; build command để trống, publish directory là `.`.
6. Cấu hình Supabase Auth Site URL/Redirect URLs, tạo tài khoản rồi cấp `role = admin` cho đúng một hồ sơ.
7. Thực hiện đầy đủ checklist kiểm thử trực tiếp trước khi chia sẻ website cho công chúng.
