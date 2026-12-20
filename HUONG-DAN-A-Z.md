# VTIZEN AUDIO — HƯỚNG DẪN TRIỂN KHAI A–Z

Bản hướng dẫn dành cho bộ mã nguồn Phase 2.1. Thực hiện đúng thứ tự để đưa website lên GitHub, kết nối Supabase và triển khai bằng Netlify.

## 0. Các thành phần và điều kiện

- `index.html`: website dành cho độc giả.
- `admin.html`: giao diện quản trị. Admin đăng nhập bằng tài khoản đã được cấp quyền.
- `vt-extra.js`: tính năng bổ sung như playlist, trả lời bình luận, hộp thư, bảng xếp hạng và sự kiện.
- `supabase-config.js`: nơi điền URL dự án và publishable/anon key.
- `supabase-schema.sql`: bảng dữ liệu, RLS, Storage và chính sách cơ bản.
- `supabase-schema-v2.sql`: các bảng/tính năng bổ sung.
- Nội dung thô trong `site_content` chỉ Admin được đọc; website độc giả đọc qua RPC `vt_public_site_content()` để không lộ bài nháp.
- `netlify.toml`, `_headers`: cấu hình triển khai và header bảo mật cho Netlify.

Bạn cần tài khoản GitHub, Supabase và Netlify. Supabase và Netlify có thể có giới hạn miễn phí, nhưng quota, giới hạn băng thông/lưu trữ và điều kiện gói thay đổi theo thời điểm. Kiểm tra bảng giá hiện hành trước khi mở website cho lượng người dùng lớn.

## 1. Tạo dự án Supabase

1. Mở https://supabase.com và đăng nhập.
2. Tạo dự án mới (`New project`), đặt tên `vtizen-audio`.
3. Chọn khu vực gần người dùng, ví dụ Singapore nếu có trong danh sách.
4. Đặt Database Password mạnh và lưu riêng ở nơi an toàn. **Không đưa mật khẩu này vào GitHub hoặc file cấu hình website.**
5. Chờ dự án khởi tạo hoàn tất.

### 1.1 Tạo bảng và chính sách bảo mật

1. Trong Supabase, mở **SQL Editor** → tạo query mới.
2. Mở `supabase-schema.sql`, sao chép toàn bộ, dán vào SQL Editor và chạy.
3. Khi bước 1 thành công, mở `supabase-schema-v2.sql`, sao chép toàn bộ, dán vào query mới và chạy.
4. Nếu SQL Editor báo lỗi, không bỏ qua và không chạy website chính thức. Đọc thông báo lỗi; kiểm tra xem đã chạy schema cơ bản trước schema v2 chưa.
5. Mở **Table Editor** và xác nhận có các bảng: `profiles`, `site_content`, `user_library`, `comments`, `comment_likes`, `messages`, `playlists`, `playlist_items`.
6. Mở **Storage** và xác nhận bucket `vtizen-media` được tạo.

Hai file SQL được thiết kế để chạy theo thứ tự. Tránh chạy lặp lại các đoạn SQL đã chỉnh sửa thủ công nếu bạn không hiểu tác dụng của chúng.

### 1.2 Lấy khóa kết nối công khai

1. Mở **Project Settings** → **API** (tên mục có thể thay đổi theo giao diện Supabase).
2. Sao chép **Project URL**.
3. Sao chép **publishable key** hoặc khóa **anon public** dành cho client.
4. Không sao chép `service_role`, secret key hoặc Database Password vào website. Những khóa đó có quyền quá cao và không được phép xuất hiện trong mã nguồn frontend.

### 1.3 Cấu hình website kết nối Supabase

Mở `supabase-config.js` bằng trình soạn thảo văn bản. Ở đầu file, thay đúng hai giá trị mẫu `SUPABASE_URL` và `SUPABASE_ANON_KEY` bằng thông tin dự án của bạn:

```js
const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY";
```

Giữ nguyên cú pháp `const`, dấu nháy và dấu chấm phẩy. Không đổi tên biến và không đưa khóa bí mật vào file này. Lưu lại rồi tải file đã sửa lên GitHub (commit) để Netlify nhận phiên bản mới.

