import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { useState } from 'react';
import Select from 'react-select';
import { minimumTagLength, rankTaxonomy, taxonomyKey as key, taxonomyName, taxonomySearchKey } from '../form/taxonomy';

type Tag = { name: string; publicPostCount?: number; isActive?: boolean };
type Props = {
    options: Tag[];
    selected: Tag[];
    input: string;
    onInput: (value: string) => void;
    onChange: (tags: Tag[]) => void;
    disabled: boolean;
};

const tagLength = (name: string) => Array.from(taxonomyName(name)).length;
export const tagLimit = 10;
const validTag = (name: string) => tagLength(name) >= minimumTagLength && tagLength(name) <= 40;

export default function PostTagPicker({ options, selected, input, onInput, onChange, disabled }: Props) {
    const [open, setOpen] = useState(false);
    const [lastSearch, setLastSearch] = useState('');
    const [navigated, setNavigated] = useState(false);
    const query = key(input);
    const search = query || lastSearch;
    const showMatches = Array.from(search).length >= minimumTagLength;
    const names = new Set(selected.map(tag => key(tag.name)));
    const canAdd = validTag(input) && !names.has(query) && names.size < tagLimit;
    const exact = options.find(tag => key(tag.name) === query);
    const accentMatches = query ? options.filter(tag => taxonomySearchKey(tag.name) === taxonomySearchKey(query)) : [];
    const suggestions = showMatches ? rankTaxonomy([
        ...selected,
        ...options.filter(tag => !names.has(key(tag.name))),
    ], search) : [];
    const topMatch = suggestions[0];
    const top = topMatch?.name ?? '';
    const prefix = top.slice(0, input.length);
    const suggestion = open && !navigated && query && input === taxonomyName(input) && key(prefix) === query
        ? top.slice(input.length) : '';
    const add = () => {
        if (!canAdd) return;
        onChange([...selected, exact ?? { name: taxonomyName(input) }]);
        setLastSearch('');
        onInput('');
    };

    return (
        <div className="text-gray-900 dark:text-gray-100">
            <div className="flex items-start gap-2">
                <Select<Tag, true>
                    inputId="newTag"
                    isMulti unstyled isClearable={false} isDisabled={disabled}
                    className="min-w-0 flex-1"
                    value={selected}
                    inputValue={input}
                    getOptionLabel={tag => tag.name}
                    getOptionValue={tag => key(tag.name)}
                    options={suggestions}
                    styles={{ input: base => ({
                        ...base,
                        // react-select adds a trailing space to its hidden input sizer.
                        ...(suggestion && { '&::after': { content: 'attr(data-value)' } }),
                        '&::before': {
                            content: JSON.stringify(suggestion),
                            gridArea: '1 / 3',
                            justifySelf: 'start',
                            alignSelf: 'center',
                            whiteSpace: 'pre',
                            backgroundColor: '#1d4ed8',
                            color: '#fff',
                            pointerEvents: 'none',
                        },
                    }) }}
                    filterOption={null}
                    isOptionDisabled={tag => !names.has(key(tag.name)) && names.size >= tagLimit}
                    hideSelectedOptions={false}
                    closeMenuOnSelect={false}
                    blurInputOnSelect={false}
                    tabSelectsValue={false}
                    backspaceRemovesValue={false}
                    menuIsOpen={open && showMatches}
                    onMenuOpen={() => setOpen(true)}
                    onFocus={() => setOpen(true)}
                    menuPlacement="auto"
                    onMenuClose={() => { setNavigated(false); setOpen(false); setLastSearch(''); }}
                    onInputChange={(text, action) => {
                        if (action.action === 'input-change') {
                            setNavigated(false);
                            setLastSearch('');
                            setOpen(true);
                            onInput(text);
                        }
                    }}
                    onChange={(tags, action) => {
                        setNavigated(false);
                        onChange([...tags]);
                        if (action.action === 'select-option' || action.action === 'deselect-option') {
                            setLastSearch(search);
                            onInput('');
                        }
                    }}
                    onKeyDown={event => {
                        if (event.nativeEvent.isComposing) return;
                        if (event.key === ' ' && !query) event.preventDefault();
                        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                            setNavigated(true);
                        }
                        if (event.key !== 'Enter') return;
                        // Let react-select toggle the focused row even after a selection clears the input.
                        const choosing = open && showMatches && suggestions.length && navigated;
                        if (choosing) return;
                        event.preventDefault();
                        if (!query) return;
                        if (exact) {
                            add();
                            return;
                        }
                        if (accentMatches.length > 1) return;
                        const match = accentMatches[0] ?? (suggestion ? topMatch : undefined);
                        if (match) {
                            if (names.has(key(match.name)) || names.size >= tagLimit) return;
                            onChange([...selected, match]);
                            onInput('');
                            setLastSearch(search);
                        } else add();
                    }}
                    placeholder="Find or add a tag"
                    noOptionsMessage={() => 'No matches. Press Enter or use Add Tag to create a tag.'}
                    formatOptionLabel={(tag, meta) => meta.context === 'value' ? '#' + tag.name + (tag.isActive === false ? ' (disabled)' : '') : (
                        <span className="flex items-center gap-2">
                            <span aria-hidden="true" className={`grid size-4 shrink-0 place-items-center rounded border text-xs ${names.has(key(tag.name)) ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-400'}`}>
                                {names.has(key(tag.name)) && '\u2713'}
                            </span>
                            {tag.name}
                        </span>
                    )}
                    components={{ DropdownIndicator: null, IndicatorSeparator: null }}
                    classNames={{
                        control: state => 'min-h-11 rounded-lg border bg-white p-1.5 dark:bg-gray-800 ' +
                            (state.isFocused ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-300 dark:border-gray-600'),
                        valueContainer: () => 'gap-1.5',
                        input: () => 'max-w-full overflow-hidden px-1',
                        placeholder: () => 'px-1 text-gray-500 dark:text-gray-400',
                        multiValue: () => 'max-w-full items-center rounded-full border border-blue-200 bg-blue-50 pl-2 pr-1 text-sm text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100',
                        multiValueRemove: () => 'ml-1 cursor-pointer rounded-full p-1 hover:bg-red-100 hover:text-red-800 dark:hover:bg-red-950 dark:hover:text-red-200',
                        menu: () => 'my-1 overflow-hidden rounded-lg border border-gray-300 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800',
                        option: state => 'break-all px-3 py-2 ' + (state.isFocused ? 'bg-blue-100 ring-2 ring-inset ring-blue-500 dark:bg-gray-700' : ''),
                        noOptionsMessage: () => 'p-2 text-sm',
                    }}
                />
                <button type="button" disabled={!canAdd || disabled} onClick={add}
                    className="min-h-11 rounded-lg bg-blue-700 px-3 text-white hover:bg-blue-600 disabled:opacity-60">
                    <FontAwesomeIcon icon={faPlus} className="mr-1.5" /> Add Tag
                </button>
            </div>
            <div className="mt-1 flex flex-wrap justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
                <span aria-live="polite">{names.size}/{tagLimit} tags. Use 2–40 characters per tag.
                </span>
                {query && names.has(query) ? <span role="status">Tag already selected.</span>
                    : query && tagLength(input) < minimumTagLength ? <span role="status">Enter at least 2 characters.</span>
                    : query && tagLength(input) > 40 ? <span role="status">Tag names must be 40 characters or fewer.</span>
                    : names.size >= tagLimit && <span role="status">Tag limit reached. Remove a tag to add another.</span>}
                {selected.length > 0 && <button type="button" disabled={disabled} className="underline" onClick={() => {
                    onChange([]);
                    onInput('');
                    setLastSearch('');
                }}>Clear tags</button>}
            </div>
        </div>
    );
}
