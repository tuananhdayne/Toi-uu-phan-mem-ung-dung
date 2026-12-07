# Nhật ký thực nghiệm

Tài liệu ghi lại **mọi lần build, đo đạc và kiểm thử** của đồ án theo trình tự thời gian. Mỗi mục ghi rõ commit mã nguồn, thiết bị, lệnh đã chạy, số liệu thô và nhận xét, để người khác có thể kiểm tra và chạy lại.

## Quy ước

- **Mã mục:** `TN-xx` (thực nghiệm). Mỗi mục gồm: *Mục đích – Commit – Thiết bị – Cách làm – Kết quả – Nhận xét / Giới hạn*.
- **Commit:** là commit mà **mã nguồn ứng dụng** được build ra. Nếu đo trên mã chưa commit thì ghi rõ “working tree chưa commit” (tránh làm như vậy).
- **Số liệu thời gian:** báo cáo dạng *trung vị (nhỏ nhất – lớn nhất)*, kèm số lượt `n`. Dữ liệu thô lưu trong `docs/data/`.
- **Đo sơ bộ** khác với **đo chính thức**: đo sơ bộ chạy trên máy ảo để kiểm tra quy trình, không dùng làm kết luận cuối cùng của báo cáo.
- **Không sửa số liệu cũ.** Nếu phát hiện sai sót thì thêm mục mới để đính chính.
- **Điều kiện đo (mức tương đối):** đây là môi trường thực tế, không phải phòng thí nghiệm, nên không cố định tuyệt đối mức pin hay nhiệt độ. Yêu cầu là: (1) hai bản baseline/optimized luôn đo **xen kẽ trong cùng một phiên** để chịu cùng điều kiện; (2) không bật chế độ tiết kiệm pin, máy không quá nóng; (3) **ghi lại** mức pin và nhiệt độ của mỗi lần đo để người đọc tự đánh giá.

---

## 1. Môi trường

### 1.1. Máy phát triển (host)

| Thành phần | Giá trị |
|---|---|
| Hệ điều hành | Ubuntu 26.04.1 LTS, kernel Linux 7.0.0-44-generic, x86_64 |
| CPU | 12th Gen Intel Core i5-12450H, 12 luồng |
| RAM | 14 GiB |
| JDK | OpenJDK 17.0.21.1 |
| Gradle | 9.1.0 (wrapper của dự án) |

### 1.2. Phiên bản thư viện của dự án (theo `gradle/libs.versions.toml`)

| Thành phần | Phiên bản |
|---|---|
| Android Gradle Plugin | 9.0.1 |
| Kotlin | 2.3.20 (KSP 2.3.10) |
| Compose BOM | 2026.03.01 |
| Room | 2.8.4 |
| Hilt | 2.60.1 |
| OkHttp | 4.12.0 |
| compileSdk / targetSdk / minSdk | 36 / 36 / 24 |

### 1.3. Thiết bị thử nghiệm

**THIẾT BỊ A – Máy ảo Pixel 8** (dùng cho mọi mục từ TN-01 đến TN-04)

| Thuộc tính | Giá trị |
|---|---|
| AVD | `Pixel_8` |
| Android Emulator | 37.1.11.0 (build 15917651) |
| System image | `android-37.1 / google_apis_playstore_ps16k / x86_64` (trang bộ nhớ 16 KB, có Google Play) |
| `ro.product.model` | `sdk_gphone16k_x86_64` |
| Android / API | 17 / 37 |
| Build fingerprint | `google/sdk_gphone16k_x86_64/emu64xa16k:17/CP31.260623.012/16064790:user/dev-keys` |
| ABI | x86_64 |
| CPU ảo | 4 nhân (`hw.cpu.ncore=4`) |
| RAM | `hw.ramSize=2048` trong config; `/proc/meminfo` báo MemTotal 4.008.364 kB |
| Màn hình | 1080 × 2400, 420 dpi |
| Lệnh khởi động | `emulator -avd Pixel_8 -no-snapshot-save -no-boot-anim -gpu auto` |

**THIẾT BỊ B – Điện thoại thật OPPO Find X8** (dùng từ TN-05)

