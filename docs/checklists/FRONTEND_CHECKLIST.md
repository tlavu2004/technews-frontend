# Frontend Delivery Checklist

Check an item when its acceptance criteria have been verified. Leave planned or partially delivered work unchecked.

## Step 0 · Record the baseline

- [x] Record frontend work and backend dependencies in a repository-specific checklist.
- [x] Integrate session expiry, authenticated post access, password change/reset, and sanitized article rendering. [PR #2](https://github.com/tlavu2004/technews-frontend/pull/2)
- [x] Deliver author publishing and deletion, moderation actions and preview, and account access controls. Ordinary authors editing an approved post currently return it to `PENDING`. [Role-based verification](../verification/ROLE_BASED_WORKFLOW_VERIFICATION.md)
- [x] Verify comment permissions, recipient notifications, and category and tag access by role. [Role-based verification](../verification/ROLE_BASED_WORKFLOW_VERIFICATION.md)
- [x] Verify the existing avatar, thumbnail, and inline image flows with Cloudinary dev, and reset delivery through a real Gmail inbox. [Verification record](../verification/ROLE_BASED_WORKFLOW_VERIFICATION.md) · [PR #2](https://github.com/tlavu2004/technews-frontend/pull/2)
- [x] Deliver avatar fallback and the guest welcome page. [Role-based verification](../verification/ROLE_BASED_WORKFLOW_VERIFICATION.md)
- [x] Improve desktop and mobile feedback, keyboard navigation, public sharing, and initial feed loading. [Usability verification](../verification/FRONTEND_USABILITY_VERIFICATION.md)
- [x] Migrate the frontend application to strict TypeScript. [TypeScript verification](../verification/FRONTEND_TYPESCRIPT_VERIFICATION.md)

## Step 1 · Update docs and prepare frontend handoff 2

- [ ] Reconcile frontend routes, TypeScript source links, and verification evidence with the refreshed backend baseline.
- [ ] Record accepted backend dev contracts and cross-repo E2E evidence for frontend handoff 2 as each feature becomes ready.
- [ ] Link each behavior-changing backend PR to the published states, role permissions, endpoints, example responses, and test results before integrating it.

## Step 2A · Fix follow notifications and the unread bell

The Follow button uses the shared toggle API client. The bell currently fetches the notification list on navigation, window focus, and an internal event.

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

- [ ] After the TechNews dev contract is verified, use Moodly as a UX reference and integrate signing, direct Cloudinary upload, and confirmation in Edit Profile.
- [ ] Validate file type and size, show upload and save progress, keep the existing avatar on failure, and retry with a fresh signature when expired.
- [ ] Update session and UI from the backend-returned avatar URL. Verify unchanged avatar, replacement, upload failure, confirmation failure, and retry on Cloudinary dev. Thumbnail and editor image flows keep their current contracts.
- [ ] Once the backend dev gate is met, create `feat/signed-avatar-upload` from current `main` and review the backend PR and dev contract. Use only backend-issued public upload parameters. Run typecheck, build, and Cloudinary dev E2E, then commit, push, and open **Add signed Cloudinary uploads for profile avatars**.

## Step 4 · Adopt backend platform changes when needed

- [ ] Adopt versioned API routes when the backend publishes compatibility and migration guidance.
- [ ] Run a frontend regression smoke test after the NestJS folder refactor if it affects deployment or integration.
- [ ] Add a Neo4j-backed frontend feature only after a concrete graph use case and public API contract are approved.
