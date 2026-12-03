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
            <div key={notification._id} className="flex flex-wrap items-baseline justify-between gap-2 border-b py-3 dark:border-gray-700">
              <Link to={notification.url} onClick={() => {
                if (!notification.isRead) void markNotificationRead(notification._id).then(retry).catch(() => {});
              }} className="min-w-0 break-words text-blue-700 underline dark:text-blue-300">
                {!notification.isRead && <span aria-label='Unread' className='mr-2 font-bold no-underline'>●</span>}
                {notification.message.replace(/^User (.+) started following you\.$/, '@$1 followed you.')}
              </Link>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
              </span>
            </div>
          ))}
        {preview && <Link className="underline" to="/notifications">View all notifications</Link>}
      </div>
    </div>
  );
};

export default Notifications;
