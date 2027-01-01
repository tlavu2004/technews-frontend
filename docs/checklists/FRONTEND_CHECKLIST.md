# Frontend Delivery Checklist

Check an item when its acceptance criteria have been verified. Leave planned or partially delivered work unchecked.

## News Feed verification

- [x] Local Edge with Vite, NestJS and an isolated Docker MongoDB database with 23 seeded posts verified automatic cursor loading, unique cards, exhaustion, a simulated continuation failure and retry, Back restoring loaded pages and scroll, an empty filter, and cancellation when filters changed during a pending request. The browser also smoke-tested Most Viewed, Bookmarks, My Posts and Review Posts against offset pagination. Media used fixture images. Typecheck, lint and build passed.


- [x] Edge with 19 local public posts verified the initial nine wait for Load More, then the next nine load on click and the final post loads on scroll.

- [x] Edge verified that both Most Recent and Oldest First wait for Load More after nine posts and then load automatically. Most Viewed now follows the same loading flow and uses offset pagination. Edge verified all 19 posts load at both 376 px and 1440 px, with Search and Filter staying below the header. The dropdown aligned with its trigger at both widths and the applied filters remained readable.

- [x] Edge verified three full rows before Load More at 376, 1117, and 1440 px, subsequent pages through exhaustion, and that resizing across breakpoints restarts pagination with the current sort.

## Step 0 · Record the baseline

