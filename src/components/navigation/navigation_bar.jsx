import { NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export default function NavigationBar({ items, id, label, className, onNavigate }) {
    return (
        <nav id={id} aria-label={label} className={className}>
            <ul className='space-y-1'>
                {items.map(({ tag, icon, to }) => (
                    <li key={to}>
                        <NavLink to={to} end onClick={onNavigate} className={({ isActive }) =>
                            `flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-blue-100 font-semibold text-blue-900 dark:bg-blue-950 dark:text-blue-100' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`
                        }>
                            {icon && <FontAwesomeIcon icon={icon} aria-hidden='true' />}
                            {tag}
                        </NavLink>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
