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
- [ ] Deferred beyond handoff 2. Add a Neo4j-backed frontend feature after a concrete graph use case and public API contract are approved.
