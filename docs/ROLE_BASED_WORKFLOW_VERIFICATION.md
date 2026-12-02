# Role-Based Workflow Verification

Verified with Microsoft Edge, Playwright, the NestJS backend at `db043b5`, an isolated Docker MongoDB database, and the configured development Cloudinary account. The browser sessions used accounts created by the backend and JWTs returned by sign-in. The run removed its test database and attempted to remove its uploaded images after completion.

## Build

- `npm run build` passed. Vite reported the existing Browserslist and bundle-size warnings.

## Browser and API results

| Workflow | Verified result |
| --- | --- |
| User publishing | Created a post with a real Cloudinary thumbnail and saw it in My Posts as pending. After approval, edited without selecting a file and confirmed the thumbnail URL stayed the same. The post returned to pending in the UI and the guest detail request returned 404. Replaced the thumbnail, then verified that a rejected upload left the replacement intact. Deleted the post through My Posts and confirmed that detail returned 404. |
| Manager moderation | Opened and refreshed the pending queue with a valid session. Approved the post and saw it leave the pending filter. The account management route redirected to the feed and the account management API returned 403. |
| Administrator moderation and accounts | A whitespace rejection reason left the post pending. A second attempt stored the trimmed reason and removed the post from the pending filter. The backend rejected a direct blank-reason request with 400. Administrator approval and account listing returned 200. |
| User permission denials | The review and taxonomy management screens redirected to the feed. Pending queue, moderation, account listing, and category and tag creation requests returned 403. A second User could neither edit nor delete the author's post. |
| Comments and notifications | A second User created and edited a comment. The post count rose on creation and stayed the same on edit. The recipient saw the server-created notification and unread count. The comment author, Manager, and Administrator each deleted comments through the UI. Counts decreased and the deleted comment's notification disappeared when the recipient reloaded the page. A cross-recipient notification request returned 403, while non-author comment editing and deletion by an unrelated User returned 404. |
| Taxonomy and profile images | Public category and tag reads succeeded. A Manager added and removed a category, and an Administrator added and removed a tag. Uploading an avatar through Edit Profile persisted the Cloudinary URL after reload. |

## Frontend UX follow-up

The build and Edge E2E passed again against the same backend, Docker MongoDB, and Cloudinary development setup.

- The review queue opened the post preview. **Approve** updated the pending queue, and **Reject** required a non-blank reason and stored the trimmed value.
- **Delete post** showed the post title. Canceling kept the post, and confirming deleted it. Bulk selection showed the selected count and deleted the confirmed post.
- The editor suggested an existing tag, matched it case-insensitively, and supported adding and clearing tags. The review queue retained its applied search when a status checkbox changed. Both filters could be cleared, and **Oldest** sent ascending creation-date order.
- Edit Profile used the default avatar for an empty URL and a broken URL. Uploading a real avatar still persisted it after reload.
- A guest could open `/welcome` from the feed, see the sign-up link, and return to the feed.
