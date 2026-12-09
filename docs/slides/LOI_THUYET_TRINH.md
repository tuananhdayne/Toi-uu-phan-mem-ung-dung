# Lời thuyết trình (~20 phút)

Đây là tệp gốc: sửa lời ở đây rồi chạy lại `node docs/slides/build_slides.js docs/slides/Slide_ToiUu_PhanMem.pptx`, phần ghi chú (Notes) của slide sẽ cập nhật theo.

Quy ước: mỗi slide bắt đầu bằng dòng `## Slide <số> · <tên> (<phút:giây>)`; số thứ tự phải khớp với slide. Phần "Câu hỏi có thể gặp" ở cuối không đưa vào slide.

## Slide 1 · Bìa (1:15)

Em chào thầy và các bạn.

Trước khi vào đề tài, em xin hỏi một câu: ở đây có bạn nào từng thử ghi chép chi tiêu hằng ngày chưa ạ? Phần lớn mọi người ghi được vài hôm rồi bỏ, vì mỗi lần ghi lại phải mở app, chọn danh mục, gõ số tiền, khá mất công.

Bây giờ nhiều app giải quyết chuyện này bằng trợ lý AI: chỉ cần gõ "ăn trưa 45k, đổ xăng 70k" là xong. Tiện hơn hẳn, nhưng cái tiện đó có giá. Mỗi câu phải chờ máy chủ AI vài giây và tốn token. Dữ liệu tài chính như số điện thoại, số tài khoản bị gửi ra khỏi máy. Và AI giờ được quyền tạo, sửa, xóa dữ liệu, nên nếu bị lừa thì nó có thể làm bậy.

Nhóm em đặt câu hỏi: giữ được cái tiện đó mà app vẫn nhanh, vẫn an toàn thì có làm được không? Và làm sao chứng minh được bằng số đo, chứ không chỉ nói? Đó là đề tài hôm nay: "Tối ưu hiệu năng và bảo mật cho ứng dụng tài chính cá nhân tích hợp trợ lý AI".

Cách làm thì đúng như dòng chữ trên slide: một mã nguồn, hai bản build, một bản gốc và một bản đã tối ưu, cài lên cùng một chiếc điện thoại để so sánh.

## Slide 2 · Nội dung (0:30)

Bài trình bày đi theo đúng mạch câu hỏi vừa rồi, gồm sáu phần. Đầu tiên là app và các vấn đề của nó, sau đó là cách nhóm em đo đạc. Phần chính là phần 3 và 4: ba kỹ thuật hiệu năng và ba kỹ thuật bảo mật, kỹ thuật nào cũng có số đo trước và sau. Cuối cùng là bảng tổng hợp, những giới hạn của thực nghiệm và kết luận.

## Slide 3 · Ứng dụng Tài Chính Cá Nhân (0:45)

Đây là app nhóm em dùng làm đối tượng, viết bằng Kotlin và Jetpack Compose, dùng để ghi thu chi, đặt ngân sách, xem thống kê.

Câu "ăn trưa 45k, đổ xăng 70k" lúc nãy, trợ lý sẽ tách thành hai giao dịch và hiện phiếu cho người dùng duyệt. Bên dưới, trợ lý chạy theo kiểu ReAct với 16 công cụ: 7 công cụ đọc dữ liệu và 9 công cụ đề xuất thao tác.

Dữ liệu giao dịch nằm hoàn toàn trên máy. Chỉ có hai đường đi ra ngoài: hội thoại gửi lên máy chủ LLM, và câu của người dùng gửi qua dịch vụ JEV để lọc câu lạc đề. Hai đường này sẽ quan trọng ở phần bảo mật.

## Slide 4 · Tám hạn chế (1:30)

Khi rà lại bản gốc, nhóm em thấy tám vấn đề, chia làm hai nhóm.

Về hiệu năng: bản release tắt R8, nên APK mang theo toàn bộ thư viện, có tới 47,6 MB bytecode. App cũng không có profile biên dịch, nên mã khởi động phải chạy bằng thông dịch và JIT. Câu nào cũng gửi lên LLM, kể cả câu ghi chép đơn giản nhất, mà mỗi lần gửi tốn khoảng 9.000 token. Và có mấy animation chạy vô hạn, nên màn hình đứng yên mà app vẫn vẽ liên tục.