- [x] Record frontend work and backend dependencies in a repository-specific checklist.
- [x] Integrate session expiry, authenticated post access, password change/reset, and sanitized article rendering. [PR #2](https://github.com/tlavu2004/technews-frontend/pull/2)
- [x] Deliver author publishing and deletion, moderation actions and preview, and account access controls. The linked report records the original workflow before published revisions were introduced. [Role-based verification](../verification/ROLE_BASED_WORKFLOW_VERIFICATION.md)
- [x] Verify comment permissions, recipient notifications, and category and tag access by role. [Role-based verification](../verification/ROLE_BASED_WORKFLOW_VERIFICATION.md)
- [x] Verify the existing avatar, thumbnail, and inline image flows with Cloudinary dev, and reset delivery through a real Gmail inbox. [Verification record](../verification/ROLE_BASED_WORKFLOW_VERIFICATION.md) · [PR #2](https://github.com/tlavu2004/technews-frontend/pull/2)
- [x] Deliver avatar fallback and the guest welcome page. [Role-based verification](../verification/ROLE_BASED_WORKFLOW_VERIFICATION.md)
- [x] Improve desktop and mobile feedback, keyboard navigation, public sharing, and initial feed loading. [Usability verification](../verification/FRONTEND_USABILITY_VERIFICATION.md)
- [x] Migrate the frontend application to strict TypeScript. [TypeScript verification](../verification/FRONTEND_TYPESCRIPT_VERIFICATION.md)

## Step 1 · Update docs and prepare frontend handoff 2

- [x] Document current frontend routes, setup, and verified local flows. [Frontend handoff 2](../../README.md#frontend-handoff-2)
- [x] Link the current API contracts and distinguish local browser and API-client evidence from deployed dev acceptance. [Backend handoff](https://github.com/tlavu2004/technews-backend/blob/main/docs/handoff/FRONTEND_INTEGRATION.md)

## Step 2A · Fix follow notifications and the unread bell

The Follow button uses the shared toggle API client. The bell loads the unread count and refreshes it on SSE signals, navigation, window focus, and read actions. The dropdown and inbox load the notification list.

- [x] Consolidate frontend follow calls around the existing follow API and remove the unused notification write. Edge E2E with two regular accounts and a local NestJS and MongoDB instance verified that the recipient received one notification on follow and no new notification on unfollow.
- [x] After the backend publishes unread-count and mark-as-read APIs, use the count API for the bell and update the badge after read actions. Keep the notification list for the inbox. PR #8. Browser Network confirmed the dedicated count request and the author verified the badge decrease after marking a notification read.
- [x] If live updates are needed while a tab stays open, subscribe to the backend SSE signal and refetch the unread count. Verify reconnect and fallback to refresh on focus. PR #9. Browser Network showed successive SSE connections and the recipient reported the badge increase. Focus refresh remains in place.

## Step 2B · Complete moderation workflows

Start each integration after its backend contract is published.

- [x] Let authors explicitly resubmit a rejected post and show moderation history with the outcome and reason. PR #10. Local browser review confirmed rejection, resubmission, approval, and the recorded reasons and rounds.
- [x] Show a pending revision separately from the live approved revision and handle approval and rejection at the same public URL. PR #11. Browser review confirmed the published post remained available after revision rejection.
- [x] Reflect reviewer eligibility and the single-reviewer exception in the review interface. PR #11. Typecheck, lint and build passed. Reviewer eligibility and the single-reviewer reason are reflected in the review controls.
- [x] Add authorized emergency hide and restore actions once the backend exposes them. PR #12. Local browser review confirmed hide, restore and grouped moderation history.

### Agreed moderation rules

#### Publishing and editing posts

- New posts start in `PENDING` for users, moderators (`MANAGER`), and administrators. Moderators and administrators have equal approval permissions and can approve each other's posts.
- When at least two reviewers are regularly active, a new post requires approval from someone other than its author. An edited version requires approval from someone other than its editor.
- When only one reviewer is available, they may approve their own work and must record the reason in the moderation history.
- Changes to a published post's title, content, or thumbnail create a version for review. Readers continue to see the approved version until the revised version is approved and published.

#### Rejection, resubmission, and emergency removal

- Moderators and administrators must give a rejection reason that the author can see. After editing, the author can select **Resubmit for review** to return the revised version to `PENDING`.
- Moderators and administrators can hide a post from public view immediately and must record a reason. Any pending revision follows its own review workflow.
- The moderation history records the post version, action, actor, timestamp, and reason when applicable. It covers approvals, rejections, self-approvals, and emergency removals.

## Step 3 · Integrate signed avatar upload

- [x] Integrate signing, direct Cloudinary upload, and confirmation in Edit Profile using backend-issued public fields. Validate file type and size, show upload and save progress, and obtain a fresh signature when the previous grant expires. [PR #13](https://github.com/tlavu2004/technews-frontend/pull/13)
- [x] Verify locally in the browser that changing the avatar updates the header and profile, a bio-only edit preserves the avatar, and the library supports reuse, trash, restore, and permanent deletion. Verify thumbnail and editor image uploads, published-versus-pending revision images, and both post image fallbacks. Typecheck, lint, and build passed.
- [x] Local Edge E2E with isolated MongoDB and real Cloudinary verified that blocking upload or confirmation preserves the saved avatar. A retry before expiry reused the same upload after blocked confirmation. Advancing the browser clock past the grant expiry triggered a new signature and upload, and the saved avatar persisted after reload.
- [ ] Run browser E2E against the deployed TechNews backend dev environment. Verify that an upload or confirmation failure preserves the previous avatar and that retry after expiry obtains a fresh signature and updates the session.

## Step 4 · Adopt backend platform changes when needed

- [x] Adopt `/api/v1` through the shared API base URL and document the environment override. Local smoke testing loaded the Vite configuration and used the frontend API client against NestJS and MongoDB to verify sign-up, sign-in, post creation, approval and public reading, follow notifications, SSE, unread count and marking as read. Thumbnail and inline multipart uploads used a mocked Cloudinary provider. Avatar signing request validation reached v1. Typecheck, lint, and build passed. [PR #14](https://github.com/tlavu2004/technews-frontend/pull/14)
- [x] Smoke-test the frontend API client against the refactored NestJS backend and an isolated local MongoDB database. Re-ran the smoke test after moving feature files into role-specific directories. Verified sign-up, sign-in, role restrictions, public post visibility while a revision is pending, follow notifications, SSE, and unread counts before and after marking a notification read. Thumbnail and inline uploads used a mocked Cloudinary provider. Signed avatar upload and profile confirmation used real Cloudinary. Typecheck, lint, and build passed.

## Step 5 · Backlog sau MVP

Mốc bàn giao local là BE #21 và FE #16. Nghiệm thu signed avatar trên dev đã triển khai vẫn theo Step 3.

### News Feed · [BE #22](https://github.com/tlavu2004/technews-backend/pull/22) và [FE #17](https://github.com/tlavu2004/technews-frontend/pull/17)

- [x] Ba thứ tự đều tải tiếp tự động sau lần bấm Load More đầu tiên. Kích thước mỗi trang theo lưới 3/6/9 bài. Feed giữ bộ lọc khi đổi breakpoint, giữ trang đã tải và vị trí cuộn khi Back ở cùng breakpoint.
- [x] Nghiệm thu local trên Edge và kiểm tra thủ công của người dùng bao phủ retry, đổi bộ lọc khi đang tải, trang cuối, thanh Search/Filter sticky, dropdown và bố cục mobile. Typecheck, lint và build qua.
- [ ] Nghiệm thu News Feed trên môi trường dev đã triển khai.

### Lộ trình PR theo thứ tự

1. Review Posts và metadata · Đã hoàn tất BE #24 và FE #19.
2. Theme, CKEditor và form · Đang thực hiện FE #20.
3. Unify popover dismissal and update TechNews branding.
4. Improve tag and category discovery.
5. Improve comment workflows. Cặp PR BE/FE dự kiến dùng nhánh `feat/comment-workflows`.
6. Notify authors about moderation decisions, rồi Add notification deletion and retention.
7. Improve moderation and media history navigation.
8. Ưu tiên Community editing (8.1), sau đó Personalized recommendations (8.2) và Vote reputation (8.3).
9. Tích hợp tìm kiếm bài viết theo từ khóa qua API Elasticsearch.


### Sau cặp PR đầu tiên

- [x] Review Posts và thông tin bài. Mở preview từ vùng nội dung thẻ hoặc liên kết bàn phím. Manager/Admin duyệt bản PENDING đã lưu trong preview hoặc màn sửa. Chặn bản cũ, giữ lý do từ chối. Hiển thị ngày duyệt đầu đủ năm, dùng Created khi thiếu ngày duyệt, 200 từ/phút và By @username khi có tác giả.

### [FE #20](https://github.com/tlavu2004/technews-frontend/pull/20) · Theme, CKEditor và form bài viết

`[x]` đã kiểm tra local · `[~]` còn xử lý trong FE #20 · `[ ]` để PR sau. Trạng thái phản ánh kết quả kiểm thử, không biểu thị đã merge. PR này chỉ sửa FE, giữ nguyên API BE.

#### Đã nghiệm thu local · Mục 1–19

- [x] System, Light và Dark. Giữ lựa chọn enabled/disabled cũ và theo thay đổi của hệ điều hành khi chọn System.
- [x] CKEditor và form. Kiểm tra toolbar, Source, tương phản tiêu đề, giới hạn 250 ký tự và nhập tiếng Việt.
- [x] Preview khi tạo/sửa và trước khi Restore. F5 trong cùng tab giữ nội dung và thumbnail qua sessionStorage và IndexedDB. Discard hoặc lưu thành công dọn bản nháp.
- [x] Thumbnail JPEG/PNG. Hiện dung lượng và độ phân giải, kiểm tra 10 MiB và 25 MP tại FE, tránh dùng lại URL blob đã thu hồi.
- [x] Phân biệt upload ảnh trong editor với gửi multipart kèm thumbnail. Khóa gửi lặp khi chờ, giữ dữ liệu và cho thử lại khi lỗi mạng. Tạo bài thành công trả 201.
- [x] Mục 18–19. Đối chiếu Editor, Preview và bài sau duyệt. Kiểm tra heading, định dạng chữ, danh sách, trích dẫn, ảnh và caption, bảng, nhãn ngôn ngữ code, highlight và liên kết. Đã xem Light/Dark và mẫu mobile 374px.

#### FE #20 · Đã triển khai và kiểm thử local, chờ review

Edge với form React và API, popup, vùng nhập CKEditor giả lập đã kiểm tra nháp IndexedDB, gợi ý tag, tiến độ, retry và khóa gửi. Dùng CSS bản build với HTML mẫu CKEditor ở 375×704, 1119×704, 1440×900 và 740×380 để đo kích thước và màu caret. Cần xem lại trên CKEditor Cloud và API thật khi review, đặc biệt thao tác đặt caret bằng chuột và phím mũi tên.

- [x] Căn khung Post content với các trường khác khi thay đổi chiều rộng hoặc mở DevTools.
- [x] Cho CKEditor tự tăng chiều cao đến giới hạn theo viewport rồi cuộn bên trong, giữ toolbar dễ truy cập.
- [x] Điều chỉnh vùng đệm và màu caret ở đầu, giữa, cuối và ngoài highlight vàng trong cả hai theme.
- [x] Thay datalist bằng bộ chọn Tags hỗ trợ tìm kiếm và tạo mới trên form tạo/sửa. Kiểm tra gợi ý, chọn, thêm và xóa tag.
- [x] Post completion 4/4. Đánh dấu * cho thumbnail, tiêu đề, nội dung và danh mục. Khi sửa, tính cả ảnh và danh mục hiện có. Tags tùy chọn. Cho phép đi tới trường thiếu, chặn gửi thiếu dữ liệu nhưng vẫn cho preview và lưu nháp.
- [x] Khi lưu thành công, tắt tiến trình upload và Saving… trước popup. Giữ khóa gửi đến khi đóng popup, mở khóa khi thất bại.
- [x] Refactor giới hạn trong các file draft mới, đặc biệt `draftThumbnail.ts`. Kiểm tra lại lưu, thay ảnh, Restore, Discard và dọn ảnh sau khi gửi.

#### Để PR sau

- [ ] Chuẩn hóa tên file FE theo loại component, hook và utility. Tách refactor diện rộng khỏi phần draft của FE #20.
- [ ] Thêm thao tác hiện/ẩn mật khẩu trên các form xác thực.
- [ ] Làm lại logo và đồng bộ tên tab, favicon trong PR nhận diện.
- [ ] Improve comment workflows theo phạm vi Bình luận bên dưới, dùng nhánh `feat/comment-workflows` cho FE và BE.
- [ ] Chốt phạm vi i18n, ngôn ngữ mặc định và cách dịch thông báo từ API.
- [ ] Chuẩn hóa route FE cho tạo, sửa và đọc bài. Giữ chuyển hướng từ đường dẫn cũ. `/create` là route FE, API tạo bài vẫn là `POST /api/v1/posts`.
- [ ] Cải thiện bố cục và thao tác trên thẻ bài viết.
- [ ] Giữ draft sau khi đóng tab. Chốt thời hạn, cách ly tài khoản, logout và xung đột nhiều tab trước khi chuyển metadata sang IndexedDB.
- [ ] Đồng bộ popup thành công của Approve/Reject với luồng gửi bài, giữ xử lý lỗi revision cũ.
- [ ] BE rà lại giới hạn multipart hiện tại 5 GiB cho ảnh bài viết, đối chiếu giới hạn Cloudinary và trả lỗi upload cụ thể. Giữ riêng chính sách avatar.

### Backlog còn lại

- [x] 4.2 Popover interactions. Chrome local qua Playwright, Vite và API giả lập ở 375×740 và 1440×900 đã kiểm tra Light/Dark/System, click/touch ngoài, Escape, Tab/Shift+Tab, đổi breakpoint, mở panel khác và điều hướng. Bao phủ bell lỗi và Retry, đánh dấu đọc khi mở thông báo, avatar, mobile navigation, Theme, Feed Filter và Escape theo hai lớp, Status, More tags, hủy/xác nhận xóa bài và focus khi card biến mất. Form bài qua kiểm tra Tag help, Escape của Tags và chọn Category bằng bàn phím. Typecheck, lint và build qua.
- [x] Review 4.2 trên nhánh PR #23 với API giả lập. Chrome tải CKEditor Cloud 44.1.0 từ CDN thật, nhập tiếng Việt và đóng popup Link bằng Escape mà vẫn giữ nội dung. Chromium CDP phát chuỗi sự kiện composition tiếng Việt, tìm đúng tag “Tiếng Việt”, đóng gợi ý bằng Escape và giữ focus trong ô nhập.
- [x] Review giao diện Manager/Admin với API giả lập ở 375 px và 1440 px. Bài có revision PENDING giữ đúng thao tác Preview revision và Hide/Restore. Kiểm tra lỗi 409, thử lại, lý do gửi đi, đóng menu khi mở dialog và trả focus về Post actions. Tài khoản USER giả lập bị điều hướng khỏi Review Posts.
- [x] Review Posts qua Chrome với API giả lập ở 375 px và 1440 px. Badge Revision có hai dòng, hiển thị đủ trạng thái bản công khai và cao bằng badge PENDING. Checkbox dùng con trỏ pointer. F5 giữ Hidden only, Status và tìm kiếm đã áp dụng trong cùng mục lịch sử.
- [x] Chrome với API giả lập ở 375 px và 1440 px, Light/Dark. Menu Status làm nổi bật lựa chọn và giữ Escape/trả focus. Hidden only giữ nút Status ở nguyên vị trí và tạm khóa ở All, khôi phục lựa chọn trước đó khi tắt. Search, Filter và thẻ đầu giữ vị trí khi chuyển giữa danh sách dài, danh sách bài ẩn và kết quả rỗng. F5 vẫn giữ lựa chọn.
- [x] Review thủ công 4.2 trên giao diện local đã được người dùng xác nhận cho các luồng đã review. Chrome với API giả lập ở 375 px và 1440 px trong Light/Dark xác minh bản sửa cuối của Status: tên hiển thị đủ khi chọn một mục, hiện số lựa chọn khi chọn nhiều, bấm chữ hoặc vùng trống trên hàng đều đổi checkbox, Space hoạt động. Điều hướng từ sidebar mở lượt mới với PENDING, Back và F5 khôi phục lựa chọn theo mục lịch sử. Typecheck, lint và build qua.
- [ ] Nghiệm thu 4.2 bằng bộ gõ Telex/VNI thật và tài khoản Manager/Admin trên API dev đã triển khai. Kiểm tra Back/Forward, bài ẩn, revision đang duyệt và quyền phía máy chủ. Workspace hiện trỏ API về localhost.
- [ ] Nhận diện. Đổi tiêu đề “Vite + React”, favicon Vite và kiểm tra logo TechNews.
- [x] 4.1 Tags và Categories. Tìm và chọn taxonomy trong Feed và form viết, xếp hạng theo độ khớp và số bài công khai, duyệt bài theo tag/category và bật/tắt trong màn quản lý. Xác minh bằng Edge với API giả lập ở 1440×900 và 375×740 trong Light/Dark/System, gồm Escape, Retry từng danh sách, Clear giữ taxonomy của route, preview, khôi phục nháp, taxonomy cũ khi sửa và bộ lọc Review Posts. Đã kiểm tra thêm căn mép bộ chọn, gợi ý tag từ 2 ký tự và ưu tiên khớp chính xác và giữ bộ lọc Feed đã áp dụng sau F5 hoặc khi quay lại cùng tab. Clear filters cũng có hiệu lực sau F5.
- [ ] Danh sách dài. Thêm đóng/mở cho moderation history, avatar library và lịch sử Media settings. Kiểm tra bàn phím và trạng thái rỗng, chỉ tích hợp phân trang ở danh sách có nhu cầu và hợp đồng BE đã chốt.
- [ ] Bình luận. Ghi chú cho cả BE và FE, chờ chốt quyền khi bài bị ẩn. Đề xuất chỉ tác giả sửa bình luận của mình, Manager/Admin có thể xóa bình luận của người khác. Khi bài bị ẩn, khóa tạo và sửa, chỉ Manager/Admin được xóa. Thêm xác nhận xóa, phản hồi khi gửi và thử lại, tránh gọi API bình luận trong preview. Chưa đưa reply, reaction và phân trang vào phạm vi. Kiểm tra hai tài khoản và các vai trò được phép đọc, tạo, sửa, xóa, kể cả bài bị ẩn hoặc đang duyệt. Đối chiếu số bình luận, thông báo của tác giả và badge. Ghi bước tái hiện cho lỗi xác nhận được.
- [ ] Thông báo kiểm duyệt và xóa thông báo. Sau khi chốt chính sách và API, kiểm tra nội dung, lý do, đích đến và cách badge cập nhật. Bao phủ quyền người nhận và lỗi khi đích đã mất quyền truy cập.
- [ ] Elasticsearch. Kiểm tra kết quả tìm theo từ khóa, bộ lọc và phần tô sáng trên bộ dữ liệu đối chiếu.

#### 8.1 Community editing

- [ ] Sau khi chốt hợp đồng API và quyền, cho phép gửi đề xuất từ phiên bản công khai và xem khác biệt. Thử hai đề xuất cùng phiên bản. Sau khi đề xuất đầu được duyệt, hiển thị xung đột cho đề xuất thứ hai, giữ nội dung đã nhập và cho phép so sánh với bản mới nhất trước khi gửi lại.

#### 8.2 Personalized recommendations

- [ ] Tích hợp gợi ý bài công khai qua REST theo tác giả đang follow, tag quan tâm và độ mới. Hiển thị feed theo thời gian khi chưa đủ tín hiệu. Kiểm tra riêng trạng thái lỗi tải và danh sách rỗng.

#### 8.3 Vote reputation

- [ ] Khi vote, đổi vote hoặc bỏ vote, cập nhật trạng thái phiếu và điểm tác giả theo phản hồi BE. Nếu lỗi, khôi phục trạng thái đã xác nhận và tải lại khi chưa rõ kết quả. Kiểm tra phản hồi đến sai thứ tự.

#### Mở rộng

- [ ] AI Publishing. Ưu tiên hiển thị TL;DR khớp với phiên bản đã duyệt đang xem. Ẩn tóm tắt cũ trong lúc chờ kết quả mới.
- [ ] Cho tác giả chủ động yêu cầu gợi ý tiêu đề và tag, xem trước và xác nhận phần muốn áp dụng.
- [ ] Bài viết liên quan. Hiển thị riêng ở trang chi tiết theo tag và chuyên mục của bài đang xem, tách khỏi feed cá nhân hóa.
- [ ] Chia sẻ link. Kiểm tra sao chép URL công khai, phản hồi khi sao chép thất bại và quyền truy cập khi mở link.

#### Backlog kỹ thuật

- [ ] GraphQL cho News Feed, Post Detail và Comments. Chỉ đánh giá lại khi số request, kích thước phản hồi hoặc số truy vấn đo được cho thấy vấn đề cụ thể. Đối chiếu quyền, bộ lọc và phân trang với REST.

#### Chờ chốt nghiệp vụ

- [ ] Concurrent redemption. Chờ quy tắc đổi thưởng và hợp đồng BE trước khi thiết kế giao diện.

### Quy trình cho từng đợt triển khai

1. Chốt phạm vi và các quyết định nghiệp vụ trước khi sửa code. Kiểm tra working tree, cập nhật `main` bằng fast-forward rồi tạo nhánh từ `main` mới nhất với tiền tố `feat/`, `fix/`, `refactor/` hoặc `docs/`. Dùng cùng tên nhánh nếu đợt có hai repo.
2. Triển khai BE trước nếu FE phụ thuộc hợp đồng mới. Ghi endpoint, payload, quyền, mã lỗi và hành vi. FE dùng API base URL tập trung. Giữ `.env` thật ngoài Git và secret ở BE. Giữ `*.module.ts` tại gốc feature BE và nhóm file theo vai trò. Tái sử dụng code hiện có và chia commit theo nội dung dễ review.
3. Chạy `npm run build` và `npm test` ở BE, `npm run typecheck`, `npm run lint` và `npm run build` ở FE. Smoke test luồng ảnh hưởng và kiểm tra thay đổi UI trên trình duyệt. Ghi môi trường, dữ liệu thử, dịch vụ thật hoặc giả lập. Chỉ tick mục đã xác minh.
4. Commit theo Conventional Commits có scope, ký GPG và xác minh chữ ký trước khi push. Mở PR ở trạng thái Ready for review vào `main` với phần tóm tắt bằng tiếng Anh, liên kết hai PR nếu có. Gửi link, phần cần review, cách test thủ công, kết quả xác minh và phần còn mở.
5. Chờ xác nhận merge và kiểm tra HEAD trùng commit đã review. Merge BE trước nếu FE phụ thuộc BE. Dùng merge commit với tiêu đề `Tên PR (#xx)` để giữ commit đã ký. Sau merge, về `main`, pull fast-forward, xác nhận commit PR đã vào `main`, xóa đúng nhánh đã merge ở local và remote, chạy `git fetch --prune origin`, kiểm tra working tree sạch và `main` đồng bộ. Chờ chốt ưu tiên tiếp theo.
