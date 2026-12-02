import React, { useState, useEffect } from 'react';
import { fetchNotifications } from '../api/notifications';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';

const Notifications = () => {
  const [notifications, setNotifications] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetchNotifications(controller.signal)
      .then(items => { if (!controller.signal.aborted) setNotifications(items); })
      .catch(() => { if (!controller.signal.aborted) setError('Could not load notifications.'); });
    return () => controller.abort();
  }, []);

  if (error) return <p role="alert">{error}</p>;
  if (!notifications) return <p role="status">Loading notifications…</p>;

  return (
    <div className="ml-[15.8%] min-h-screen w-[84.2%] bg-white dark:bg-inherit">
      <h2 className="text-3xl font-bold text-center my-8">Notifications</h2>
      <div className="mb-8">
        {notifications.length === 0 ? (
          <div className="text-center text-gray-500">No notifications available.</div>
        ) : (
          notifications.map(notification => (
            <div key={notification._id} className="flex justify-between items-center border-b py-2">
              <Link to={notification.url} className="text-blue-500 hover:underline">
                {notification.message}
              </Link>
              <span className="text-gray-500 text-sm">
                {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;