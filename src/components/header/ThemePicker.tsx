import usePopover from '../hook/usePopover';
import { useContext, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faDesktop, faMoon, faSun } from '@fortawesome/free-solid-svg-icons';
import { ThemeContext, themes } from '../../theme';

const icons = { system: faDesktop, light: faSun, dark: faMoon };
const choices = Object.keys(themes) as (keyof typeof themes)[];

export default function ThemePicker() {
    const { theme, choose } = useContext(ThemeContext);
    const popover = usePopover();
    const { isOpen, panel } = popover;

    useEffect(() => {
        if (isOpen) panel.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
    }, [isOpen, panel]);

    return <div className="relative"
        onKeyDown={event => {
            if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
            event.preventDefault();
            if (!isOpen) return popover.open();
            const items = Array.from(panel.current?.querySelectorAll('button') ?? []);
            const index = items.indexOf(document.activeElement as HTMLButtonElement);
            items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
        }}>
        <button ref={popover.trigger} type="button" aria-label={`Theme: ${themes[theme]}`} title={`Theme: ${themes[theme]}`}
            aria-expanded={isOpen} aria-controls={isOpen ? popover.panelId : undefined} onClick={popover.toggle}
            className="grid size-10 place-items-center rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700">
            <FontAwesomeIcon icon={icons[theme]} />
        </button>
        {isOpen && <div ref={panel} id={popover.panelId} role="group" aria-label="Theme"
            className="absolute -right-12 top-full z-50 mt-2 w-40 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg sm:right-0 dark:border-gray-700 dark:bg-gray-800">
            {choices.map(value => <button key={value} type="button" aria-pressed={theme === value}
                onClick={() => { choose(value); popover.close(true); }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-gray-100 aria-pressed:bg-blue-50 aria-pressed:text-blue-800 dark:hover:bg-gray-700 dark:aria-pressed:bg-blue-950 dark:aria-pressed:text-blue-200">
                <FontAwesomeIcon icon={icons[value]} fixedWidth />{themes[value]}
                {theme === value && <FontAwesomeIcon className="ml-auto" icon={faCheck} />}
            </button>)}
        </div>}
    </div>;
}
