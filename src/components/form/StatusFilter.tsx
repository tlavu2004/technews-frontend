import { postStatuses, type PostStatus } from '../../domain';
import usePopover from '../hook/usePopover';

const StatusFilter = ({ value, onChange }: { value: PostStatus[]; onChange: (statuses: PostStatus[]) => void }) => {
  const popover = usePopover();
  return (
    <div className="relative">
      <button type="button" ref={popover.trigger} onClick={popover.toggle} aria-expanded={popover.isOpen}
        aria-controls={popover.isOpen ? popover.panelId : undefined}
        className="cursor-pointer rounded bg-blue-700 px-3 py-2 text-sm text-white">
        Status: {value.length ? value.join(', ') : 'All'}
      </button>
      {popover.isOpen && (
        <div ref={popover.panel} id={popover.panelId}
          className="absolute right-0 z-20 mt-2 max-h-[65dvh] w-44 overflow-auto rounded border bg-white p-3 shadow dark:bg-gray-800">
          <fieldset className="space-y-2">
            <legend className="sr-only">Post status</legend>
            {postStatuses.map(status => (
              <label key={status} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="cursor-pointer" checked={value.includes(status)} onChange={event => {
                  onChange(event.target.checked ? [...value, status] : value.filter(item => item !== status));
                }} />
                {status}
              </label>
            ))}
            <button type="button" className="text-sm underline aria-disabled:opacity-50" aria-disabled={!value.length}
              onClick={() => { if (value.length) onChange([]); }}>
              Clear status filter
            </button>
          </fieldset>
        </div>
      )}
    </div>
  );
};

export default StatusFilter;
