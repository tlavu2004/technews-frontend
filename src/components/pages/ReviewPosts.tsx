import type { PostStatus } from '../../domain';
import React, { useState } from 'react';
import ListContentCard from '../body/listcontentcard';
import StatusFilter from '../form/StatusFilter';

const ReviewPosts = () => {
  const [statusFilter, setStatusFilter] = useState<PostStatus[]>(['PENDING']); // Default to PENDING status

  const handleStatusFilterChange = (newStatusFilter: PostStatus[]) => {
    setStatusFilter(newStatusFilter);
  };

  return (
    <div className='flex flex-col w-full p-4'>
      <header className='flex flex-wrap items-center justify-between gap-3 mb-4'>
        <h1 className='text-2xl font-bold'>Review Posts</h1>
        <StatusFilter value={statusFilter} onChange={handleStatusFilterChange} />
      </header>
      <ListContentCard
        width='w-full'
        status={statusFilter.length === 0 ? null : statusFilter} // Lọc theo status
        showStatus={true} // Hiển thị status của bài viết
        reviewMode={true}
      />
    </div>
  );
};

export default ReviewPosts;