## 2. Đưa mã nguồn lên GitHub

1. Mở https://github.com và đăng nhập.
2. Chọn **New repository**, đặt tên `vtizen-audio`.
3. Có thể chọn Private trong khi đang thử nghiệm. Nếu muốn công khai mã nguồn, chọn Public nhưng vẫn tuyệt đối không commit secret key.
4. Giải nén ZIP trên thiết bị.
5. Mở thư mục `vtizen-audio` bên trong gói vừa giải nén. Chọn **các tệp bên trong thư mục này**, không tải nguyên thư mục bọc `vtizen-audio` lên thành một tầng con.
6. Trong GitHub repository, chọn **Add file → Upload files** (hoặc liên kết tải file có sẵn).
7. Tải lên tối thiểu các mục: `index.html`, `admin.html`, `vt-extra.js`, `supabase-config.js`, `supabase-schema.sql`, `supabase-schema-v2.sql`, `netlify.toml`, `_headers`, `README.txt`, `HUONG-DAN-A-Z.md`.
8. Kéo xuống, nhập thông điệp commit và bấm **Commit changes**.
9. Mở trang chủ repository. Phải nhìn thấy `index.html` ngay ở thư mục gốc repository, không phải trong một thư mục con.

## 3. Triển khai GitHub → Netlify

1. Mở https://app.netlify.com và đăng nhập bằng GitHub.
2. Chọn **Add new site** hoặc **Add new project** → **Import an existing project**.
3. Chọn GitHub, cấp quyền truy cập repository `vtizen-audio`.
4. Chọn repository đúng.
5. Cấu hình build:
   - Build command: để trống.
   - Publish directory: `.`
   - Base directory: để trống (repository đã có `index.html` ở thư mục gốc).
6. Bấm Deploy. Netlify sẽ cấp URL dạng `https://ten-site.netlify.app`.
7. Mở URL đó. Nếu thấy website VTizen Audio thì phần triển khai frontend đã hoạt động.
8. Muốn đổi tên URL: vào phần cấu hình Site / Domain management / Change site name (tên mục có thể thay đổi), chọn tên còn khả dụng.
9. Từ lần sau, mỗi lần commit thay đổi lên nhánh đã kết nối, Netlify sẽ tự chạy deploy mới.

**Không dùng GitHub Pages đồng thời làm nơi xuất bản nếu bạn đã chọn Netlify.** GitHub lưu mã nguồn; Netlify phục vụ website.

## 4. Cấu hình URL xác thực Supabase

Sau khi có URL Netlify:

1. Quay lại Supabase → **Authentication** → **URL Configuration**.
2. Site URL: điền URL website Netlify, ví dụ `https://ten-site.netlify.app`.
3. Thêm URL này vào Redirect URLs. Để hỗ trợ URL preview hoặc domain riêng, chỉ thêm những URL bạn thật sự sử dụng.
4. Lưu cấu hình.
5. Trong Authentication → Providers, kiểm tra Email provider đã bật.
6. Nếu bật xác nhận email, cấu hình email sender/SMTP phù hợp. Email thử nghiệm mặc định có thể bị giới hạn số lượng hoặc bị đưa vào thư rác.

## 5. Tạo và cấp quyền cho tài khoản Admin duy nhất

1. Mở website Netlify, vào **Tài khoản** → **Đăng ký**.
2. Đăng ký bằng email bạn sẽ dùng làm Admin. Hoàn thành xác nhận email nếu Supabase yêu cầu.
3. Đăng nhập tài khoản đó.
4. Trong Supabase → **Table Editor** → `profiles`, tìm đúng dòng có email của bạn.
5. Chỉ sửa cột `role` của dòng đó thành `admin`; giữ `status` là `active`.
6. Lưu thay đổi. Cơ sở dữ liệu có unique index để không cho tạo thêm Admin thứ hai.
7. Đăng xuất rồi đăng nhập lại. Nút **Quản trị** sẽ xuất hiện nếu vai trò được cấp đúng.

