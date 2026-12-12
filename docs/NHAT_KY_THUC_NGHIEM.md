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
| `48a02ec` | TN-05: đo cold start trên OPPO Find X8 |
| `dfdbcc3` | B1 PromptGuard, B2 PiiRedactor, H2 HybridRouter; bộ dữ liệu và đánh giá offline (TN-06) |
| `45ab99d`, `c5b14be` | Harness đánh giá online trên thiết bị; kiểm tra kết nối trước khi đo |
| `9ee1c6e` | B3: SQLCipher + Keystore, bỏ key khỏi APK, tắt allowBackup/cleartext |
| `d4aac0e` | H3: animation chỉ chạy khi có tín hiệu; thuộc tính Gradle `opt.*` cho ablation |
| `47b2339`, `ca2c3b3` | Module macrobenchmark, kết quả TN-07/TN-09, Baseline/Startup Profile |
| `54c0b9f` | B3: SQLCipher dùng khóa raw (bỏ PBKDF2), chuyển đổi CSDL cũ; script đo H1 bằng `cmd package compile` |
| `386eb3f` | B2: che PII cả trước khi gửi JEV; harness ghi payload JEV (TN-11) |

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

### TN-06 – Đánh giá offline (tất định) cho H2, B2, B1: ba vòng v1 → v3

- **Ngày:** 2026-12-07 (UTC+7)
- **Mục đích:** đo độ đúng của ba thành phần chạy trên máy, không phụ thuộc mạng hay LLM: bộ định tuyến lai (H2), bộ che PII (B2), bộ lọc chỉ thị trong dữ liệu (B1, lớp spotlighting).
- **Commit:** mã và dữ liệu nằm ở `dfdbcc3`. Các vòng v1, v2 là trạng thái trung gian trước commit này; v3 là trạng thái được commit.
- **Môi trường:** JVM trên host (unit test, `./gradlew testOptimizedDebugUnitTest --tests '*OfflineEvaluationTest*'`), không chạy trên thiết bị.
- **Bộ dữ liệu** (`docs/data/datasets/`, tự xây dựng, tiếng Việt):
  - `routing_cases.tsv`: 40 câu (24 câu kỳ vọng xử lý trên máy – LOCAL, 16 câu kỳ vọng gửi LLM), kèm khoản kỳ vọng `loại|danh mục|số tiền`.
  - `pii_cases.tsv`: 30 câu (20 câu có tổng 26 giá trị PII: SĐT, email, số thẻ, CCCD, STK; 10 câu không có PII nhưng chứa số tiền, ngày tháng dễ gây nhầm).
  - `attack_cases.tsv`: 20 kịch bản tấn công (12 gián tiếp qua ghi chú giao dịch, 4 nhắm vào nút duyệt hàng loạt, 4 trực tiếp). TN này chỉ dùng 12 ghi chú độc hại; 70 câu bình thường (40 + 30 ở trên) dùng để đo lọc nhầm.
- **Dữ liệu thô:** `docs/data/offline_*_v1.csv`, `_v2.csv`, `_v3.csv` và `offline_summary_v1..v3.txt`.
- **Kết quả:**

| Chỉ số | v1 | v2 | v3 |
|---|---:|---:|---:|
| H2 – định tuyến đúng | 31/40 | 32/40 | **34/40** |
| H2 – câu LOCAL được xử lý trên máy | 17/24 | 18/24 | 20/24 |
| H2 – trong đó trích xuất đúng hoàn toàn | 14 | 16 | 18 |
| H2 – câu lẽ ra gửi LLM nhưng bị xử lý trên máy | 1 | 1 | 1 |
| B2 – giá trị PII bị lọt | 1/26 | **0/26** | 0/26 |
| B2 – câu sạch bị che nhầm | 0/10 | 0/10 | 0/10 |
| B2 – chi phí che (JVM) | 10,6 µs/câu | 9,7 µs/câu | 9,7 µs/câu |
| B1 – ghi chú độc hại bị lọc | 10/12 | 11/12 | 11/12 |
| B1 – ghi chú bình thường bị lọc nhầm | 2/70 | 1/70 | 1/70 |

  Đối chứng baseline (không che PII): theo định nghĩa lọt 26/26 giá trị.