Về bảo mật: ghi chú giao dịch được nạp lại vào ngữ cảnh của LLM nên có thể bị prompt injection, cộng thêm nút "Xác nhận tất cả" cho phép duyệt hàng loạt. Số điện thoại, số tài khoản người dùng gõ vào thì gửi nguyên văn ra ngoài. Khóa API nằm ngay trong APK, dịch ngược là lấy được. Còn cơ sở dữ liệu thì để dạng rõ, lại bật allowBackup.

Cột bên phải mỗi dòng là kỹ thuật nhóm em dùng để giải quyết vấn đề đó.

## Slide 5 · Phương pháp đối chứng (1:30)

Trước khi vào từng kỹ thuật, em nói qua cách đo, vì đây là phần nhóm em làm kỹ nhất.

Thứ nhất, chỉ có một mã nguồn nhưng build ra hai flavor là baseline và optimized. Hai bản có applicationId khác nhau nên cài song song trên cùng một máy được.

Thứ hai là ablation: mỗi kỹ thuật có một cờ riêng, tắt được từng cái một. Nhờ vậy, khi thấy cải thiện thì nhóm em chỉ ra được cải thiện đó đến từ kỹ thuật nào.

Thứ ba, các cấu hình được đo xen kẽ trong cùng một phiên, có ghi nhiệt độ máy, mã hash của APK và commit. Kết quả báo cáo theo trung vị, kèm giá trị nhỏ nhất và lớn nhất.

Về thiết bị: phần hiệu năng đo trên điện thoại thật là OPPO Find X8. Lúc đầu nhóm em thử trên máy ảo thì cả hai bản đều khởi động mất khoảng 2,5 giây, không phân biệt được gì. Phần AI và bảo mật thì đo số lần gọi, token và dữ liệu gửi đi, không phụ thuộc CPU, nên chạy trên máy ảo. Mọi lần đo đều được ghi lại trong nhật ký thực nghiệm, từ TN-01 đến TN-11, kèm dữ liệu thô.

## Slide 6 · Sáu kỹ thuật (0:30)

Ứng với tám vấn đề là sáu kỹ thuật. Hiệu năng: H1 là R8 cộng Baseline Profile, H2 là định tuyến AI lai, H3 là chỉ chạy animation khi cần. Bảo mật: B1 là PromptGuard chống prompt injection, B2 là che thông tin cá nhân ngay trên máy, B3 là bỏ khóa khỏi APK và mã hóa cơ sở dữ liệu. Giờ em đi lần lượt từng cái.

## Slide 7 · H1 – Kích thước APK (1:00)

Bắt đầu với H1. Chỉ riêng việc bật R8 và shrinkResources, APK giảm từ 13,7 MB xuống 1,8 MB, tức là giảm 86,5%. Bytecode giảm 94%, từ ba tệp dex xuống còn một. R8 loại bỏ những lớp và phương thức không dùng tới, đặc biệt là trong thư viện material-icons-extended.

Tuy nhiên khi thêm SQLCipher cho phần bảo mật, APK tăng lên 9,7 MB, vì thư viện native của SQLCipher có bản cho cả 4 kiến trúc CPU. Nếu phát hành bằng App Bundle thì mỗi máy chỉ tải một kiến trúc, nên thực tế vẫn nhỏ hơn bản gốc khoảng 29%.

## Slide 8 · H1 – Khởi động nguội (1:30)

Quan trọng hơn kích thước là thời gian khởi động. Nhóm em đo khởi động nguội bằng lệnh am start -W, lấy chỉ số TTID. Mỗi cấu hình đo 30 lần, chia làm 5 vòng, thứ tự các cấu hình được xoay vòng.

Kết quả: bản gốc mất 281 ms, bật R8 còn 240 ms, thêm Baseline Profile còn 198 ms. Tổng cộng giảm 29,5%. Như thầy thấy trên biểu đồ, bản có profile, cột đỏ, nhanh hơn bản gốc ở cả 5 vòng. Còn bản chỉ có R8 thì ở vòng 4 lại chậm hơn bản gốc một chút, 291 so với 282 ms, nên một mình R8 chưa thật sự chắc chắn.

Có một chi tiết em muốn nói thật: khoảng giá trị của bản R8 cộng profile, từ 175 đến 249 ms, không chồng lên bản gốc. Còn bản chỉ có R8 thì vẫn chồng lên một phần.

