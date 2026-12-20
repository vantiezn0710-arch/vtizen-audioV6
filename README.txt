VTIZEN AUDIO — BẢN HOÀN THIỆN GIAI ĐOẠN 2.1

Bắt đầu bằng cách đọc HUONG-DAN-A-Z.md.

Thư mục triển khai:
- index.html: website cho độc giả.
- admin.html: giao diện quản trị độc lập / được nhúng vào website.
- vt-extra.js: tính năng mở rộng (tài khoản, playlist, bình luận, sự kiện, Admin).
- supabase-config.js: URL + publishable/anon key của dự án Supabase.
- supabase-schema.sql: tạo cấu trúc dữ liệu và chính sách bảo mật cơ bản.
- supabase-schema-v2.sql: bình luận mở rộng, playlist, hộp thư, bảng xếp hạng.
- netlify.toml + _headers: cấu hình triển khai và header bảo mật cơ bản.

Tính năng Admin được cải tiến:
- Bài đăng mới ở trạng thái NHÁP; chỉ xuất hiện công khai sau khi bấm “Đăng công khai”.
- Tải nhiều chương audio cùng lúc; tên file được chuyển thành tên chương.
- Tải nhiều bài nhạc nền cùng lúc.
- Kiểm tra định dạng/kích thước file trước khi tải; giới hạn giao diện 50 MB/file; audio trên 6 MiB dùng TUS resumable upload.
- Quản trị có thể tạm khóa/kích hoạt tài khoản thường. Cơ sở dữ liệu giới hạn tối đa một tài khoản Admin.

LƯU Ý: Website chưa tích hợp thanh toán/nội dung trả phí. Không phát hành nội dung nếu chưa có quyền sử dụng hợp pháp. Trước khi mở công khai, cần điền Supabase URL/key, chạy cả hai file SQL theo đúng thứ tự, cấp quyền Admin và cấu hình URL xác thực.
