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
| **Dung lượng APK release (đo sơ bộ)** | **14 MB** | **1,8 MB** *(cùng mã nguồn, chỉ khác R8)* |

## 6 kỹ thuật

Chi tiết thiết kế, kịch bản kiểm chứng và phương pháp đo được mô tả tại [docs/KE_HOACH_TOI_UU.md](docs/KE_HOACH_TOI_UU.md).

| Mã | Kỹ thuật | Trạng thái |
| :--- | :--- | :--- |
| **H1** | R8 + Baseline/Startup Profile | Đang làm (R8 xong) |
| **H2** | Định tuyến AI lai | Chưa làm |
| **H3** | Tối ưu recomposition màn chat | Chưa làm |
| **B1** | Chống prompt injection | Chưa làm |
| **B2** | Che PII trên máy | Chưa làm |
| **B3** | Bảo vệ API key và mã hóa DB | Chưa làm |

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