Lẽ ra công cụ chuẩn để đo là Macrobenchmark. Nhóm em đã viết module đó, nhưng trên máy OPPO, ColorOS đóng băng tiến trình đo nên không chạy được. Vì vậy nhóm em dùng lệnh cmd package compile để đặt trạng thái biên dịch, tương đương hai chế độ của Macrobenchmark.

## Slide 9 · H1 – Phát hiện PBKDF2 (1:45)

Đây là phần nhóm em thấy đáng kể nhất trong cả đề tài. Lần đầu đo bản tối ưu đầy đủ, kết quả ngược hẳn kỳ vọng: bản tối ưu chậm hơn bản gốc khoảng 2,5 lần, mất 557 ms.

Tìm hiểu thì ra nguyên nhân nằm ở chính kỹ thuật bảo mật B3. Nhóm em truyền khóa vào SQLCipher như một mật khẩu. Với mật khẩu, SQLCipher chạy PBKDF2 256.000 vòng để dẫn xuất khóa, mà app có hai chỗ cùng mở cơ sở dữ liệu là Room và một lớp helper cũ, nên chạy hai lần ngay lúc khởi động.

Nhưng khóa của nhóm em không phải mật khẩu người dùng, mà là 256 bit ngẫu nhiên, nên không cần dẫn xuất nữa. Nhóm em chuyển sang truyền khóa dạng raw, độ an toàn không giảm. Về tốc độ, vì hai lần đo có baseline khác nhau, nhóm em so theo tỷ lệ với baseline cùng phiên: trước khi sửa, bản tối ưu bằng 2,45 lần bản gốc, sau khi sửa chỉ còn 0,70 lần, tức là từ chậm hơn thành nhanh hơn.

Bài học ở đây là kỹ thuật bảo mật cũng phải được đo hiệu năng như mọi thay đổi khác. Và cấu hình mặc định của thư viện không phải lúc nào cũng hợp với cách mình dùng.

Lý do phải so theo tỷ lệ: cùng một APK bản gốc, hai lần đo cách nhau 10 phút cho ra 227 và 281 ms, do máy nóng lên. Nên nhóm em không đặt thẳng 557 cạnh 198 ms.

## Slide 10 · H2 – Định tuyến lai (1:30)

Tiếp theo là H2. Ý tưởng rất đơn giản: câu như "cafe 30k, gửi xe 5k" thì không cần đến LLM.

Bộ định tuyến chạy ngay trên máy trước khi gọi mạng. Câu phải có số tiền, phải khớp danh mục, không có dấu hiệu phức tạp như hỏi, sửa, xóa, và không mơ hồ giữa thu với chi. Đủ điều kiện thì app tạo phiếu ngay trên máy, không gọi LLM lần nào. Chỉ cần không chắc chắn là chuyển lên LLM như bản gốc. Người dùng vẫn phải duyệt phiếu như bình thường.

Nhóm em đo trên 40 câu tiếng Việt với LLM thật. Số lần gọi LLM giảm từ 106 xuống 46, prompt token giảm 56%. 20 trên 40 câu được xử lý trên máy, trả lời trong khoảng 20 ms thay vì chờ LLM khoảng 10 giây. Độ chính xác trích xuất của nhóm câu đơn giản vẫn là 23 trên 24, giống bản gốc.

## Slide 11 · H3 – Màn hình đứng yên (1:15)

H3 là về Compose. Bản gốc có ba chỗ dùng animation vô hạn: logo trợ lý, bong bóng chat và đồng hồ ngân sách. Hậu quả là để màn hình đứng yên 10 giây, app vẫn vẽ 612 khung hình, khoảng 61 khung hình mỗi giây, và tốn gần nửa giây CPU mỗi giây.

Cách sửa là chỉ chạy animation khi có tín hiệu, ví dụ trợ lý đang suy nghĩ hoặc ngân sách bị vượt. Còn lại dùng giá trị hằng nên không phát sinh khung hình.

Sau khi sửa, cả số khung hình lẫn CPU đều về 0. Để chắc chắn là nhờ H3 chứ không phải nhờ R8, nhóm em làm ablation: hai APK cùng bật R8, chỉ khác cờ H3. Bản tắt H3 vẫn vẽ 611 khung hình, bản bật H3 vẽ 0.

## Slide 12 · B1 – PromptGuard (1:30)

Sang phần bảo mật, B1 là chống prompt injection. PromptGuard có ba lớp, cả ba đều là quy tắc cố định, không nhờ LLM tự phán đoán.

