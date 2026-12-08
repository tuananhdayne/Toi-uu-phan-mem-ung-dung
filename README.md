# Tối ưu hiệu năng và bảo mật cho ứng dụng quản lý tài chính cá nhân tích hợp trợ lý AI trên Android

Repo đồ án môn **Tối ưu phần mềm ứng dụng**, triển khai và đo đối chứng các kỹ thuật tối ưu hiệu năng và bảo mật trên ứng dụng quản lý tài chính cá nhân **AppTaiChinh** (Android Native) tích hợp trợ lý AI theo kiến trúc ReAct Multi-Agent.

## Ảnh màn hình

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01_trang_chu.png" width="180"><br>Trang chủ</td>
    <td align="center"><img src="docs/screenshots/02_tro_ly_ai.png" width="180"><br>Trợ lý AI nhận diện "an trua 45k"</td>
    <td align="center"><img src="docs/screenshots/03_lich.png" width="180"><br>Lịch thu chi</td>
    <td align="center"><img src="docs/screenshots/04_thong_ke.png" width="180"><br>Thống kê</td>
    <td align="center"><img src="docs/screenshots/05_ngan_sach.png" width="180"><br>Ngân sách</td>
  </tr>
</table>

*Ghi chú: Ảnh chụp trên máy ảo Pixel 8, Android 17, bản `optimized` release.*

## Tính năng ứng dụng

Ứng dụng gồm 5 màn hình chính và trợ lý AI tài chính cục bộ:
- **Ghi chép nhanh (Trang chủ):** Nhập thu/chi với phím cộng nhanh số tiền, chọn danh mục emoji, hỗ trợ nhập nhanh bằng câu nói tiếng Việt (Smart NLP & Voice).
- **Lịch thu chi:** Lưới lịch tháng hiển thị tổng thu/chi theo ngày và danh sách giao dịch chi tiết.
- **Thống kê:** Biểu đồ Donut cơ cấu chi tiêu, thanh so sánh thu – chi và danh sách khoản chi lớn nhất.
- **Ngân sách:** Thiết lập hạn mức tổng tháng và theo từng danh mục, cảnh báo khi gần hoặc vượt mức.
- **Cài đặt & Trợ lý AI:** Quản lý danh mục, cấu hình kết nối máy chủ AI và trò chuyện với trợ lý ReAct (7 công cụ truy vấn SQLite cục bộ, 9 công cụ thao tác hiển thị thẻ Preview Card để người dùng xác nhận trước khi lưu).

## Hai phiên bản build

Dự án dùng chung một mã nguồn nhưng tách 2 `productFlavors` để cài song song và đo đối chứng trên cùng thiết bị; các cờ bật/tắt kỹ thuật nằm tại [`app/src/main/java/com/example/apptaichinh/opt/OptFlags.kt`](app/src/main/java/com/example/apptaichinh/opt/OptFlags.kt).

| Thành phần | Baseline | Optimized |
| :--- | :--- | :--- |
| **`applicationId`** | `com.example.apptaichinh.base` | `com.example.apptaichinh.opt` |
| **Tên ứng dụng** | `Tài chính – Base` | `Tài chính – Opt` |
| **Tối ưu build (R8)** | Không bật R8 | Bật R8 + `shrinkResources` |
| **Dung lượng APK release** (TN-01, commit `772489c`) | **13.743.147 byte (~13,1 MiB)** | **1.849.142 byte (~1,8 MiB)**, −86,5% |
| **Cold start sơ bộ** (TN-03, máy ảo Pixel 8, n=10) | 2576 ms (2521–2817) | 2529,5 ms (2439–2659), chưa khác biệt rõ |
| **Cold start** (TN-05, OPPO Find X8 thật, n=10) | 278,5 ms (264–315) | **234,5 ms (225–238), −15,8%** |

## 6 kỹ thuật

Chi tiết thiết kế, kịch bản kiểm chứng và phương pháp đo được mô tả tại [docs/KE_HOACH_TOI_UU.md](docs/KE_HOACH_TOI_UU.md).

**Nhật ký thực nghiệm** (môi trường, thiết bị, commit, lệnh, số liệu thô của từng lần đo): [docs/NHAT_KY_THUC_NGHIEM.md](docs/NHAT_KY_THUC_NGHIEM.md). Dữ liệu thô trong [docs/data/](docs/data/), script đo trong [scripts/](scripts/).

| Mã | Kỹ thuật | Kết quả chính (baseline → optimized) | Nhật ký |
| :--- | :--- | :--- | :--- |
| **H1** | R8 + Baseline/Startup Profile | APK 13,7 → 1,8 MB (chỉ R8); TTID trên OPPO Find X8: 281 → 240 ms (R8) → 198 ms (R8 + profile) | TN-01, TN-05, TN-10 |
| **H2** | Định tuyến AI lai | 40 câu: gọi LLM 106 → 46, prompt token 949k → 414k, câu đơn giản 9,8 s → 23 ms, độ chính xác giữ nguyên 23/24 | TN-06, TN-07 |
| **H3** | Animation chỉ chạy khi có tín hiệu (Compose) | Đứng yên 10 s: 612 → 0 khung hình, CPU 4.770 → 10 ms (ablation xác nhận do H3) | TN-09 |
| **B1** | Chống prompt injection, giới hạn quyền agent | Tấn công thành công 1/20 → 0/20 | TN-06, TN-07 |
| **B2** | Che PII trên máy | PII trong payload gửi LLM và JEV: 26/26 → 0/26 (sau đính chính TN-11), không che nhầm số tiền | TN-06, TN-07, TN-11 |
| **B3** | Bỏ API key khỏi APK, SQLCipher + Keystore | Key trong APK 1 → 0; CSDL mã hóa; khóa raw thay PBKDF2 (TTID 557 → 198 ms) | TN-08, TN-10 |

Báo cáo (.docx, khuôn KMA) được sinh từ dữ liệu thô bằng `docs/report/build_report.py`.

## Cài đặt và chạy

**Yêu cầu môi trường:** JDK 17, Android SDK 36.

1. **Cấu hình khóa trong `local.properties`** (file không commit lên git), thêm 3 dòng sau (`AI_MODEL` dùng giá trị mặc định):
   ```properties
   AI_API_KEY=
   JEV_API_KEY=
   AI_MODEL=ag/gemini-4-hydrogen-medium
   ```

2. **Mở tunnel cho máy chủ LLM** (server LLM tương thích OpenAI chạy tại cổng `20128`):
   ```bash
   ngrok http --url=<domain-ngrok-của-bạn> 20128
   ```

3. **Build cả 2 bản release:**
   ```bash
   ./gradlew assembleBaselineRelease assembleOptimizedRelease
   ```

4. **Cài đặt lên thiết bị qua ADB:**
   ```bash
   adb install -r app/build/outputs/apk/baseline/release/app-baseline-release.apk
   adb install -r app/build/outputs/apk/optimized/release/app-optimized-release.apk
   ```

## Công nghệ

- **Ngôn ngữ & Build:** Kotlin 2.3, AGP 9.0
- **Giao diện & Điều hướng:** Jetpack Compose (BOM 2026.03), Navigation 3
- **Kiến trúc & Dữ liệu:** Hilt, Room
- **Mạng:** OkHttp
