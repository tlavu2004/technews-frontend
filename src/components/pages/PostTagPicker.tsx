import CreatableSelect from 'react-select/creatable';

type Props = {
    options: { name: string }[];
    selected: { name: string }[];
    input: string;
    onInput: (value: string) => void;
    onAdd: (name: string) => void;
    disabled: boolean;
};

export default function PostTagPicker({ options, selected, input, onInput, onAdd, disabled }: Props) {
    const names = new Set(selected.map(tag => tag.name.toLowerCase()));
    const canAdd = !!input.trim() && !names.has(input.trim().toLowerCase());
    return (
        <div className="flex items-stretch text-gray-900 dark:text-gray-100"
            onKeyDown={event => {
                // Let the picker handle Enter first, then prevent implicit form submission.
                if (event.key !== 'Enter' || event.target !== event.currentTarget.querySelector('input') ||
                    event.nativeEvent.isComposing || event.defaultPrevented) return;
                event.preventDefault();
                if (canAdd) onAdd(input);
            }}>
            <CreatableSelect
                onKeyDown={event => {
                    if (!event.nativeEvent.isComposing && !input.trim() &&
                        (event.key === ' ' || event.key === 'Enter')) event.preventDefault();
                }}
                inputId="newTag"
                className="min-w-0 flex-1"
                unstyled
                isDisabled={disabled}
                value={null}
                inputValue={input}
                onInputChange={(text, action) => {
                    if (action.action === 'input-change') onInput(text);
                }}
                options={options.filter(tag => !names.has(tag.name.toLowerCase()))
                    .map(tag => ({ label: tag.name, value: tag.name }))}
                onChange={option => { if (option) onAdd(option.value); }}
                createOptionPosition="first"
                onCreateOption={onAdd}
                isValidNewOption={text => canAdd && !options.some(tag => tag.name.toLowerCase() === text.trim().toLowerCase())}
                formatCreateLabel={text => `Add “${text.trim()}”`}
                placeholder="Find or add a tag"
                noOptionsMessage={() => canAdd ? 'No matching tags' : input.trim() ? 'Tag already added' : 'Type to add a tag'}
                menuPlacement="auto"
                tabSelectsValue={false}
                classNames={{
                    control: state => `h-full rounded-l border bg-white px-2 dark:bg-gray-800 ${state.isFocused ? 'border-blue-500' : 'border-gray-300 dark:border-gray-600'}`,
                    placeholder: () => 'text-gray-500 dark:text-gray-400',
                    menu: () => 'my-1 overflow-hidden rounded-lg border border-gray-300 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800',
                    option: state => `break-all px-3 py-2 ${state.isFocused ? 'bg-blue-700 text-white' : ''}`,
                    noOptionsMessage: () => 'p-2',
                }}
            />
            <button type="button" disabled={!canAdd || disabled} onClick={() => onAdd(input)}
                className="shrink-0 rounded-r bg-blue-700 p-2 text-white hover:bg-blue-600 disabled:opacity-60">
                Add Tag
            </button>
        </div>
    );
}
