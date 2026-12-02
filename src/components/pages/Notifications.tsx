import { useResource } from '../hook/useResource';
import RequestFeedback from '../body/RequestFeedback';
import { fetchNotifications } from '../api/notifications';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';

const Notifications = () => {
  const { data: notifications, error, retry } = useResource(fetchNotifications);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 sm:px-8">
      <h2 className="text-3xl font-bold text-center my-8">Notifications</h2>
      <div className="mb-8">
        <RequestFeedback error={Boolean(error) && 'Could not load notifications.'} onRetry={retry}
          loading={!notifications && 'Loading notifications…'} empty={notifications?.length === 0 && 'No notifications available.'} />
        {notifications?.map(notification => (
            <div key={notification._id} className="flex flex-wrap items-baseline justify-between gap-2 border-b py-3 dark:border-gray-700">
              <Link to={notification.url} className="min-w-0 break-words text-blue-700 underline dark:text-blue-300">
                {notification.message}
              </Link>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
};

export default Notifications;