| Thuộc tính | Giá trị |
|---|---|
| Tên thương mại / model | OPPO Find X8 (`ro.vendor.oplus.market.name`) / `PKB110`, device `OP5A3DL1` |
| SoC | MediaTek `MT6991` (`ro.soc.model`), 8 nhân, xung tối đa các cụm: 2,4 / 3,3 / 3,626 GHz |
| RAM | MemTotal 11.651.444 kB |
| Android / API | 17 / 37, ColorOS `V17.0.0`, bản `PKB110_17.0.0.120(CN01)` |
| Bản vá bảo mật | 2026-09-01 |
| Build fingerprint | `OPPO/PKB110/OP5A3DL1:17/CP2A.260605.016/V.239ff1d_2a7f44_288ed6:user/release-keys` |
| ABI / page size | arm64-v8a / 4096 byte |
| Màn hình | 1256 × 2760, 560 dpi |
| Kết nối | USB (adb serial `69UW5H7LVCVWGMWG`), máy đang cấp nguồn qua USB |
| Hệ số animation | `window_animation_scale = 1.0` (mặc định) |

> Cài đặt qua `adb install` trên ColorOS phải xác nhận trên máy (“Unverified app”, do APK ký bằng khóa debug). Bản gốc `com.example.apptaichinh` (app cũ của tác giả) cũng đang có trên máy, không ảnh hưởng đến 2 bản thử nghiệm vì khác `applicationId`.

> **Lưu ý:** image có Google Play là bản `user`, **không hỗ trợ `adb root`**. Muốn demo kéo file DB (B3) cần dùng image `google_apis` (không Play) hoặc `run-as` trên bản debuggable.
>
> Máy ảo chạy trên CPU của host nên **thời gian đo không đại diện cho điện thoại thật**. Phần đo chính thức sẽ thực hiện trên điện thoại thật (sẽ bổ sung thông tin vào mục 1.3 khi có).

### 1.4. Máy chủ LLM

| Thành phần | Giá trị |
|---|---|
| Router | 9router 0.5.128, chạy trên host, cổng `20128`, API tương thích OpenAI (`/v1/chat/completions`) |
| Đường hầm | ngrok 3.39.13: `ngrok http --url=chas-unshaped-jacalyn.ngrok-free.dev 20128` |
| Model mặc định | `ag/gemini-4-hydrogen-medium` (cấu hình bằng `AI_MODEL` trong `local.properties`) |
| Khóa API | đặt trong `local.properties` (không commit), nạp vào `BuildConfig` khi build |

---

## 2. Lịch sử commit liên quan

| Commit | Nội dung |
|---|---|
| `d49fc1b` | Nhập mã nguồn app Tài Chính Cá Nhân làm cơ sở (không kèm lịch sử, đã gỡ API key) |
| `500f8ba` | Tách 2 flavor `baseline` / `optimized`, thêm `OptFlags`, bật R8 cho optimized, đọc key từ `local.properties` |
| `772489c` | Đổi model mặc định sang `ag/gemini-4-hydrogen-medium`, README có ảnh màn hình |
| `2988aba` | Thêm nhật ký thực nghiệm, script đo cold start, dữ liệu TN-03 (không đổi mã ứng dụng) |

---

## 3. Các lần thực nghiệm

### TN-01 – Kích thước APK: baseline và optimized (chỉ khác R8)

- **Ngày:** 2026-12-07
- **Mục đích:** đo ảnh hưởng của R8 (thu gọn mã, tối ưu, làm rối tên) và thu gọn tài nguyên lên kích thước APK.
- **Commit:** `772489c` (working tree sạch, build lại từ đầu thư mục `app/build/outputs/apk`).
- **Thiết bị:** không cần (đo trên file APK).
- **Cấu hình:**
  - baseline release: `isMinifyEnabled = false`, `isShrinkResources = false`.
  - optimized release: `isMinifyEnabled = true`, `isShrinkResources = true` (R8 full mode, mặc định của AGP 9).
  - Cả hai ký bằng khóa debug, cùng mã nguồn, cùng thư viện.
- **Lệnh:** `./gradlew assembleBaselineRelease assembleOptimizedRelease`, sau đó `stat`, `sha256sum`, `unzip -l`.
- **Kết quả:**