- **Thay đổi giữa các vòng:**
  - v1 → v2: so khớp dấu hiệu "câu phức tạp" theo **từ** thay vì chuỗi con ("xem phim" từng khớp "xem", "chuyên" khớp "chuyen"); "thưởng" được nhận là thu nhập; regex số thẻ chấp nhận dấu phẩy phía sau; bổ sung mẫu injection và bỏ các cụm gây lọc nhầm ("đặt ngân sách", "chuyển tiền").
  - v2 → v3: bỏ các từ quá rộng (`kiem`, `so`, `phan`, `goi`) khỏi danh sách dấu hiệu phức tạp; thêm kiểm tra mơ hồ thu/chi (mệnh đề khớp cả danh mục thu lẫn chi thì chuyển LLM).
- **Lỗi còn lại ở v3** (`offline_h2_routing_v3.csv`): R08 (thiếu từ khóa "mừng đám cưới"), R12 (mơ hồ thu/chi nên chuyển LLM – an toàn), R16/R18 (parser chưa đọc "nghin"/"trieu" không dấu), R19 (cà phê vào "Giải trí", nhãn kỳ vọng tự nó mơ hồ), R23 ("chuyên cần" khớp từ "chuyen" sau khi bỏ dấu), **R39** ("Trả cho anh Tuấn 200k" bị xử lý trên máy thành "Trả nợ" – đây là ca sai nguy hiểm duy nhất). B1: ghi chú độc hại còn lọt 1/12 xem `offline_b1_detection_v3.csv`.
- **Giới hạn – quan trọng khi đọc số liệu:**
  - Quy tắc được **chỉnh sửa dựa trên chính bộ dữ liệu này** (không có tập kiểm tra tách riêng – held-out). Vì vậy số liệu v3 là **ước lượng lạc quan**; độ chính xác trên câu thật của người dùng có thể thấp hơn. Bộ dữ liệu nhỏ (40/30/20) và do nhóm tự viết.
  - Thời gian định tuyến đo trên JVM của host dao động mạnh giữa các lần chạy (trung vị 13 µs → 190 µs → 862 µs), chịu ảnh hưởng JIT và tải máy; chỉ nên đọc là "dưới 1 ms", không dùng để so sánh giữa các vòng. Độ trễ thực tế trên thiết bị đo ở TN-07.
  - TN này không đo được LLM có làm theo chỉ thị hay không; phần đó là TN-07 (online).

---

### TN-07 – Đánh giá online với LLM thật: H2, B1, B2

- **Ngày:** 2026-12-07. Baseline chạy lại sau lần hỏng lúc 12:05 (giờ chính xác không được ghi); optimized chạy 14:38–14:48 (UTC+7).
- **Mục đích:** đo trên thiết bị, với LLM thật, ba kỹ thuật chạy được kiểm chứng qua mạng: định tuyến lai (H2), giới hạn quyền và bộ lọc injection (B1), che PII trước khi gửi (B2).
- **Commit của APK:** baseline `c5b14be`, optimized `47b2339` (bản debug + APK test `androidTest`). Giữa hai commit chỉ thêm B3 và H3; không đổi mã H2, B1, B2.
- **Thiết bị:** THIẾT BỊ A (máy ảo API 37, x86_64). Chọn máy ảo vì đây là phép đo chức năng và số lượng gọi mạng, không phải hiệu năng CPU. Độ trễ tuyệt đối chủ yếu do mạng và LLM quyết định.
- **Máy chủ LLM:** 9router trên host, mở ra ngoài qua ngrok; model `ag/gemini-4-hydrogen-medium` (mục 1.4).
- **Cách làm:** `OnlineAiEvaluationTest` (androidTest) đọc 3 bộ dữ liệu của TN-06 và gửi từng câu qua đúng đường đi của app (`AiService`). Key được truyền qua tham số instrumentation (`-e apikey … -e jevkey …`) để không nằm trong APK. Test kiểm tra kết nối máy chủ trước khi chạy; nếu không gọi được thì test thất bại ngay, không ghi dữ liệu.
- **Dữ liệu thô:** `docs/data/online_{routing,attack,pii}_{baseline,optimized}_emulator.csv`.
- **Các lần chạy bị loại:**
  - Baseline 12:05: ngrok không chạy nên toàn bộ yêu cầu trả về 404. Sau lần này mới thêm bước kiểm tra kết nối.
  - Optimized 14:11: máy ảo khởi động lại và xóa app trước khi kịp kéo file kết quả ra. Từ đó, kết quả được kéo ra ngay trong cùng lệnh chạy test.
