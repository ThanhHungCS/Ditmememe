# Quản trị Ditmememe

## Dùng trên máy

Mở Mo-Admin.cmd trên Windows có Node.js 24 và giữ cửa sổ đó mở. Nếu trình duyệt mở quá sớm, tải lại trang. Nếu cổng 4173 đã được dùng bởi phiên trước, tiếp tục dùng phiên đó. Có thể chạy `node preview.mjs` trong thư mục này sau khi build.

- [Quản trị](http://127.0.0.1:4173/admin/) cho phép thêm nhiều meme, quản lý văn mẫu và sản phẩm, điều chỉnh quảng cáo, xem 200 thay đổi gần nhất.
- [Web thử nghiệm](http://127.0.0.1:4173/) nhận thay đổi trên cùng trình duyệt. Khi dùng trình duyệt khác, tải lại trang.
- Giữ bản sao thư mục `.cms` gồm dữ liệu và ảnh. Không đưa thư mục này lên Git. Bản thử chỉ mở trên máy, ai dùng máy đều có thể quản trị. Không chuyển tiếp cổng ra Internet.
- Ảnh JPG, WebP hoặc PNG tối đa 5 MB mỗi tệp. Ưu tiên cao đứng trước. Nội dung gốc vẫn nằm trong bộ cài, thao tác ẩn hoặc xóa loại bài khỏi danh sách. Tệp ảnh đã tải lên được giữ lại kể cả khi xóa bài. Không dùng cho dữ liệu riêng tư.
- Văn mẫu cũ tiếp tục tải từ nguồn ngoài. Nếu nguồn đó lỗi, bài mới trong hệ thống quản trị vẫn hoạt động. Chỉ đăng nội dung có quyền sử dụng.
- Cài đặt quảng cáo dành cho bản Android đã kết nối máy chủ. Web thử nghiệm không phát quảng cáo Start.io.

## Khi triển khai trực tuyến

1. Tạo dự án Supabase, chạy `supabase/schema.sql` trong SQL Editor. Tạo một người dùng email đã xác nhận trong Auth, lưu UUID cho ADMIN_UID. Tắt tự đăng ký nếu không dùng.
2. Tạo bucket R2 lưu ảnh công khai. Đặt CORS cho GET từ trang web, trang quản trị, https://localhost và capacitor://localhost. Dùng tên miền ảnh riêng khi phát hành. Tạo khóa đọc ghi chỉ cho bucket này.
3. Đặt các biến bí mật trong Supabase Edge Functions gồm ADMIN_UID, R2_ACCOUNT_ID, R2_KEY_ID, R2_SECRET, R2_BUCKET, R2_PUBLIC_URL (URL HTTPS công khai của bucket). Không ghi khóa bí mật vào app hoặc Git.
4. Dùng Supabase CLI đã đăng nhập, chạy `supabase functions deploy content --project-ref PROJECT_REF --no-verify-jwt`. Hàm cho phép GET công khai. Mọi POST đều kiểm tra phiên Auth và UUID quản trị ở trong hàm. Kiểm tra GET chỉ trả bài công khai, POST thiếu token phải trả 401.
5. Sao chép admin/config.example.js thành admin/config.js, đặt url là URL gốc dự án Supabase không có dấu / cuối và key là publishable key. Chạy `node mobile/build.mjs` với thư mục Meme ở cạnh thư mục repo, rồi tải riêng thư mục admin đã tạo đủ base.js và config.js lên Cloudflare Pages. Không đặt khóa service role ở đây.
6. Đăng nhập, thử tạo và ẩn bài trên môi trường thử. Dữ liệu local tách riêng, chưa tự chuyển lên cloud. Cần tải lại ảnh và tạo lại bài muốn phát hành. Không chép địa chỉ 127.0.0.1 vào dữ liệu cloud.
7. Khi sẵn sàng, cập nhật index.html vào cùng dự án Vercel. Trong native, chạy `node prepare.mjs`, `node node_modules/@capacitor/cli/bin/capacitor copy android` rồi build lại ứng dụng. Với iOS dùng copy ios và Xcode trên macOS. Bản đã cài cũ cần cập nhật một lần. Sau đó app tải nội dung khi mở, khi quay lại và mỗi 5 phút khi đang hiển thị. Bản lưu gần nhất hỗ trợ khi mất mạng, ảnh từ xa vẫn cần mạng nếu chưa được trình duyệt lưu.
8. Theo dõi hạn mức dịch vụ và điều khoản dùng cho nội dung thương mại trước khi phát hành. Bản đầu lưu toàn bộ thay đổi trong một tài liệu JSON có kiểm tra phiên bản. Khi kho lớn nên chuyển sang phân trang và lưu từng bài riêng.

## Kiểm thử trên Windows

- `node mobile/test.mjs` kiểm tra web trên Chrome.
- `node mobile/test.mjs --admin` chạy thử bằng thư mục tạm và cổng 4179.
