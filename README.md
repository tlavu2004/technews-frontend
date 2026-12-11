# TechNews frontend

## TechNews API

Start the backend, then run `npm ci` and `npm run dev`. The default local API URL is `http://localhost:3000/api/v1`.

If you override `VITE_API_BASE_URL`, use the full v1 URL and restart Vite. Set the deployment URL before building the frontend. Deploy the frontend and backend together because the previous `/api` routes return HTTP 404.

## Frontend handoff 2

Use the [backend setup and API contracts](https://github.com/tlavu2004/technews-backend/blob/main/docs/handoff/FRONTEND_INTEGRATION.md) to start MongoDB and NestJS. Copy `.env.example` to `.env` if you want an explicit local override. The default Vite URL is `http://localhost:5173`.

| Demo flow | Frontend route and expected behavior |
| --- | --- |
| Guest and session | Open `/welcome`, read an approved article at `/post/:id`, then sign in at `/login` or create a test account at `/sign-up`. |
| Author and reviewer | Use `/my-post` to edit or resubmit. A Manager or Admin uses `/admin/review-posts` to review. The published article remains available while its revision is pending. Only a separate restore action makes an emergency-hidden article public again. |
| Notifications | Use separate browser profiles for two accounts. Follow the recipient, then open `/notifications` as that recipient and check the unread badge, actor link, and read state. |
| Media | Use `/edit-profile` to change the avatar and open Avatar library. Try thumbnail and editor image uploads in a test article. Admins can inspect retention settings at `/admin/media-settings`. |

Local browser review confirmed avatar replacement, profile-only edits, the avatar library and post image fallbacks. The local API-client regression after the NestJS refactor confirmed signed avatar upload and profile confirmation with real Cloudinary. That run used a mocked provider for thumbnail and inline uploads. The backend also verified upload rejection, confirmation errors and retry after expiry over HTTP against local NestJS and real Cloudinary. Local Edge E2E with isolated MongoDB and real Cloudinary verified that blocking upload or confirmation preserves the saved avatar. A retry before expiry reused the same upload after blocked confirmation. Advancing the browser clock past the grant expiry triggered a new signature and upload, and the saved avatar persisted after reload. Browser E2E on deployed TechNews dev remains open.

See the [delivery checklist](docs/checklists/FRONTEND_CHECKLIST.md) for evidence and deferred work. The linked verification reports record earlier builds and test environments.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh
