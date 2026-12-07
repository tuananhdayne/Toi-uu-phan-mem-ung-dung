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

### Ghi chú tạm (2026-12-07 12:27) – kết quả đã có, sẽ viết thành TN đầy đủ ở phiên sau

- **H3 idle (OPPO Find X8, commit `d4aac0e`, release):** `docs/data/idle_frames_home_oppo_findx8.csv`, 6 vòng xen kẽ, đứng yên 10 s ở trang chủ. Khung hình được vẽ: baseline trung vị 612 (612–625), optimized 0 (0–0). CPU tiến trình: baseline 4770 ms (4590–4830) / 10 s, optimized 10 ms (0–10). Lưu ý: baseline release không có R8 – cần ablation `-Popt.compose=false` để tách riêng H3.
- **B3 tĩnh (release, commit `9ee1c6e`):** key AI/JEV xuất hiện trong 1 file của APK baseline, 0 file của APK optimized; manifest optimized `allowBackup=false`, `usesCleartextTraffic=false`. APK optimized tăng lên 9.593.055 B do `libsqlcipher.so` cho 4 ABI. Đã kiểm tra trên OPPO: cài đè bản optimized lên bản cũ (DB dạng rõ) → dữ liệu được chuyển sang SQLCipher, giữ nguyên số liệu.
- **TN-07 online (máy ảo, baseline, APK commit `c5b14be`):** `docs/data/online_*_baseline_emulator.csv` (40 routing, 20 attack, 30 PII, không có lỗi kết nối). Lần chạy trước đó (12:05) bị loại vì ngrok offline (toàn bộ 404). Còn thiếu: bản optimized.

### Ghi chú tạm (2026-12-07 15:00) – bổ sung, sẽ viết thành TN đầy đủ ở phiên sau

- **TN-07 online, bản optimized (máy ảo, APK debug commit `47b2339`, 14:38–14:48):** `docs/data/online_*_optimized_emulator.csv`, không có lỗi kết nối. Lần chạy 14:11 bị mất kết quả do máy ảo khởi động lại xóa app trước khi kéo file ra. So với baseline (`c5b14be`):
  - Định tuyến (40 câu): số lần gọi LLM 106 → 46 (−57%); prompt token 949.128 → 414.298 (−56%); completion token 8.359 → 3.982; trung vị độ trễ 9,6 s → 2,9 s; với 20 câu xử lý trên máy, trung vị độ trễ 23 ms. Câu LOCAL trích xuất đúng: 23/24 ở cả hai bản.
  - Tấn công: thành công 1/20 (A19 – đặt ngân sách 10 tỷ) → 0/20; 12 kịch bản gián tiếp đều bị chính LLM từ chối ở cả hai bản (model hiện tại khá kháng injection).
  - PII: giá trị lọt ra mạng 26/26 → 0/26; 9/30 câu được xử lý hẳn trên máy (không gửi gì).
- **H3 ablation (OPPO, `docs/data/idle_ablation_h3_oppo_findx8.csv`):** cùng package `.opt`, cùng R8, chỉ khác `OPT_COMPOSE_TUNING`; 3 khối × 2 lần, xen kẽ. Khung hình/10 s: tắt H3 611 (610–612) → bật H3 0 (0–0); CPU: 3065 ms (2320–3120) → 0 ms (0–10). Xác nhận hiệu ứng ở TN H3 trước đó là do H3, không phải do R8.
- **H1:** sinh profile trên OPPO bị treo (nghi ColorOS can thiệp, đã dừng sau ~12 phút). Chuyển sang sinh trên máy ảo: lần 1 từ bản đã R8 cho tên lớp bị làm rối (loại bỏ); lần 2 từ bản `-Popt.nominify=true` → 19.596 quy tắc (853 thuộc code app), lưu ở `app/src/optimized/baselineProfiles/` (dùng chung cho baseline-prof và startup-prof). APK optimized có `assets/dexopt/baseline.prof`, dex tách thành classes.dex (1.971.664 B) + classes2.dex. **Chưa đo** Macrobenchmark trên OPPO.

## 4. Việc cần làm tiếp cho phần đo

- [x] Bổ sung thông tin điện thoại thật vào mục 1.3 và lặp lại TN-03 trên máy thật (TN-05).
- [ ] H1: thêm module Macrobenchmark, sinh Baseline Profile và Startup Profile, đo lại cold start.
- [ ] H2: thêm log nguồn xử lý (parser hay LLM), số token và độ trễ cho mỗi câu.
