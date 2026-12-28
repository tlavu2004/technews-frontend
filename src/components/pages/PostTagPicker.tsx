import { useState } from 'react';
import Select from 'react-select';

type Tag = { name: string };
type Props = {
    options: Tag[];
    selected: Tag[];
    input: string;
    onInput: (value: string) => void;
    onChange: (tags: Tag[]) => void;
    disabled: boolean;
};

const key = (name: string) => name.trim().normalize('NFC').toLowerCase();
export const validTag = (name: string) => Array.from(key(name)).length >= 2;

export default function PostTagPicker({ options, selected, input, onInput, onChange, disabled }: Props) {
    const [open, setOpen] = useState(false);
    const [lastSearch, setLastSearch] = useState('');
    const [navigated, setNavigated] = useState(false);
    const query = key(input);
    const search = query || lastSearch;
    const showMatches = Array.from(search).length >= 3;
    const names = new Set(selected.map(tag => key(tag.name)));
    const canAdd = validTag(input) && !names.has(query);
    const exact = options.find(tag => key(tag.name) === query);
    const rank = (tag: Tag) => key(tag.name) === search ? 0 : key(tag.name).startsWith(search) ? 1 : 2;
    const matches = showMatches ? options
        .filter(tag => !names.has(key(tag.name)) && key(tag.name).includes(search))
        .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)) : [];
    const checked = selected.filter(tag => key(tag.name).includes(search));
    const suggestion = open && !navigated && !checked.length && query && input === input.trim() && key(matches[0]?.name ?? '').startsWith(query)
        ? matches[0].name.slice(input.length) : '';
    const add = () => {
        if (!canAdd) return;
        onChange([...selected, exact ?? { name: input.trim() }]);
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
                    options={[...checked, ...matches]}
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
                        const choosing = open && showMatches && (checked.length || matches.length) && navigated;
                        if (choosing) return;
                        if (!open || !query || checked.length || !matches.length) {
                            event.preventDefault();
                            add();
                        }
                    }}
                    placeholder="Find or add a tag"
                    noOptionsMessage={() => 'No matches. Press Enter to add this tag.'}
                    formatOptionLabel={(tag, meta) => meta.context === 'value' ? '#' + tag.name : (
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
                        option: state => 'break-all px-3 py-2 ' + (state.isFocused ? 'bg-blue-100 dark:bg-gray-700' : ''),
                        noOptionsMessage: () => 'p-2 text-sm',
                    }}
                />
                <button type="button" disabled={!canAdd || disabled} onClick={add}
                    className="min-h-11 rounded-lg bg-blue-700 px-3 text-white hover:bg-blue-600 disabled:opacity-60">
                    Add Tag
                </button>
            </div>
            <div className="mt-1 flex flex-wrap justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
                <span>Minimum 2 characters. Suggestions start at 3.</span>
                {selected.length > 0 && <button type="button" disabled={disabled} className="underline" onClick={() => {
                    onChange([]);
                    onInput('');
                    setLastSearch('');
                }}>Clear tags</button>}
            </div>
        </div>
    );
}
