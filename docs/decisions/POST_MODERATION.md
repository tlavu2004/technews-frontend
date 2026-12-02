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

## Implementation order

1. Add resubmission and moderation history.
2. Add pending revisions so the approved version stays public during review.

## Local testing notes

- The user confirmed that editing and resubmitting a post worked and that their profile avatar appeared.
- CKEditor image upload to Cloudinary worked. The image remained visible after saving and reopening the post.
- The Gmail reset code arrived in the test inbox. The user reset their password and signed in with the new password.
- Deleting a test post through **My Posts** → **Enter Selection Mode** → **Delete Selected** worked.

## Follow-up topics

- Improve the post review and tag selection experience.
- Make post deletion easier to find and clarify which posts the action will remove.
- Improve checkbox dropdowns and filters.
- Add an emergency hide or removal action for moderators and administrators.
- Show a default avatar when the profile avatar cannot be resolved.
- Add a landing page.
