import { useContext, useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faDesktop, faMoon, faSun } from '@fortawesome/free-solid-svg-icons';
import { ThemeContext, themes } from '../../theme';

const icons = { system: faDesktop, light: faSun, dark: faMoon };
const choices = Object.keys(themes) as (keyof typeof themes)[];

export default function ThemePicker() {
    const { theme, choose } = useContext(ThemeContext);
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const options = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        options.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
        function outside(event: PointerEvent) {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        }
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, [open]);

    function close() {
        setOpen(false);
        trigger.current?.focus();
    }

    return <div ref={root} className="relative"
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
        onKeyDown={event => {
            if (event.key === 'Escape' && open) { event.stopPropagation(); close(); }
            if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
            event.preventDefault();
            if (!open) return setOpen(true);
            const items = Array.from(options.current?.querySelectorAll('button') ?? []);
            const index = items.indexOf(document.activeElement as HTMLButtonElement);
            items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
        }}>
        <button ref={trigger} type="button" aria-label={`Theme: ${themes[theme]}`} title={`Theme: ${themes[theme]}`}
            aria-expanded={open} onClick={() => setOpen(!open)}
            className="grid size-10 place-items-center rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700">
            <FontAwesomeIcon icon={icons[theme]} />
        </button>
        {open && <div ref={options} role="group" aria-label="Theme"
            className="absolute -right-12 top-full z-50 mt-2 w-40 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg sm:right-0 dark:border-gray-700 dark:bg-gray-800">
            {choices.map(value => <button key={value} type="button" aria-pressed={theme === value}
                onClick={() => { choose(value); close(); }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-gray-100 aria-pressed:bg-blue-50 aria-pressed:text-blue-800 dark:hover:bg-gray-700 dark:aria-pressed:bg-blue-950 dark:aria-pressed:text-blue-200">
                <FontAwesomeIcon icon={icons[value]} fixedWidth />{themes[value]}
                {theme === value && <FontAwesomeIcon className="ml-auto" icon={faCheck} />}
            </button>)}
        </div>}
    </div>;
}
