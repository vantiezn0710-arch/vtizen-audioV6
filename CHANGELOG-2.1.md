# VTizen Audio — Phase 2.1

- Giữ nguyên cấu trúc và nhận diện giao diện gốc.
- Cải tiến luồng Admin cho bài đăng nháp, đăng công khai/ẩn bài, tải nhiều chương audio và nhiều nhạc nền.
- Thêm TUS resumable upload cho file audio lớn hơn 6 MiB; giới hạn giao diện 50 MB/file.
- Tăng độ an toàn khi tải nhiều file, đồng bộ dữ liệu và khôi phục bản nháp chưa đồng bộ.
- Tách nội dung công khai khỏi dữ liệu Admin bằng RPC lọc bài nháp.
- Siết RLS cho hồ sơ, nội dung website, bình luận, Storage và vai trò Admin.
- Bổ sung cấu hình Netlify và hướng dẫn triển khai chi tiết.
- Ghi lại phạm vi kiểm tra và các phần còn cần xác minh trên Supabase/Netlify thật trong `BAO-CAO-KIEM-TRA.md`.
