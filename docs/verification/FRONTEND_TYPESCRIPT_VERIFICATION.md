# Frontend TypeScript Verification

## Scope

Application sources under `src/` use `.ts` or `.tsx`. TypeScript runs in strict mode, and Vite continues to produce the browser bundles and split route chunks. No backend endpoint or multipart field changed.

The runtime decoders use the NestJS contract in `docs/handoff/FRONTEND_INTEGRATION.md` and the backend models and services. Fetch JSON, Axios response bodies, and stored users are treated as unknown until checked. The decoders recognize MongoDB `_id` values as strings, accept references as IDs or populated objects, and handle missing optional fields and null references. Malformed stored users do not grant a role in the frontend. Backend authorization continues to enforce roles and ownership.

The signup console statement that printed form values was removed. Sign-in and sign-up now show an error if a response cannot be read.

## JavaScript inventory

| File | Reason |
| --- | --- |
| `eslint.config.js` | ESLint flat config runs as native ESM. A TypeScript config requires an extra loader with the configured ESLint setup. |
| `postcss.config.js` | Vite 5 loads this ESM config through its PostCSS toolchain. A TypeScript PostCSS config would require a separate TypeScript loader. |

Vite and Tailwind configs are TypeScript. JavaScript emitted into the build output remains a generated browser artifact.

## Build checks

- `npm run typecheck` passed.
- `npm run lint` passed.
- `npm run build` passed. Vite reported the existing outdated Browserslist data warning.

## Browser smoke test

The production build passed Edge smoke tests at 1440 × 900 and 390 × 844 using NestJS at `db043b5`, an isolated Docker MongoDB database, and the development Cloudinary account.

| Flow | Result |
| --- | --- |
| Guest | Search and category filters loaded, a populated article rendered, unsafe markup stayed out of the article, the share dialog used the public URL, and dark mode persisted after reload. |
| Signed-in reader and author | Real sign-in stored a validated session. Comment create, edit, and delete worked across populated and unpopulated author payloads. The recipient saw the notification and it disappeared after deletion. The author profile listed their post. |
| Publishing | CKEditor created a post with a Cloudinary thumbnail. A Manager approved it. The author's subsequent edit kept the thumbnail and returned the post to `PENDING`. |
| Roles and administration | The Manager was redirected from account management. The Administrator loaded the account list, account detail, and statistics charts. |
| Session boundaries | Invalid stored user data could not unlock a protected route. A real password change through the backend revoked the original token, and the frontend cleared it and redirected to sign-in. |

The run covered Edge at two viewports. Live Gmail reset delivery, avatar replacement, and other browser engines were outside this migration smoke test.
