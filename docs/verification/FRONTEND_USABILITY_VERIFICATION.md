# Frontend Usability Verification

## Issues fixed

- Search was hidden behind the filter popover. It now has a labeled input on the results page, and failed searches can be retried with the same filters.
- Post detail treated a network failure as an unavailable post. Temporary errors can now be retried. Comments load independently and display loading, empty, and error states. Notifications and public taxonomy lists also have retry and empty states.
- Post forms, comments, and review actions show feedback while requests are pending. Controls prevent repeated submissions, and failed requests preserve the post draft, comment text, or rejection reason.
- The shared desktop and mobile navigation uses working taxonomy links and omits placeholder destinations. The mobile menu supports keyboard opening, Escape, and focus return. Post titles and the skip link are reachable by keyboard.
- Public post sharing copies a canonical detail URL and offers a selectable link dialog when clipboard access fails. Unpublished posts do not expose the share action.
- The responsive layout prevents narrow form and article columns. Code blocks and wide article content stay inside the article. Dark mode uses one toggle and preserves the setting after reload. Labels, focus indicators, and dark-mode text colors were updated on the core screens.

## Environment

Microsoft Edge with Playwright at desktop 1440 × 900 and mobile 390 × 844. Successful requests used the real NestJS backend, an isolated Docker MongoDB database, and development Cloudinary. The browser injected latency and HTTP 503 responses to exercise recovery.

## Results

| Check | Result |
| --- | --- |
| Production build | Passed. Vite reported Browserslist data and bundle-size warnings. |
| Feed and search at both viewports | Loading was visible during the delay. Retry recovered from HTTP 503, and an unmatched search showed an empty state. Clearing the search restored the list. |
| Public article at both viewports | Post and comment reads recovered independently after an error. Oversized code stayed within the article layout. Dark mode survived reload. Both the clipboard API path and selectable-link fallback produced the public URL. |
| Navigation and focus | Desktop skip link focused the main content. Mobile navigation focused its first link, closed with Escape, restored focus, and reached Tags and Categories. Share, rejection, and change-password dialogs focused their inputs and restored focus after Escape. |
| Comments, notifications, and moderation | Mobile comment retry kept the draft and created one comment. Notifications recovered after retry. Rejection validation rejected blank input, showed progress and disabled the action while pending, and preserved the reason after a failed request. |
| Create and edit | Desktop create and mobile edit showed progress and disabled repeat submissions. Errors preserved the draft, selected category, and thumbnail. Successful create uploaded a real thumbnail, and successful edit retained it. Both forms fit their tested viewports. |
| CKEditor inline upload | A delayed Cloudinary upload showed image progress and disabled form submission. The resulting image was included in the saved post. |

## Demo loading performance

- The production feed's initial JavaScript decreased from 775.86 kB to 381.18 kB and from 253.25 kB to 122.39 kB gzip. These are build artifact sizes.
- The feed loads one initial script. Post detail, publishing, authentication, and admin statistics load on demand. Secondary thumbnails use native lazy loading. Tag and category filter assets and API requests wait until the filter is opened.
- An Edge production-preview smoke test at both viewports used API fixtures to verify the initial request set, filter selection, a slowed detail chunk with the navigation still visible, direct sign-in, and the guest redirect from the protected editor.