| Chỉ số | baseline | optimized | Thay đổi |
|---|---:|---:|---:|
| Kích thước APK (byte) | 13.743.147 | 1.849.142 | −86,5% |
| Số file `classes*.dex` | 3 | 1 | |
| Tổng dex chưa nén (byte) | 47.650.692 | 2.832.284 | −94,1% |
| Tài nguyên `res/` chưa nén (byte) | 135.767 | 98.384 | −27,5% |
| SHA-256 (16 ký tự đầu) | `6cf12206695ef431` | `63b4690500bcb782` | |

- **Nhận xét:** phần giảm chủ yếu đến từ dex: R8 loại bỏ mã không dùng tới, đặc biệt là thư viện `material-icons-extended` rất lớn.
- **Giới hạn:** đây là kích thước APK cài trực tiếp, không phải kích thước tải về qua Google Play (AAB tách theo cấu hình máy).

### TN-02 – Kiểm thử đơn vị sau khi tách flavor

- **Ngày:** 2026-12-07
- **Mục đích:** xác nhận việc tách flavor và đổi cách nạp key/model không làm hỏng logic của app.
- **Commit:** `772489c`.
- **Thiết bị:** host (JVM unit test).
- **Lệnh:** `./gradlew testBaselineDebugUnitTest`
- **Kết quả:** 146 test, 0 thất bại, 0 lỗi, 0 bỏ qua. `BUILD SUCCESSFUL in 35s`.
- **Giới hạn:** chưa chạy instrumented test (`androidTest`) trên thiết bị.

### TN-03 – Cold start sơ bộ: ảnh hưởng của riêng R8 (chưa có Baseline Profile)

- **Ngày:** 2026-12-07
- **Mục đích:** kiểm tra quy trình đo cold start và xem riêng R8 ảnh hưởng thế nào đến thời gian khởi động.
- **Commit:** `772489c` (APK của TN-01).
- **Thiết bị:** THIẾT BỊ A (máy ảo Pixel 8, Android 17).
- **Trạng thái biên dịch ART sau khi cài:** cả hai bản đều ở `status=verify` (chưa biên dịch AOT, chưa có profile).
- **Cách làm:** script `scripts/measure_cold_start.sh 10`:
  - Mỗi lượt: `am force-stop`, chờ 1 giây, `am start -W`, ghi `TotalTime` (ms), chờ 2 giây.
  - 1 lượt làm nóng cho mỗi bản (không ghi), sau đó 10 lượt cho mỗi bản.
  - Thứ tự xen kẽ: lượt lẻ chạy baseline trước, lượt chẵn chạy optimized trước.
- **Dữ liệu thô:** `docs/data/cold_start_r8_so_bo.csv`
- **Kết quả:**

| Bản | n | Trung vị (ms) | Nhỏ nhất – lớn nhất (ms) |
|---|---:|---:|---:|
| baseline | 10 | 2576,0 | 2521 – 2817 |
| optimized | 10 | 2529,5 | 2439 – 2659 |

- **Nhận xét:** chênh lệch trung vị khoảng 46,5 ms (≈1,8%), và khoảng giá trị của hai bản **chồng lên nhau**. Vì vậy **không kết luận được R8 cải thiện cold start** trong thiết lập này. Mức cải thiện lớn hơn được kỳ vọng đến từ Baseline Profile và Startup Profile (phần còn lại của H1, chưa làm).
- **Giới hạn:** đo trên máy ảo; `am start -W` đo đến khung hình đầu tiên (TTID), không phải lúc nội dung hiển thị đầy đủ (TTFD); chỉ có 10 lượt. Lần đo chính thức sẽ dùng Macrobenchmark trên điện thoại thật.

### TN-04 – Kiểm tra nhanh trợ lý AI qua ngrok (smoke test)

- **Ngày:** 2026-12-07
- **Mục đích:** xác nhận bản optimized (đã qua R8) chạy được, và đường gọi app → ngrok → 9router → model hoạt động.
- **Commit:** mã ứng dụng trùng với `772489c` (APK build trước khi commit; các thay đổi sau đó chỉ ở README và ảnh).
- **Thiết bị:** THIẾT BỊ A.
- **Bước 1 – gọi thẳng server từ host:** `POST http://localhost:20128/v1/chat/completions`, model `ag/gemini-4-hydrogen-medium`, nội dung “Trả lời đúng 3 chữ: xin chào bạn”.
  - Kết quả: HTTP 200, trả lời “xin chào bạn”, 2,29 giây; `usage`: prompt 2134, completion 67 token (trong đó 63 token suy luận).
  - `GET /v1/models` qua ngrok: HTTP 200, có 116 model, trong đó có `ag/gemini-4-hydrogen-medium`.
