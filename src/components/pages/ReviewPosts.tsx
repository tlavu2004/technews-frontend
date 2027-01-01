import { postStatuses, type PostStatus } from '../../domain';
import { useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { isPostFilters, type PostFilters } from '../hook/useFetchPosts';
import { getSessionUser } from '../api/session';
import ListContentCard from '../body/listcontentcard';
import StatusFilter from '../form/StatusFilter';

type Selection = { statusFilter: PostStatus[]; hiddenOnly: boolean; filters?: PostFilters };

const storageKey = 'technews.review-posts.selections';
const selectionLimit = 30;

function readSelections(): Map<string, Selection> {
  const entries = new Map<string, Selection>();
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if (!Array.isArray(saved)) return entries;
    for (const pair of saved.slice(-selectionLimit)) {
      if (!Array.isArray(pair) || typeof pair[0] !== 'string') continue;
      const [key, selection] = pair as [string, Partial<Selection> | null];
      if (typeof selection?.hiddenOnly !== 'boolean' || !Array.isArray(selection.statusFilter) ||
          !selection.statusFilter.every(status => postStatuses.includes(status))) continue;
      entries.set(key, {
        hiddenOnly: selection.hiddenOnly,
        statusFilter: selection.statusFilter,
        filters: isPostFilters(selection.filters) ? selection.filters : undefined,
      });
    }
  } catch {
    // The current tab can still remember selections in memory.
  }
  return entries;
}

// Keep recent choices per account and history entry through Back, Forward and reload.
const selections = readSelections();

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
    if (selections.size > selectionLimit) {
      const oldest = selections.keys().next().value;
      if (oldest !== undefined) selections.delete(oldest);
    }
    try {
      sessionStorage.setItem(storageKey, JSON.stringify([...selections]));
    } catch {
      // The in-memory selections still support history navigation.
    }
  }, [entry, statusFilter, hiddenOnly, filters]);

  return (
    <div className='flex flex-col w-full p-4'>
      <header className='flex flex-wrap items-center justify-between gap-3 mb-4'>
        <h1 className='text-2xl font-bold'>Review Posts</h1>
        <div className='flex flex-wrap items-center gap-3'>
          <label className='flex cursor-pointer items-center gap-2'>
            <input type='checkbox' className='cursor-pointer' checked={hiddenOnly} onChange={event => setHiddenOnly(event.target.checked)} />
            Hidden only
          </label>
          <StatusFilter value={statusFilter} onChange={setStatusFilter} paused={hiddenOnly} />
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
