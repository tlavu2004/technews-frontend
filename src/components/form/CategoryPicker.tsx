import { useRef, useState } from 'react';
import Select, { type SelectInstance } from 'react-select';
import type { Taxonomy } from '../../domain';
import { rankTaxonomy } from './taxonomy';

export default function CategoryPicker({ options, value, onChange, disabled }: {
    options: Taxonomy[]; value: Taxonomy | undefined; onChange: (id: string) => void; disabled: boolean;
}) {
    const [query, setQuery] = useState('');
    const picker = useRef<SelectInstance<Taxonomy>>(null);
    return (
        <div className='flex min-w-0 flex-wrap items-start gap-2'>
            <Select<Taxonomy> ref={picker} className='min-w-0 flex-1' unstyled inputId="category" aria-required="true"
                options={rankTaxonomy(options, query)} filterOption={null}
                value={value ?? null} onChange={choice => onChange(choice?._id ?? '')} onInputChange={setQuery}
                isDisabled={disabled} tabSelectsValue={false}
                getOptionLabel={item => item.name} getOptionValue={item => item._id}
                placeholder="Select category..." noOptionsMessage={() => options.length ? 'No matching categories.' : 'No categories available.'}
                classNames={{
                    control: state => 'min-h-11 rounded-lg border px-3 bg-white dark:bg-gray-800 ' +
                        (state.isFocused ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-300 dark:border-gray-600'),
                    menu: () => 'z-20 my-1 rounded-lg border border-gray-300 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800',
                    option: state => 'break-words px-3 py-2 ' + (state.isFocused ? 'bg-blue-100 dark:bg-gray-700' : ''),
                    noOptionsMessage: () => 'p-2 text-sm',
                    singleValue: () => 'break-words',
                    placeholder: () => 'text-gray-500 dark:text-gray-300',
                }} />
            {value && <button type="button" disabled={disabled}
                className="min-h-11 rounded-lg border border-gray-300 px-3 text-sm font-medium hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 dark:border-gray-600 dark:hover:bg-gray-700"
                onClick={() => {
                    setQuery('');
                    onChange('');
                    picker.current?.focus();
                }}>Clear category</button>}
        </div>
    );
}