- **Bước 2 – trên app:** mở Trợ lý AI ở bản optimized, gõ `an trua 45k`.
  - Kết quả: app hiện phiếu “Chi tiêu mới: 45.000 đ, Danh mục Ăn uống, Ghi chú Ăn trưa” (ảnh `docs/screenshots/02_tro_ly_ai.png`). App không bị crash sau khi qua R8.
- **Giới hạn:** app có cơ chế tự xử lý dự phòng bằng parser trên máy, nên lần thử này **chưa xác định được** câu trả lời đến từ LLM hay từ parser. Sẽ thêm log nguồn xử lý khi làm H2.

### TN-05 – Cold start trên điện thoại thật: ảnh hưởng của riêng R8

- **Ngày:** 2026-12-07, bắt đầu 11:42 (UTC+7)
- **Mục đích:** lặp lại TN-03 trên thiết bị thật để có số liệu đại diện hơn máy ảo.
- **Commit mã nguồn của APK:** `772489c`. Đây chính là 2 file APK của TN-01: SHA-256 của APK đọc trên máy (`6cf12206695ef431` cho baseline, `63b4690500bcb782` cho optimized) khớp với file trên host.
  - *Đính chính:* dòng đầu của file CSV ghi `commit=2988aba`. Đó là HEAD của repo lúc chạy script, không phải commit build APK. Commit `2988aba` chỉ thêm tài liệu, không đổi mã ứng dụng. Từ sau mục này, script đã được sửa để ghi kèm SHA-256 của APK đang cài.
- **Thiết bị:** THIẾT BỊ B (OPPO Find X8, Android 17).
- **Điều kiện:** pin 47%, nhiệt độ pin 36,9–37,0 °C, cấp nguồn qua USB; màn hình được giữ sáng bằng `svc power stayon usb` trong lúc đo (đã trả về giá trị gốc `0` sau khi đo). Trạng thái ART của cả hai bản: `status=verify`.
- **Cách làm:** giống TN-03 (`scripts/measure_cold_start.sh 10`: 1 lượt làm nóng, 10 lượt mỗi bản, xen kẽ thứ tự).
- **Dữ liệu thô:** `docs/data/cold_start_r8_oppo_findx8.csv`
- **Kết quả:**

| Bản | n | Trung vị (ms) | Nhỏ nhất – lớn nhất (ms) |
|---|---:|---:|---:|
| baseline | 10 | 278,5 | 264 – 315 |
| optimized | 10 | 234,5 | 225 – 238 |

- **Nhận xét:** trung vị giảm 44 ms (**−15,8%**). Khoảng giá trị của hai bản **không chồng nhau** (lớn nhất của optimized là 238 ms, nhỏ hơn nhỏ nhất của baseline là 264 ms). Bản optimized cũng ổn định hơn (dao động 13 ms so với 51 ms).
- **So với TN-03:** trên máy ảo, R8 không tạo khác biệt rõ; trên máy thật thì có. Một cách giải thích có thể là trên máy ảo, thời gian khởi động bị chi phối bởi chi phí giả lập, nên phần tiết kiệm nhờ dex nhỏ hơn (TN-01: dex giảm 94%) bị lấn át. Giả thuyết này chưa được kiểm chứng.
- **Giới hạn:** `am start -W` chỉ đo TTID; 10 lượt mỗi bản; chưa có Baseline Profile. Lần đo chính thức của H1 sẽ dùng Macrobenchmark.

---

## 4. Việc cần làm tiếp cho phần đo

- [x] Bổ sung thông tin điện thoại thật vào mục 1.3 và lặp lại TN-03 trên máy thật (TN-05).
- [ ] H1: thêm module Macrobenchmark, sinh Baseline Profile và Startup Profile, đo lại cold start.
- [ ] H2: thêm log nguồn xử lý (parser hay LLM), số token và độ trễ cho mỗi câu.
