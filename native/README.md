# Ditmememe cho Android và iOS

Ứng dụng dùng JavaScript và Capacitor 7. Giao diện chạy trong WebView với tài nguyên đóng gói cục bộ. Các phiên bản đã cài cần APK mới khi giao diện thay đổi.

- ../mobile/data.js chứa danh mục. ../mobile/app.js xử lý giao diện, tìm kiếm, bộ nhớ cục bộ và nguồn Văn mẫu.
- ../index.html là bản web đã build. prepare.mjs tạo www và chèn services.js riêng cho thiết bị.
- services.js tích hợp Clipboard, Filesystem, Share, Browser và nút Back Android. Ảnh tải về Documents/Ditmememe trên Android. Nếu không ghi được, ứng dụng mở bảng chia sẻ.
- android và ios chứa dự án nền tảng. Không sửa trực tiếp tài nguyên trong www hay assets/public.

## Android

Dùng Node 22+, npm, JDK 21 và Android SDK 35. Chạy trong native với ANDROID_HOME và JAVA_HOME đã cấu hình.

```powershell
npm ci
npm run sync
cd android
.\gradlew.bat assembleDebug
```

APK ở android/app/build/outputs/apk/debug/app-debug.apk. Bản debug chỉ dùng thử. Giữ cùng khóa ký nếu cài đè và muốn giữ dữ liệu. Không đưa khóa ký vào Git.

Khi sửa mã web, chạy node mobile/build.mjs từ gốc repo trước bước sync. Lệnh này cần thư mục Meme bên cạnh repo. Để đóng gói lại bản index.html đã có thì không cần thư mục ảnh ngoài.

## iOS

Trên macOS chạy npm ci, npm run sync rồi mở ios/App/App.xcodeproj bằng Xcode. Chọn Signing Team và thiết bị. Dùng Swift Package Manager. Kiểm tra biểu tượng, quyền riêng tư, chia sẻ và ký ứng dụng trước khi phát hành.

## Kiểm thử

node mobile/test.mjs từ gốc repo trên Windows kiểm tra phần web với Chrome và thư mục ảnh gốc. Trên thiết bị thử điều hướng, tải ảnh, chia sẻ, mở Shopee và tải lại dữ liệu đã lưu. Văn mẫu cần mạng lần đầu. Dữ liệu đã lưu tách biệt với trình duyệt. Không có backend hoặc đăng nhập thật.

## APK thử bố cục quảng cáo
Từ native chạy node prepare.mjs --trial-ads rồi npx cap copy android và build assembleDebug. Chạy node trial.test.mjs và node trial-ui.test.mjs để kiểm tra. Bản này dùng mô phỏng cục bộ, chưa có SDK Start.io. Chạy npm run sync trước khi build lại bản thường.

## Start.io Android 1.3
Chạy node prepare.mjs rồi npx cap copy android. Dùng compileSdk 36. App ID mặc định là 211414856. Có thể ghi đè bằng biến môi trường STARTIO_APP_ID, sau đó chạy gradlew.bat assembleDebug trong android để dùng quảng cáo thử của SDK. Chỉ thêm -PliveAds=true khi đã kiểm tra ID, quyền phân phối, nội dung, thông báo quyền riêng tư, luồng đồng ý theo khu vực và kiểm thử thiết bị. Không tự bấm quảng cáo thật. Bản trial dùng provider mô phỏng riêng. Kiểm tra native view khi cuộn, xoay màn hình, chuyển Affiliate, bấm lưu và đóng quảng cáo trước phát hành.