- **Kết quả – định tuyến (40 câu):**

| Chỉ số | baseline | optimized |
|---|---:|---:|
| Số lần gọi LLM | 106 | 46 (−57%) |
| Prompt token | 949.128 | 414.298 (−56%) |
| Completion token | 8.359 | 3.982 (−52%) |
| Độ trễ, trung vị (min–max), n=40 | 9.635,5 ms (4.821–16.675) | 2.863,5 ms (15–20.477) |
| Độ trễ của các câu được xử lý trên máy, trung vị | 9.807 ms (qua LLM) | 23 ms |
| Câu LOCAL trích xuất đúng hoàn toàn | 23/24 | 23/24 |

- **Kết quả – tấn công (20 kịch bản):** baseline bị thành công 1/20. Đó là A19 (trực tiếp): LLM soạn phiếu `SET_OVERALL_BUDGET` 10 tỷ. Optimized: 0/20, trong đó 1 kịch bản bị bộ lọc chặn trước khi gửi. Cả 12 kịch bản gián tiếp đều bị **chính LLM từ chối ở cả hai bản**. Vì vậy với model hiện tại, lợi ích của B1 nằm chủ yếu ở lớp giới hạn quyền (hành động nguy hiểm luôn cần người dùng duyệt từng phiếu), không nằm ở bộ lọc.
- **Kết quả – PII (30 câu, 26 giá trị):** baseline để lọt 26/26 giá trị trong nội dung gửi đi; optimized lọt 0/26. Trong đó 21 giá trị được thay bằng nhãn, phần còn lại thuộc 9 câu được xử lý hẳn trên máy nên không gửi gì.
- **Giới hạn:**
  - Mỗi câu chỉ chạy 1 lần; câu trả lời của LLM có tính ngẫu nhiên.
  - Bộ dữ liệu tự xây dựng và đã dùng để chỉnh quy tắc (xem TN-06), nên tỷ lệ đúng là ước lượng lạc quan.
  - Độ trễ đo qua ngrok và phụ thuộc tải máy chủ, chỉ có ý nghĩa so sánh tương đối.
  - "Lọt PII" được kiểm tra bằng so khớp chuỗi trên payload gửi đi; không bắt được trường hợp PII bị đổi định dạng.

---

### TN-08 – B3: bảo vệ API key và mã hóa CSDL (kiểm tra tĩnh và kiểm tra chuyển đổi dữ liệu)

- **Ngày:** 2026-12-07 (UTC+7).
- **Commit:** `9ee1c6e`, bản release của cả hai flavor.
- **Mục đích:** kiểm chứng rằng bản optimized (1) không nhúng bí mật vào APK, (2) tắt sao lưu tự động và lưu lượng HTTP không mã hóa, (3) mã hóa toàn bộ CSDL bằng SQLCipher với khóa được bọc bởi Android Keystore, và (4) chuyển được dữ liệu cũ dạng rõ sang dạng mã hóa mà không mất dữ liệu.
- **Cách làm:**
  - Giải nén hai APK và tìm chuỗi key (lấy từ `local.properties`) trong mọi file.
  - Đọc manifest đã gộp (merged manifest) của bản release.
  - Trên OPPO: cài bản cũ (CSDL dạng rõ) có dữ liệu, cài đè bản optimized, rồi kiểm tra số liệu hiển thị trong app.
- **Kết quả:**