Nếu bạn đã có nhiều dòng `role = admin` từ lần chạy thử trước đó, phải chọn giữ lại một Admin trước khi tạo unique index; SQL sẽ báo lỗi nếu dữ liệu cũ có nhiều Admin. Không xóa hoặc sửa role nếu chưa xác định đúng tài khoản.

## 6. Sử dụng Admin

### 6.1 Đăng truyện

1. Vào **Quản trị** → **Truyện** → **Thêm truyện**.
2. Nhập tên truyện; tác giả, thể loại, ảnh bìa và mô tả là các trường nên điền.
3. Ảnh bìa: dán URL ảnh hoặc tải JPG/PNG/WEBP từ thiết bị.
4. Ở khu vực **Tải nhiều chương audio một lần**, chọn nhiều file cùng lúc. Nên đặt tên file theo thứ tự `01 - Mo dau.mp3`, `02 - Chuong 2.mp3` để hệ thống sắp xếp đúng.
5. Hệ thống tạo chương theo tên file. Bạn có thể sửa tên chương, thay link audio, tải lại riêng từng file hoặc đổi thứ tự bằng ▲/▼.
6. Dán nội dung chữ vào ô nội dung từng chương để độc giả có thể đọc trực tiếp; audio và nội dung chữ là hai trường độc lập.
7. Bấm **Lưu truyện**. Chờ thông báo lưu trực tuyến thành công/khớp bản đã đăng trước khi đóng trang.

### 6.2 Đăng bài thông báo

1. Vào **Bài đăng** → **Tạo bài đăng**.
2. Nhập tiêu đề và nội dung. Bản mới được lưu ở trạng thái **NHÁP**, chưa xuất hiện trên trang chủ.
3. Kiểm tra lại dấu câu, xuống dòng và nội dung.
4. Bấm **Đăng công khai** để hiển thị bài. Bấm **Ẩn bài** để rút bài khỏi trang chủ mà không xóa nội dung.
5. Trang chủ chỉ hiển thị tối đa 5 bài đã đăng gần nhất.

### 6.3 Quản lý nhạc nền

1. Vào **Nhạc nền**.
2. Dùng khu vực tải nhiều file để chọn nhiều bài nhạc cùng lúc; tiêu đề mặc định lấy từ tên file.
3. Sửa tên bài, nghệ sĩ và link nếu cần.
4. Bấm ▶ để nghe thử. Xóa bài nếu không muốn dùng.

### 6.4 Quản lý người dùng

1. Vào **Người dùng** để xem danh sách tài khoản.
2. Với tài khoản thường, bấm **Tạm khóa** để ngăn tài khoản dùng các chức năng ghi dữ liệu; bấm **Kích hoạt** để mở lại.
3. Không thể khóa tài khoản Admin từ giao diện này. Vai trò Admin không được cấp từ giao diện công khai.

### 6.5 Các khu vực khác

- **Bình luận**: xem và xóa bình luận vi phạm.
- **Hộp thư**: đọc yêu cầu hỗ trợ, nhập phản hồi và lưu.
- **Sự kiện**: chọn mẫu Noel/Tết/Halloween hoặc tạo sự kiện tùy chỉnh; có thể đặt ngày bắt đầu/kết thúc và bật/tắt.
- **Trang người dùng**: xem các trang công khai bên trong khung mô phỏng.
- **Dữ liệu**: xuất JSON để sao lưu hoặc nhập lại dữ liệu.

## 7. Kiểm tra bắt buộc trước khi chia sẻ website

Thử bằng ít nhất hai trình duyệt hoặc một trình duyệt và cửa sổ ẩn danh:

- Trang chủ mở được trên điện thoại và máy tính.
- Người chưa đăng nhập xem được truyện và bài đăng công khai.
- Đăng ký, xác nhận email, đăng nhập, đăng xuất hoạt động.
- Tài khoản Admin mới vào được trang quản trị; tài khoản thường không vào được.
- Admin tạo một truyện thử, tải hai chương audio, lưu và tải lại trang để xác nhận dữ liệu còn.
- Người dùng mở truyện, nghe audio, chuyển chương, đọc nội dung chữ và dùng giọng đọc máy nếu thiết bị hỗ trợ.
- Bài đăng ở trạng thái nháp không xuất hiện trên trang chủ; bài đã đăng thì xuất hiện; bài ẩn thì biến mất.
- Nhạc nền tải lên được, nghe thử được và có thể điều chỉnh trong giao diện người dùng.
- Bình luận, phản hồi, playlist, hộp thư và sự kiện hoạt động sau khi đã chạy cả hai file SQL.
- Tài khoản người dùng thường có thể bị tạm khóa và kích hoạt lại từ Admin.
- Thử đăng nhập bằng tài khoản thường vào URL `.../admin.html` hoặc `...?admin=1`: không được cấp quyền quản trị.

## 8. Sao lưu và vận hành

- Trước mỗi đợt cập nhật lớn, tải `data.json` trong Admin → Dữ liệu.
- Sao lưu bảng Supabase quan trọng định kỳ; file JSON không bao gồm tài khoản, tin nhắn và toàn bộ metadata Storage.
- Không xóa file trong Storage nếu còn truyện/chương đang tham chiếu URL đó.
- Sau khi cập nhật mã trên GitHub, kiểm tra Netlify → Deploys để chắc chắn bản deploy mới đã thành công.
- Nếu thay đổi SQL, sao lưu dữ liệu trước và ghi lại migration đã chạy.

## 9. Lỗi thường gặp

| Hiện tượng | Kiểm tra / xử lý |
|---|---|
| Website báo chưa cấu hình Supabase | Kiểm tra `SUPABASE_URL`, publishable/anon key trong `supabase-config.js`, sau đó commit file lên GitHub và đợi deploy. |
| Admin báo chưa được cấp quyền | Kiểm tra `profiles.role = admin` và `status = active` của đúng email. |
| Không tải được file | Kiểm tra dung lượng tối đa 50 MB/file, định dạng, bucket `vtizen-media`, chính sách Storage và quyền Admin. Với file trên 6 MiB, kiểm tra CDN `tus-js-client` có tải thành công không. |
| Bài đăng không hiện | Kiểm tra trạng thái đã là **ĐÃ ĐĂNG** hay vẫn là **BẢN NHÁP**. |
| Quên mật khẩu không nhận email | Kiểm tra Site URL / Redirect URLs, spam, xác nhận email và cấu hình gửi thư của Supabase. |
| Playlist / hộp thư / bảng xếp hạng lỗi | Xác nhận đã chạy `supabase-schema-v2.sql` sau schema cơ bản và các RPC có trong schema. |
| Website vẫn hiện bản cũ | Kiểm tra deploy mới trên Netlify, sau đó tải lại cứng hoặc xóa cache trình duyệt. |
| Audio không phát | Kiểm tra URL audio mở công khai được, file không hỏng, MIME type đúng và trình duyệt không chặn phát tự động. |

## 10. Bảo mật và giới hạn hiện tại

- Chỉ đưa publishable/anon key vào frontend. Không dùng service role key ở bất kỳ file HTML/JS nào.
- Bảng dữ liệu bật RLS. Dù vậy, cần kiểm tra chính sách và log dự án thực tế sau khi chạy SQL.
- Bucket `vtizen-media` là bucket công khai để người đọc có thể phát audio và xem ảnh bằng URL. Không tải tài liệu riêng tư hoặc dữ liệu nhạy cảm vào bucket này.
- Giới hạn UI hiện tại là 50 MB/file. Hạn mức thực tế còn phụ thuộc cấu hình Storage và gói Supabase.
- Website chưa tích hợp thanh toán, khóa truyện trả phí, subscription, hoặc liên kết audio có chữ ký. Không quảng bá hay thu tiền cho nội dung trả phí trước khi triển khai kiểm soát quyền truy cập ở phía máy chủ và kiểm thử cổng thanh toán.
- Người quản trị phải có quyền sử dụng hợp pháp với truyện, ảnh bìa và bản ghi âm được đăng tải.
