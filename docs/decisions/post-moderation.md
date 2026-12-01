# Quyết định về duyệt bài viết

Đã thống nhất quy tắc dưới đây để làm đầu vào cho thiết kế backend và frontend.

## Đăng và sửa bài

- Bài mới do User, Mod (`MANAGER`) hoặc Admin đăng đều vào `PENDING`. Mod và Admin có cùng quyền duyệt bài. Mod có thể duyệt bài của Admin và ngược lại.
- Khi có ít nhất hai người duyệt hoạt động thường xuyên, người duyệt bài mới phải khác tác giả. Với bản sửa, người duyệt phải khác người thực hiện lần sửa đó.
- Khi chỉ có một người duyệt, cho phép tự duyệt với lý do bắt buộc và ghi lại trong lịch sử duyệt.
- Khi sửa tiêu đề, nội dung hoặc ảnh bìa của bài đã công bố, đưa bản sửa vào hàng chờ. Khách tiếp tục xem bản đã duyệt. Bản sửa thay thế bản công khai sau khi được duyệt.

## Từ chối, gửi lại và ẩn bài

- Khi từ chối, Mod hoặc Admin nhập lý do để tác giả xem được. Sau khi chỉnh sửa, tác giả bấm **Gửi duyệt lại** để chuyển bản bài viết về `PENDING`.
- Mod hoặc Admin có thể **ẩn bài ngay** khi cần gỡ khỏi chế độ công khai và phải nhập lý do. Bản sửa đang chờ duyệt có quy trình xét duyệt riêng.
- Lịch sử duyệt ghi phiên bản bài, thao tác, người thực hiện, thời điểm và lý do nếu có. Áp dụng cho duyệt, từ chối, tự duyệt và ẩn bài.

## Thứ tự triển khai

1. Bổ sung **Gửi duyệt lại** và lịch sử duyệt.
2. Bổ sung phiên bản đang chờ duyệt để giữ bản công khai trong khi xét bản sửa.
