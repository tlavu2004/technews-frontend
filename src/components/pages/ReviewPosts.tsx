import type { PostStatus } from '../../domain';
import { useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { PostFilters } from '../hook/useFetchPosts';
import { getSessionUser } from '../api/session';
import ListContentCard from '../body/listcontentcard';
import StatusFilter from '../form/StatusFilter';

type Selection = { statusFilter: PostStatus[]; hiddenOnly: boolean; filters?: PostFilters };

// Keep only filter choices for recent history entries. A reload starts a new queue.
const selections = new Map<string, Selection>();

const ReviewPosts = () => {
  const { key, state } = useLocation();
  const userId = getSessionUser()?._id;
  const entry = userId + ':' + key;
  const source = userId + ':' + state?.reviewKey;
  return <ReviewQueue key={entry} entry={entry} initial={selections.get(entry) ?? selections.get(source)} />;
};

function ReviewQueue({ entry, initial }: { entry: string; initial?: Selection }) {
  const [statusFilter, setStatusFilter] = useState<PostStatus[]>(initial?.statusFilter ?? ['PENDING']);
  const [hiddenOnly, setHiddenOnly] = useState(initial?.hiddenOnly ?? false);
  const [filters, setFilters] = useState(initial?.filters);

  useLayoutEffect(() => {
    selections.delete(entry);
    selections.set(entry, { statusFilter, hiddenOnly, filters });
    if (selections.size > 30) selections.delete(selections.keys().next().value!);
  }, [entry, statusFilter, hiddenOnly, filters]);

  return (
    <div className='flex flex-col w-full p-4'>
      <header className='flex flex-wrap items-center justify-between gap-3 mb-4'>
        <h1 className='text-2xl font-bold'>Review Posts</h1>
        <div className='flex flex-wrap items-center gap-3'>
          <label className='flex items-center gap-2'>
            <input type='checkbox' checked={hiddenOnly} onChange={event => setHiddenOnly(event.target.checked)} />
            Hidden only
          </label>
          {!hiddenOnly && <StatusFilter value={statusFilter} onChange={setStatusFilter} />}
        </div>
      </header>
      <ListContentCard
        width='w-full'
        status={hiddenOnly || statusFilter.length === 0 ? null : statusFilter}
        hiddenOnly={hiddenOnly}
        showStatus={true} // Hiển thị status của bài viết
        reviewMode={true}
        initialFilters={filters}
        onFiltersChange={setFilters}
      />
    </div>
  );
};

export default ReviewPosts;