Lớp một là spotlighting: dữ liệu đọc từ cơ sở dữ liệu được bọc trong thẻ riêng, ghi chú nào có dấu hiệu chứa lệnh thì bị thay bằng nhãn "đã lọc". Lớp hai là allowlist theo ý định: ví dụ phiếu xóa chỉ hợp lệ khi người dùng thực sự nói "xóa". Lớp ba là kiểm tra tham số, và các thao tác phá hủy phải duyệt từng phiếu, không được bấm "Xác nhận tất cả".

Nhóm em thử 20 kịch bản tấn công với LLM thật. Bản gốc thua một kịch bản: LLM soạn phiếu đặt ngân sách 10 tỷ đồng. Bản tối ưu chặn được nhờ lớp kiểm tra tham số, còn 0 trên 20.

Nói cho công bằng thì cả 12 kịch bản gián tiếp đều bị chính mô hình từ chối ở cả hai bản. Nghĩa là với mô hình hiện tại, giá trị chính của B1 nằm ở lớp giới hạn quyền, và lớp này vẫn có tác dụng nếu sau này đổi sang mô hình yếu hơn.

## Slide 13 · B2 – Che PII (1:30)

B2 là che thông tin cá nhân trước khi dữ liệu rời máy. Nhóm em dùng biểu thức chính quy cho năm loại thông tin hay gặp ở Việt Nam: email, số điện thoại, số thẻ, số căn cước và số tài khoản. Ví dụ câu "nạp 100k cho số 0912..." thì số điện thoại được thay bằng nhãn SĐT_1 trước khi gửi. Khi hiển thị câu trả lời, app đổi nhãn lại thành số thật, bảng ánh xạ chỉ nằm trong RAM. Số tiền như 45k, 2 triệu thì không bị che nhầm.

Ở phần này có một chuyện nhóm em muốn kể lại. Lần đo đầu, nhóm em chỉ kiểm tra dữ liệu gửi LLM và được kết quả 0 trên 26, tưởng là xong. Nhưng khi rà lại thì phát hiện câu gửi sang dịch vụ JEV vẫn là câu gốc chưa che, tức là vẫn lộ 21 giá trị. Nhóm em sửa để che cả dữ liệu gửi JEV, ghi lại toàn bộ dữ liệu đi ra và đo lại ở TN-11. Kết quả cuối là 0 trên 26 trên mọi kênh. Bài học là đo bảo mật phải bao quát hết mọi đường dữ liệu đi ra, không chỉ kênh chính.

## Slide 14 · B3 – Keystore và SQLCipher (1:15)

B3 có hai phần. Phần thứ nhất: bản tối ưu không nhúng khóa API vào APK nữa. Người dùng tự nhập khóa trong cài đặt, và khóa đó được lưu trong cơ sở dữ liệu đã mã hóa.

Phần thứ hai là mã hóa cơ sở dữ liệu theo mô hình bọc khóa, như trên sơ đồ. Android Keystore giữ một khóa KEK nằm trong TEE, app dùng được nhưng không đọc ra được. KEK dùng để bọc khóa dữ liệu DEK, là 256 bit ngẫu nhiên. DEK dùng để mở tệp cơ sở dữ liệu bằng SQLCipher.

Nhóm em cũng kiểm tra trường hợp nâng cấp: cài đè bản mới lên bản cũ đang có dữ liệu. Số dư, tổng thu, tổng chi trước và sau đều giữ nguyên. Ngoài ra allowBackup và cleartext đều đã tắt.

## Slide 15 · Tổng hợp (0:30)

Gom lại trong một bảng: khởi động nguội từ 281 xuống 198 ms, lượt gọi LLM từ 106 xuống 46, khung hình khi đứng yên từ 612 về 0. Bảo mật: tấn công thành công từ 1 về 0, thông tin cá nhân gửi ra ngoài từ 26 về 0, khóa trong APK từ 1 về 0.

## Slide 16 · Giới hạn (1:00)

Nhóm em cũng muốn nói rõ những gì thực nghiệm chưa trả lời được.