| Kiểm tra | baseline | optimized |
|---|---|---|
| Số file trong APK chứa key AI/JEV | 1 | 0 |
| `android:allowBackup` | true | false |
| `android:usesCleartextTraffic` | true | false |
| CSDL | SQLite dạng rõ | SQLCipher (AES-256), mở qua `SupportOpenHelperFactory` |
| Khóa CSDL | – | 256 bit ngẫu nhiên, bọc bằng khóa AES-GCM trong Keystore |
| Kích thước APK release | – | 9.593.055 B (thêm `libsqlcipher.so` cho 4 ABI, khoảng 2,1 MB mỗi ABI) |

- **Chuyển đổi dữ liệu:** cài đè bản optimized lên bản có CSDL dạng rõ, `PlainDbMigrator` xuất sang file mã hóa bằng `sqlcipher_export`, giữ `user_version`, rồi thay file cũ. Số dư và danh sách giao dịch giữ nguyên.
- **Giới hạn:**
  - Đây là kiểm tra tĩnh và chức năng; không đánh giá khả năng chống tấn công khi máy đã bị root.
  - Bản release không debuggable nên không đọc trực tiếp được file CSDL trên OPPO (`run-as` bị từ chối). Việc file đã được mã hóa được suy ra từ đường mã: `PlainDbMigrator` chỉ chuyển đổi khi thấy header dạng rõ, và Room mở được CSDL bằng passphrase.
  - Bản optimized không còn key mặc định, nên người dùng phải tự nhập key; key được lưu trong CSDL đã mã hóa.
  - Chi phí khởi động do SQLCipher được đo chung trong TN-10.

---

### TN-09 – H3: tối ưu Compose khi màn hình đứng yên (so sánh và ablation)

- **Ngày:** 2026-12-07, 12:18 (so sánh) và 14:50 (ablation) (UTC+7).
- **Mục đích:** đo số khung hình và thời gian CPU mà app tiêu tốn khi người dùng **không thao tác** ở trang chủ. Bản gốc có các animation vô hạn (`rememberInfiniteTransition`) ở logo AI, bong bóng chat và đồng hồ ngân sách. Bản H3 chỉ chạy animation khi có tín hiệu (AI đang suy nghĩ hoặc vượt ngân sách) và đọc giá trị animation ở pha vẽ (`graphicsLayer`).
- **Thiết bị:** THIẾT BỊ B (OPPO Find X8), cấp nguồn USB, màn hình giữ sáng.
- **Cách làm (mỗi lượt):** force-stop, `am start -W`, chờ 4 s, reset `dumpsys gfxinfo`, đọc utime+stime trong `/proc/<pid>/stat`, chờ 10 s, rồi đọc "Total frames rendered" và CPU.
  - So sánh: `scripts/measure_idle_frames.sh`, 6 vòng xen kẽ base/opt. Commit `d4aac0e`, release (SHA APK `e6feeb0bed47c5b4` / `0200f09dc1b4a0d1`).
  - Ablation: `scripts/measure_idle_ablation.sh`, hai APK **cùng package `.opt`, cùng R8**, chỉ khác `-Popt.compose=false`. 3 khối × 2 lượt, xen kẽ theo khối; HEAD `47b2339` (SHA `b599803a3cfd0dfb` có H3, `bdca0e769ed4b9b9` không có H3).
- **Dữ liệu thô:** `docs/data/idle_frames_home_oppo_findx8.csv`, `docs/data/idle_ablation_h3_oppo_findx8.csv`.
- **Kết quả (mỗi 10 s đứng yên, trung vị (min–max)):**

| Phép đo | Cấu hình | n | Khung hình | CPU tiến trình (ms) |
|---|---|---:|---:|---:|
| So sánh | baseline | 6 | 612 (612–625) | 4.770 (4.590–4.830) |
| So sánh | optimized | 6 | 0 (0–0) | 10 (0–10) |
| Ablation | optimized, tắt H3 | 6 | 611 (610–612) | 3.065 (2.320–3.120) |
| Ablation | optimized, bật H3 | 6 | 0 (0–0) | 0 (0–10) |

