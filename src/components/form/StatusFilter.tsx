import { postStatuses, type PostStatus } from '../../domain';
import React from 'react';

const StatusFilter = ({ value, onChange }: { value: PostStatus[]; onChange: (statuses: PostStatus[]) => void }) => (
  <details className="relative">
    <summary className="cursor-pointer rounded bg-blue-700 px-3 py-2 text-sm text-white">
      Status: {value.length ? value.join(', ') : 'All'}
    </summary>
    <fieldset className="absolute right-0 z-20 mt-2 min-w-[11rem] space-y-2 rounded border bg-white p-3 shadow dark:bg-gray-800">
      <legend className="sr-only">Post status</legend>
      {postStatuses.map(status => (
        <label key={status} className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={value.includes(status)} onChange={event => {
            onChange(event.target.checked ? [...value, status] : value.filter(item => item !== status));
          }} />
          {status}
        </label>
      ))}
      <button type="button" className="text-sm underline disabled:opacity-50" disabled={!value.length} onClick={() => onChange([])}>
        Clear status filter
      </button>
    </fieldset>
  </details>
);

export default StatusFilter;
