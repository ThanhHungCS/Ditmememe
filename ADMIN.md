# Quản trị Ditmememe

## Dùng trên máy

Mở Mo-Admin.cmd trên Windows có Node.js 24 và giữ cửa sổ đó mở. Nếu trình duyệt mở quá sớm, tải lại trang. Nếu cổng 4173 đã được dùng bởi phiên trước, tiếp tục dùng phiên đó. Có thể chạy `node preview.mjs` trong thư mục này sau khi build.

- [Quản trị](http://127.0.0.1:4173/admin/) cho phép thêm nhiều meme, quản lý văn mẫu và sản phẩm, điều chỉnh quảng cáo, xem 200 thay đổi gần nhất.
- [Web thử nghiệm](http://127.0.0.1:4173/) nhận thay đổi trên cùng trình duyệt. Khi dùng trình duyệt khác, tải lại trang.
- Giữ bản sao thư mục `.cms` gồm dữ liệu và ảnh. Không đưa thư mục này lên Git. Bản thử chỉ mở trên máy, ai dùng máy đều có thể quản trị. Không chuyển tiếp cổng ra Internet.
- Ảnh JPG, WebP hoặc PNG tối đa 5 MB mỗi tệp. Ưu tiên cao đứng trước. Nội dung gốc vẫn nằm trong bộ cài, thao tác ẩn hoặc xóa loại bài khỏi danh sách. Tệp ảnh đã tải lên được giữ lại kể cả khi xóa bài. Không dùng cho dữ liệu riêng tư.
- Văn mẫu cũ tiếp tục tải từ nguồn ngoài. Nếu nguồn đó lỗi, bài mới trong hệ thống quản trị vẫn hoạt động. Chỉ đăng nội dung có quyền sử dụng.
- Cài đặt quảng cáo dành cho bản Android đã kết nối máy chủ. Web thử nghiệm không phát quảng cáo Start.io.

## Đồng bộ trực tuyến

Admin chạy trên Cloudflare Workers tại https://ditmememe-admin.npthungit1609.workers.dev/. Mở đúng địa chỉ này để thay đổi nội dung trực tuyến. Mo-Admin.cmd chỉ thay đổi kho trên máy. Sau khi lưu trực tuyến, tải lại web hoặc chuyển ứng dụng Android 1.5 sang nền rồi mở lại để nhận thay đổi. Ứng dụng đang mở kiểm tra mỗi 5 phút.

Supabase Auth xác thực người dùng. Chính sách cms_owner giới hạn quyền đọc và ghi bảng cms theo UUID. Worker dùng phiên của người đăng nhập và binding IMAGES tới bucket R2 riêng ditmememe-images. Ảnh có đường dẫn công khai, ẩn bài không thu hồi liên kết ảnh. Web và Android đọc hàm feed, chỉ nhận các thay đổi công khai so với nội dung đóng gói. Văn mẫu cũ vẫn cần nguồn bên ngoài.

Khi tạo môi trường mới, chạy supabase/schema.sql, tạo tài khoản Auth rồi điền UUID vào hai vị trí OWNER_UUID trong supabase/feed.sql trước khi chạy tệp này. Cập nhật URL và publishable key trong admin/public.js. Không dùng khóa bí mật. Edge Function cũ không cần triển khai.

Chạy node mobile/build.mjs với thư mục Meme bên cạnh repo. Lệnh tạo index.html và .admin-dist. Dùng wrangler deploy cho Admin, triển khai index.html qua nhánh main cho web. Trong native chạy node prepare.mjs rồi node node_modules/@capacitor/cli/bin/capacitor copy android trước khi build APK. Không cần build lại khi chỉ thay đổi nội dung.

## Tài khoản và đóng góp từ bản 1.6

Người dùng chọn biểu tượng tài khoản ở đầu danh sách. Khách vẫn xem, tìm kiếm, tải ảnh và sao chép văn mẫu. Sau khi đăng nhập, mục lưu và yêu thích đi theo tài khoản. Tùy chọn nhập mục cũ chỉ hiện nếu còn dữ liệu lưu trên thiết bị. Người dùng được đổi tên hai lần trong 30 ngày. Email hiện chưa yêu cầu xác minh nên không dùng làm bằng chứng sở hữu.

Trong Admin online, mở **Duyệt bài**. Bài chờ duyệt không xuất hiện trong nguồn cấp công khai. Mỗi lần duyệt hợp lệ đăng một bài và ghi 10 điểm trong cùng giao dịch. Từ chối không cộng điểm. Trạng thái nằm trong mục tài khoản của người gửi. Tài khoản có thể có tối đa 10 bài chờ xử lý.

Khi thiết lập môi trường khác, cấu hình bí mật MEMBER_GATE trong Wrangler, thay mã băm SHA-256 tương ứng và UUID quản trị trong supabase/members.sql rồi chạy một lần sau schema.sql và feed.sql. Không ghi bí mật vào repo. Đổi URL Worker trong SQL và mobile/account.js. Các tệp ảnh chờ kiểm duyệt nằm trong thư mục pending của bucket riêng. Giữ bucket ở chế độ riêng tư.

### Sản phẩm do thành viên gửi từ bản 1.6.1

Chạy supabase/products.sql một lần sau members.sql khi tạo môi trường mới. Dùng cùng UUID quản trị, mã băm MEMBER_GATE và tên miền Worker cho cả hai tệp. Trong Hàng ngon, thành viên chọn **+ Đăng sản phẩm**, thêm tên, ảnh và link Shopee của mình. Kiểm tra đích đến của link trong **Duyệt bài** trước khi đăng. Nút **Mua ngay** giữ nguyên link người gửi. Mỗi bài được duyệt cộng 10 điểm.

## Kiểm thử trên Windows

- `node mobile/test.mjs` kiểm tra web trên Chrome.
- `node mobile/test.mjs --admin` chạy thử bằng thư mục tạm và cổng 4179.
- `node supabase/test-members.mjs` dùng @electric-sql/pglite để kiểm thử giao dịch trong cơ sở dữ liệu tạm. Có thể đặt PGLITE_PATH tới thư mục gói nếu cài bên ngoài repo.

Từ 1.6.2, chạy supabase/guest-products.sql sau products.sql với cùng cấu hình. Khách dùng Hàng ngon → + Đăng sản phẩm, tối đa 10 bài mỗi giờ theo mã băm IP. Bài khách cần duyệt và không cộng điểm. Bài thành viên vẫn nhận 10 điểm khi duyệt.

Từ 1.6.4, chạy supabase/product-categories.sql một lần sau guest-products.sql. Các điểm nổi bật cũ được nối vào mô tả theo từng dòng. Biểu mẫu đăng sản phẩm nhận danh mục để tìm kiếm và hiển thị khi duyệt.