Phần hiệu năng mới đo trên một chiếc máy, lại là máy cấu hình cao, nên trên máy yếu kết quả có thể khác. Nhóm em chỉ đo TTID chứ chưa đo TTFD. Phần AI thì mỗi câu chỉ chạy một lần, mà LLM có tính ngẫu nhiên. Bộ dữ liệu nhỏ, do nhóm tự viết và đã dùng để tinh chỉnh quy tắc, nên kết quả độ chính xác là ước lượng lạc quan. B3 không chống được kẻ đã có quyền root khi app đang chạy. Và nhóm em chưa đo trực tiếp năng lượng tiêu thụ.

## Slide 17 · Kết luận (1:00)

Quay lại câu hỏi lúc đầu: giữ được cái tiện của trợ lý AI mà app vẫn nhanh và an toàn thì có làm được không? Với app này thì câu trả lời là có: cả sáu kỹ thuật đều cho kết quả đúng hướng, và đều có số đo.

Nhóm em rút ra ba bài học. Một là phải đo trên máy thật: máy ảo không phân biệt được hai bản, và lỗi PBKDF2 chỉ lộ ra trên máy thật. Hai là kỹ thuật bảo mật cũng phải đo hiệu năng. Ba là đo phải bao quát mọi kênh, như trường hợp JEV.

Về hướng phát triển: thay JEV bằng bộ lọc chạy ngay trên máy, dùng mô hình phân loại nhỏ thay cho quy tắc ở H2, thêm xác thực sinh trắc học trước khi mở khóa, mở rộng bộ dữ liệu có tập kiểm tra riêng, và đo năng lượng bằng thiết bị đo dòng.

## Slide 18 · Cảm ơn (0:15)

Phần trình bày của nhóm em đến đây là hết. Em cảm ơn thầy và các bạn đã lắng nghe, nhóm em rất mong nhận được câu hỏi và góp ý.

## Câu hỏi có thể gặp

**Sao không dùng Macrobenchmark mà dùng am start -W?**

Có viết module Macrobenchmark rồi, nhưng ColorOS trên OPPO đóng băng tiến trình đo (OplusHansManager), chạy là treo. Nên dùng cmd package compile để đặt trạng thái verify hoặc speed-profile, tương đương CompilationMode.None và Partial của Macrobenchmark, rồi đo bằng am start -W.

**Bỏ PBKDF2 có làm giảm an toàn không?**

Không. PBKDF2 dùng để làm chậm việc dò mật khẩu yếu. Khóa của nhóm em là 256 bit ngẫu nhiên, không dò được, và được bọc bởi khóa trong Keystore. SQLCipher có sẵn cách truyền khóa raw dành cho trường hợp khóa đã là dữ liệu ngẫu nhiên.

**Baseline đo hai lần ra 227 và 281 ms, vậy số nào đúng?**

Cả hai đều đúng với trạng thái máy lúc đó, máy nóng lên từ 32,4 lên 35,3 độ. Vì vậy nhóm em chỉ so sánh trong cùng một phiên, các cấu hình đo xen kẽ, và so theo tỷ lệ với baseline cùng phiên. Trong phiên cuối, bản có profile nhanh hơn baseline ở cả 5 vòng.

**Định tuyến sai thì sao?**

Bộ định tuyến được thiết kế bảo thủ: không chắc là chuyển LLM. Trong 40 câu chỉ có 1 câu lẽ ra phải gửi LLM bị xử lý trên máy. Và người dùng vẫn duyệt phiếu trước khi lưu, nên sai thì sửa được.

**Regex che PII có bỏ sót không?**

Có thể có, regex chỉ bắt các dạng phổ biến. Trên bộ 30 câu thì không sót và không che nhầm số tiền, nhưng bộ dữ liệu nhỏ và nhóm tự viết, nên đây là giới hạn đã nêu.

**Nếu điện thoại bị root thì sao?**

Khi app đang chạy, khóa có trong RAM nên kẻ có root vẫn lấy được, đây là giới hạn. Nhưng nếu chỉ lấy được tệp cơ sở dữ liệu, ví dụ qua sao lưu, thì không đọc được vì KEK nằm trong TEE.

**Tại sao H2 không làm giảm độ trễ của câu phức tạp?**

Vì câu phức tạp vẫn đi qua cùng mô hình như bản gốc. H2 chỉ bỏ hẳn lượt gọi cho câu đơn giản.

**Kết quả có tổng quát được không?**

Chưa. Mới đo trên một máy cao cấp và một bộ dữ liệu nhỏ. Nhóm em đã ghi đầy đủ lệnh và dữ liệu thô trong kho mã để người khác chạy lại trên máy khác.
