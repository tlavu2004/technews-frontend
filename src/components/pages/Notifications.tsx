import { useResource } from '../hook/useResource';
import RequestFeedback from '../body/RequestFeedback';
import { markNotificationRead, fetchNotifications } from '../api/notifications';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';

const Notifications = ({ preview = false }: { preview?: boolean }) => {
  const { data: notifications, error, retry } = useResource(fetchNotifications);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 sm:px-8">
      <h2 className={preview ? "py-3 font-semibold" : "my-8 text-center text-3xl font-bold"}>Notifications</h2>
      <div className="mb-8">
        <RequestFeedback error={Boolean(error) && 'Could not load notifications.'} onRetry={retry}
          loading={!notifications && 'Loading notifications…'} empty={notifications?.length === 0 && 'No notifications available.'} />
        {(preview ? notifications?.slice(0, 5) : notifications)?.map(notification => (
              <Link key={notification._id} to={notification.url} onClick={() => {
                if (!notification.isRead) void markNotificationRead(notification._id).then(retry).catch(() => {});
              }} className="mb-2 flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-gray-200 px-3 py-3 text-gray-900 no-underline hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-gray-800 dark:focus-visible:outline-blue-400">
                <span className="min-w-0 flex-1 break-words">
                  {!notification.isRead && <span aria-label="Unread" className="mr-2 text-blue-600 dark:text-blue-400">●</span>}
                  {notification.message.replace(/^User (.+) started following you\.$/, '@$1 followed you.')}
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                </span>
              </Link>
          ))}
        {preview && <Link className="block rounded-lg px-3 py-2 text-sm font-medium text-blue-700 no-underline hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-300 dark:hover:bg-gray-800 dark:focus-visible:outline-blue-400" to="/notifications">View all notifications <span aria-hidden="true">→</span></Link>}
      </div>
    </div>
  );
};

export default Notifications;