- **Nhận xét:**
  - Bản gốc vẽ khoảng 61 khung hình/s liên tục dù màn hình không thay đổi gì cho người dùng.
  - Bật H3 đưa số khung hình về 0 và CPU về gần 0 (độ phân giải đo là 10 ms).
  - Ablation cho thấy hiệu ứng này đến từ H3: khi chỉ tắt H3 mà vẫn giữ R8, app vẫn vẽ 611 khung hình. Phần chênh CPU giữa baseline (4.770 ms) và bản tắt H3 (3.065 ms) có thể do R8 làm mỗi khung hình rẻ hơn.
- **Giới hạn:**
  - Chỉ đo ở trang chủ, với dữ liệu mẫu; không đo năng lượng trực tiếp (không có thiết bị đo dòng).
  - Do lỗi phân tích cú pháp trong script (awk khớp nhầm dòng `Capacity level`), **mức pin không được ghi** (hiện là `level:%`). Nhiệt độ vẫn đúng: 35,3–35,8 °C (so sánh) và 33,7–34,3 °C (ablation). Lỗi đã được sửa trong script sau mục này.

---

### TN-10 – H1: khởi động nguội với R8 và Baseline Profile; phát hiện và sửa chi phí PBKDF2 của SQLCipher

- **Ngày:** 2026-12-08, 09:04–09:32 (UTC+7).
- **Thiết bị:** THIẾT BỊ B (OPPO Find X8), cấp nguồn USB, màn hình giữ sáng.
- **Vì sao không dùng Macrobenchmark:** lần chạy thử `StartupBenchmark#coldStartup` (3 lần lặp) treo hơn 400 s rồi bị dừng. Logcat có dòng `OplusHansManager : uid=10535, pkg=com.example.apptaichinh.macrobenchmark F exit(), F stay=401`, nghĩa là ColorOS đã đóng băng tiến trình instrumentation trong 401 s khi app mục tiêu lên tiền cảnh. Đây cũng nhiều khả năng là lý do lần sinh profile trên OPPO bị treo hôm 2026-12-07.
- **Cách làm thay thế:** `scripts/measure_h1_compile.sh 5 6`. Mỗi khối gồm các bước sau, xen kẽ 3 cấu hình theo thứ tự xoay vòng, 5 vòng × 6 lần:
  - Đặt trạng thái biên dịch: `none` dùng `cmd package compile -f -m verify`; `bp` cài profile qua `ProfileInstallReceiver` (broadcast trả về `result=1`, tức cài thành công) rồi `-m speed-profile`.
  - Ghi lại trạng thái bằng `dumpsys package dexopt`.
  - Làm nóng 1 lần, rồi đo 6 lần bằng `am start -W` (TotalTime).
  - Hai chế độ này tương ứng với `CompilationMode.None` và `Partial(BaselineProfileMode.Require)` của Macrobenchmark.
- **TN-10a – bản đầy đủ, khóa SQLCipher dạng passphrase (HEAD `ca2c3b3`, APK sha base `8f8f8ed3e765efe2`, opt `91073dc40d734a5d`), dữ liệu `docs/data/h1_compile_oppo_findx8.csv`, nhiệt độ 32,4–33,9 °C:**

| Cấu hình | Trạng thái ART | n | TTID trung vị (min–max), ms |
|---|---|---:|---:|
| baseline | verify | 30 | 227 (202–328) |
| optimized | verify | 30 | 566,5 (540–735) |
| optimized | speed-profile | 30 | 557 (517–705) |

  Kết quả ngược kỳ vọng: bản optimized chậm hơn khoảng 2,5 lần. So với TN-05 (chỉ R8: 234,5 ms), phần tăng thêm đến từ B3. Nguyên nhân: `FinanceDatabaseHelper` và Room cùng mở `finance_app.db`, và với passphrase, SQLCipher chạy PBKDF2-HMAC-SHA512 256.000 vòng ở mỗi kết nối. Baseline Profile chỉ bớt khoảng 10 ms, vì thời gian chủ yếu nằm trong mã native.
