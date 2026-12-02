# Post Moderation Decisions

These decisions guide the backend and frontend moderation workflows.

## Publishing and editing posts

- New posts start in `PENDING` for users, moderators (`MANAGER`), and administrators. Moderators and administrators have equal approval permissions and can approve each other's posts.
- When at least two reviewers are regularly active, a new post requires approval from someone other than its author. An edited version requires approval from someone other than its editor.
- When only one reviewer is available, they may approve their own work and must record the reason in the moderation history.
- Changes to a published post's title, content, or thumbnail create a version for review. Readers continue to see the approved version until the revised version is approved and published.

## Rejection, resubmission, and emergency removal

- Moderators and administrators must give a rejection reason that the author can see. After editing, the author can select **Resubmit for review** to return the revised version to `PENDING`.
- Moderators and administrators can hide a post from public view immediately and must record a reason. Any pending revision follows its own review workflow.
- The moderation history records the post version, action, actor, timestamp, and reason when applicable. It covers approvals, rejections, self-approvals, and emergency removals.

## Delivery checklist

Check an item after its acceptance behavior has been verified. [PR #3 verification results](../verification/ROLE_BASED_WORKFLOW_VERIFICATION.md) cover the current backend contract.

### Verified

- [x] Authors can create, edit, and delete their own posts. My Posts shows the status returned by the backend. Today, editing an approved post as a regular user returns the whole post to `PENDING` and temporarily removes it from public view.
- [x] Editing and sending a post back for review worked in the local manual test. A dedicated rejected-post resubmission flow still needs separate verification.
- [x] Managers and administrators can use the review queue and approve or reject posts. Rejection requires a non-blank reason that the author can see.
- [x] Account management is restricted to administrators. Categories and tags are publicly readable, with management writes restricted to managers and administrators.
- [x] Comment authors can edit their own comments. Comment authors, managers, and administrators can delete comments within their permissions. Successful changes update comment counts and related recipient notifications.
- [x] Thumbnail creation, retention, and replacement, profile avatar persistence, and CKEditor image uploads were verified with Cloudinary. Password reset was verified through a real Gmail inbox.

### Next moderation changes

- [ ] Give rejected posts a clear path back to review. Show the rejection reason beside **Edit post**, allow the author to save their changes, and offer **Resubmit for review** when ready.
- [ ] Record and display moderation history with the reviewed revision, reviewer, timestamp, outcome, and reason where applicable.
- [ ] Keep the last approved revision public while a new revision is in review. Approving the revision replaces the public version at the same URL. Rejecting it leaves the public version available and tells the author what to fix.
- [ ] Require a different reviewer for new posts and revisions when two or more reviewers are regularly active. Allow a single-reviewer exception with a mandatory reason and a history entry.
- [ ] Give managers and administrators **Hide from public view** with a required reason. Confirm the scope before hiding and keep restoration available to reviewers. Hiding should preserve the post and its review history.

### Frontend follow-ups

- [x] Open the post preview from the review queue and make **Approve** and **Reject** explicit actions.
- [x] Add a visible **Delete post** action to My Posts with confirmation showing the post title. Retain bulk deletion with a selected-post count.
- [x] Improve tag selection, checkbox dropdowns, and filters. Show active selections and provide an obvious way to clear them.
- [x] Show the default avatar when a profile avatar is missing or fails to load.
- [x] Add a guest-discoverable landing page at `/welcome`.
