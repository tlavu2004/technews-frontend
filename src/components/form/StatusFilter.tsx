import { faCheck, faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { postStatuses, type PostStatus } from '../../domain';
import usePopover from '../hook/usePopover';

type Props = {
  value: PostStatus[];
  onChange: (statuses: PostStatus[]) => void;
  paused?: boolean;
};

const StatusFilter = ({ value, onChange, paused = false }: Props) => {
  const popover = usePopover();
  const expanded = popover.isOpen && !paused;
  const summary = paused || !value.length ? 'All' : value.length === 1 ? value[0] : value.length + ' selected';

  return (
    <div className="relative">
      <button type="button" ref={popover.trigger} onClick={popover.toggle} disabled={paused}
        aria-expanded={expanded} aria-controls={expanded ? popover.panelId : undefined}
        title={paused ? 'Hidden only shows posts of every status.' : value.length ? value.join(', ') : undefined}
        className="flex h-10 w-40 items-center justify-between gap-2 rounded-lg border border-blue-700 bg-blue-700 px-3 text-sm font-medium text-white enabled:cursor-pointer enabled:hover:bg-blue-800 disabled:cursor-not-allowed disabled:border-gray-300 disabled:bg-gray-100 disabled:text-gray-600 dark:disabled:border-gray-600 dark:disabled:bg-gray-800 dark:disabled:text-gray-300">
        <span className="grid text-left leading-tight">
          <span className="text-xs">Status:</span>
          <span>{summary}</span>
        </span>
        <FontAwesomeIcon icon={faChevronDown} aria-hidden="true" className={expanded ? 'shrink-0 rotate-180' : 'shrink-0'} />
      </button>
      {expanded && (
        <div ref={popover.panel} id={popover.panelId}
          className="absolute right-0 z-20 mt-2 max-h-[65dvh] w-56 overflow-auto rounded-xl border border-gray-200 bg-white p-2 shadow-lg dark:border-gray-600 dark:bg-gray-800">
          <fieldset className="space-y-1">
            <legend className="mb-1 px-2 pt-1 text-xs font-semibold text-gray-600 dark:text-gray-300">Post status</legend>
            {postStatuses.map(status => (
              <label key={status} htmlFor={popover.panelId + status} className="relative flex focus-within:ring-2 focus-within:ring-blue-500 min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm font-medium hover:bg-gray-100 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-800 dark:hover:bg-gray-700 dark:has-[:checked]:bg-blue-950 dark:has-[:checked]:text-blue-200">
                <input id={popover.panelId + status} type="checkbox" className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0" checked={value.includes(status)} onChange={event => {
                  onChange(event.target.checked ? [...value, status] : value.filter(item => item !== status));
                }} />
                <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded border border-gray-400 text-transparent peer-checked:border-blue-700 peer-checked:bg-blue-700 peer-checked:text-white">
                  <FontAwesomeIcon icon={faCheck} className="text-[10px]" />
                </span>
                <span>{status}</span>
              </label>
            ))}
          </fieldset>
          <div className="mt-2 border-t border-gray-200 pt-1 dark:border-gray-600">
            <button type="button" className="min-h-9 w-full rounded-lg px-2 text-left text-sm text-blue-800 hover:bg-gray-100 aria-disabled:opacity-50 dark:text-blue-200 dark:hover:bg-gray-700"
              aria-disabled={!value.length} onClick={() => { if (value.length) onChange([]); }}>
              Clear status filter
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StatusFilter;