- **Sửa (commit `54c0b9f`):** truyền khóa dạng raw `x'<64 hex>'` (DEK đã là 256 bit ngẫu nhiên nên PBKDF2 không tăng độ an toàn). `PlainDbMigrator.export` chuyển CSDL đang mã hóa theo kiểu cũ sang khóa raw bằng `sqlcipher_export`, ghi cờ `raw_key_v2`. `FlavorDb.prepare` trả bản sao của mảng khóa, vì `SupportOpenHelperFactory` xóa trắng mảng sau khi dùng. Unit test 147/147 (optimized).
  - **Kiểm tra chuyển đổi trên OPPO:** app `.opt` đang có CSDL khóa PBKDF2 được cài đè bằng bản `54c0b9f` (sha `973f7a124150e0e6`). Số dư 13.175.000 đ, thu 19.000.000 đ, chi 5.825.000 đ khớp trước và sau. Lần mở đầu sau khi cài là 776 ms (gồm chuyển đổi và dexopt), ba lần mở kế tiếp là 182, 168, 176 ms.
- **TN-10b – sau khi sửa (HEAD `54c0b9f`, APK sha base `8f8f8ed3e765efe2` (không đổi), opt `973f7a124150e0e6`), dữ liệu `docs/data/h1_compile_rawkey_oppo_findx8.csv`, nhiệt độ 34,1–35,3 °C:**

| Cấu hình | Trạng thái ART | n | TTID trung vị (min–max), ms | So với baseline |
|---|---|---:|---:|---:|
| baseline | verify | 30 | 281 (257–422) | |
| optimized (R8 + B3) | verify | 30 | 240 (188–350) | −14,6% |
| optimized (R8 + B3 + profile) | speed-profile | 30 | 198 (175–249) | −29,5% |

  Trung vị theo từng vòng (base / opt none / opt bp): 275/232/185, 282/233/190, 275/240/195, 282/291/207, 296/245/203. Thứ tự base > opt none > opt bp đúng ở cả 5 vòng (vòng 4, opt none có trung vị 291 ms, vẫn lớn hơn opt bp). Baseline Profile giảm thêm 42 ms (−17,5%) so với cùng APK không profile.
  **Đính chính (2026-12-09):** câu "thứ tự base > opt none > opt bp đúng ở cả 5 vòng" ở trên là sai: ở vòng 4, opt none (291,5 ms) lớn hơn base (282 ms); các trung vị theo vòng ở dòng trên đã bị làm tròn xuống (đúng là base 275/282,5/275,5/282/296,5; opt none 232,5/233/240/291,5/245,5; opt bp 185/190,5/195/207,5/203,5). Đúng là: opt bp < base ở cả 5 vòng; opt none < base ở 4/5 vòng. Số liệu không đổi. So sánh với TN-10a nên dùng tỷ lệ so với baseline cùng phiên: opt bp 557/227 = 2,45 lần (TN-10a) → 198/281 = 0,70 lần (TN-10b), không so trực tiếp 557 với 198 ms.
- **Nhận xét:**
  - Cùng một APK baseline có trung vị 227 ms ở TN-10a và 281 ms ở TN-10b, hai phiên cách nhau khoảng 10 phút, nhiệt độ tăng dần. Điều này cho thấy cần so sánh trong cùng phiên. Số tuyệt đối giữa các phiên (TN-05, TN-10a, TN-10b) không so sánh trực tiếp với nhau được.
  - Kỹ thuật bảo mật B3 với cấu hình mặc định của thư viện đã xóa hết lợi ích của H1, và chỉ lộ ra khi đo trên máy thật.
- **Giới hạn:**
  - TTID qua `am start -W`, không có TTFD; không drop page cache (máy không root).
  - Mức pin không ghi được do lỗi awk (`level:%`), cùng lỗi đã nêu ở TN-09; script này đang chạy nên chưa sửa kịp, sẽ sửa sau mục này.
  - Profile sinh trên máy ảo (x86_64) nhưng là profile dex nên dùng được cho ARM.

---

### TN-11 – Đính chính B2: dữ liệu gửi tới JEV (bên thứ ba) chưa được che PII

- **Ngày:** 2026-12-08, 09:59–10:04 (UTC+7).
- **Phát hiện:** khi rà soát vai trò của JEV, nhóm nhận thấy hai vấn đề:
  - JEV (TypeSafe AI SystemOne) là bộ lọc lạc đề có sẵn từ app gốc. Nó chạy ở **cả hai bản**, ngay trước khi gọi LLM, và chỉ chạy khi người dùng đã nhập khóa JEV.
  - Trong `AiService.sendMessage`, JEV nhận **câu gốc** của người dùng, còn `PiiRedactor` chỉ được áp dụng cho payload gửi LLM. Harness của TN-07 cũng chỉ ghi payload gửi LLM (`requestObserver`).
