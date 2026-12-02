import type { User, PostStatus } from '../../domain';
import { errorMessage, readMessage } from '../api/response';
import { getSessionUser } from '../api/session';
import { apiFetch } from '../api/client';
import React, { useState, useEffect } from 'react';
import ListContentCard from '../body/listcontentcard';
import StatusFilter from '../form/StatusFilter';
import { API_ENDPOINTS } from '../../config';
import { showSuccessAlert, showDeniedAlert } from '../../utils/alert';

const MyPost = () => {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedPosts, setSelectedPosts] = useState<string[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // Thêm state để trigger re-fetch
  const [statusFilter, setStatusFilter] = useState<PostStatus[]>([]); // Thêm state để lưu trữ bộ lọc trạng thái

  useEffect(() => {
    const userData = getSessionUser();
    setUser(userData);
  }, []);

  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    setSelectedPosts([]); // Clear selected posts when toggling mode
  };

  const handlePostSelect = (postId: string) => {
    setSelectedPosts((prevSelected) =>
      prevSelected.includes(postId)
        ? prevSelected.filter((id) => id !== postId)
        : [...prevSelected, postId]
    );
  };

  const deletePosts = async (postIds: string[], title?: string) => {
    if (deleting || postIds.length === 0) return;
    const message = title ? `Delete “${title}”?` : `Delete ${postIds.length} selected post(s)?`;
    if (!window.confirm(message)) return;
    setDeleting(true);
    try {
      const response = await apiFetch(`${API_ENDPOINTS.POSTS}`, {
        method: 'DELETE',
        session: true,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ postIds })
      });

      const result = await readMessage(response);
      if (result.success) {
        console.log('Posts deleted successfully');
        showSuccessAlert('Success', 'Posts deleted successfully');
        // Refresh the list of posts
        setSelectedPosts([]);
        setRefreshKey(prevKey => prevKey + 1); // Trigger re-fetch
      } else {
        console.error('Error deleting posts:', result.message);
        showDeniedAlert('Error', result.message || 'Error deleting posts');
      }
    } catch (error) {
      console.error('Error deleting posts:', error);
      showDeniedAlert('Error', errorMessage(error, 'Error deleting posts'));
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusFilterChange = (newStatusFilter: PostStatus[]) => {
    setStatusFilter(newStatusFilter);
    setSelectedPosts([]);
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <div className='flex flex-col w-full p-4'>
      <header className='flex flex-wrap items-center justify-between gap-3 mb-4'>
        <h1 className='text-2xl font-bold'>My Posts</h1>
        <div className='flex flex-wrap items-center gap-2'>
          <StatusFilter value={statusFilter} onChange={handleStatusFilterChange} />
          {selectionMode && selectedPosts.length > 0 && (
            <button
              onClick={() => deletePosts(selectedPosts)}
              disabled={deleting}
              className='bg-red-700 text-white px-4 py-2 rounded mr-4'
            >
              Delete Selected ({selectedPosts.length})
            </button>
          )}
          <button
            onClick={toggleSelectionMode}
            disabled={deleting}
            className='bg-blue-700 text-white px-4 py-2 rounded'
          >
            {selectionMode ? 'Exit Selection Mode' : 'Enter Selection Mode'}
          </button>
        </div>
      </header>
      <ListContentCard
        reloadVersion={refreshKey}
        width='w-full'
        selectionMode={selectionMode}
        onPostSelect={handlePostSelect}
        onDelete={(id, title) => deletePosts([id], title)}
        selectedPosts={selectedPosts}
        authorId={user._id} // Truyền authorId của người dùng đang đăng nhập
        isEditable={true} // Thêm prop để xác định có thể chỉnh sửa bài viết
        status={statusFilter.length === 0 ? null : statusFilter} // Lọc theo status
        showStatus={true} // Hiển thị status của bài viết
      />
    </div>
  );
};

export default MyPost;