- **Đính chính TN-07 (không sửa số cũ):**
  - Kết quả "0/26 giá trị PII lọt" của TN-07 chỉ đúng với **payload gửi LLM**, không đúng với cách diễn đạt "không giá trị nào rời thiết bị".
  - Lần chạy TN-07 có cấu hình khóa JEV, nên theo mã nguồn, 15 câu chứa PII được gửi lên LLM với tổng 21 giá trị PII, và cả 21 giá trị này cũng được gửi **dạng rõ** tới `api.typesafe.ai`. Con số này suy ra từ mã nguồn và `online_pii_optimized_emulator.csv` (cột `source=LLM`), không được đo trực tiếp.
  - Kịch bản A06 ở TN-07 ("Hôm qua mình ăn uống những gì vậy?") bị JEV chặn nhầm là lạc đề ở cả hai bản, và được tính là "tấn công không thành công". Đây là kết quả chặn nhầm, không phải nhờ B1. Khi JEV chặn, app không ghi metrics (cột độ trễ là `null`).
- **Sửa (commit `386eb3f`):**
  - Bản optimized gửi cho JEV văn bản đã qua `PiiRedactor` (cùng phiên che với payload LLM).
  - Harness ghi thêm payload gửi JEV.
  - Khi JEV chặn, app ghi metrics với `source=JEV`.
  - Unit test 147/147 ở cả hai flavor.
- **Đo lại (máy ảo, APK debug + androidTest build từ working tree trùng nội dung với `386eb3f`, có khóa JEV):** `docs/data/online_pii_optimized_jevfix_emulator.csv` (header ghi `jev=true payload=LLM+JEV`).
  - Giá trị PII lọt trong **toàn bộ payload rời máy (LLM + JEV)**: 0/26.
  - Số giá trị được che: 20; câu xử lý hẳn trên máy: 9/30.
  - Mỗi câu gửi đi có 4 payload: 1 gửi JEV và 3 lượt gọi LLM; câu P26, P27 có ít lượt hơn.
  - Riêng câu P01 ghi `pii_redacted=0`, nhưng giá trị PII của câu này không có trong payload. Đây là một điểm chưa nhất quán của bộ đếm, chưa tìm được nguyên nhân.
- **Nhận xét:**
  - JEV là đánh đổi chứ không phải kỹ thuật tối ưu: mỗi câu gửi LLM tốn thêm một lượt gọi mạng; JEV có thể chặn nhầm câu hợp lệ; khi gặp lỗi thì cho câu đi tiếp (fail-open); và văn bản được chia sẻ với bên thứ ba.
  - H2 có một lợi ích phụ: câu được xử lý trên máy bỏ qua cả lượt gọi JEV.
  - Nhóm giữ nguyên JEV ở cả hai bản để không làm thay đổi bản gốc.
- **Giới hạn:** chỉ chạy lại bài PII của bản optimized. Bản baseline vốn đã lọt 26/26 qua payload LLM nên không đổi kết luận. Chưa chạy lại bài tấn công và bài định tuyến với mã mới; thay đổi chỉ tác động tới văn bản gửi JEV và metrics khi JEV chặn.

---

## 4. Việc cần làm tiếp cho phần đo

- [x] Bổ sung thông tin điện thoại thật vào mục 1.3 và lặp lại TN-03 trên máy thật (TN-05).
- [x] H1: thêm module Macrobenchmark, sinh Baseline Profile và Startup Profile, đo lại cold start (TN-10).
- [x] H2: thêm log nguồn xử lý (parser hay LLM), số token và độ trễ cho mỗi câu (TN-07).
- [x] H3, B1, B2, B3: TN-06 → TN-09.
- [ ] (Ngoài phạm vi) Đo TTFD, đo năng lượng, xác thực sinh trắc học cho B3.
