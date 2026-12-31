import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const popoverOpened = 'technews:popover-opened';

export default function usePopover<T extends HTMLElement = HTMLButtonElement>() {
    const [isOpen, setOpen] = useState(false);
    const trigger = useRef<T>(null);
    const panel = useRef<HTMLDivElement>(null);
    const panelId = useId();
    const location = useLocation();

    function close(restoreFocus = false) {
        setOpen(false);
        const button = trigger.current;
        if (restoreFocus && button?.getClientRects().length) button.focus();
    }

    function open() {
        document.dispatchEvent(new CustomEvent(popoverOpened, { detail: panelId }));
        setOpen(true);
    }

    useEffect(() => {
        setOpen(false);
    }, [location]);

    useEffect(() => {
        if (!isOpen) return;
        const button = trigger.current;
        if (!button) return;

        function isInside(event: Event) {
            const path = event.composedPath();
            return (button && path.includes(button)) || Boolean(panel.current && path.includes(panel.current));
        }

        function dismissOutside(event: Event) {
            if (!isInside(event)) setOpen(false);
        }

        function dismissOnEscape(event: KeyboardEvent) {
            if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || !isInside(event)) return;
            event.preventDefault();
            setOpen(false);
            if (button?.getClientRects().length) button.focus();
        }

        function dismissForOtherPopover(event: Event) {
            if (event instanceof CustomEvent && event.detail !== panelId) setOpen(false);
        }

        const visibility = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) setOpen(false);
        });
        visibility.observe(button);

        document.addEventListener('pointerdown', dismissOutside, true);
        document.addEventListener('focusin', dismissOutside);
        document.addEventListener('keydown', dismissOnEscape);
        document.addEventListener(popoverOpened, dismissForOtherPopover);
        return () => {
            visibility.disconnect();
            document.removeEventListener('pointerdown', dismissOutside, true);
            document.removeEventListener('focusin', dismissOutside);
            document.removeEventListener('keydown', dismissOnEscape);
            document.removeEventListener(popoverOpened, dismissForOtherPopover);
        };
    }, [isOpen, panelId]);

    return { isOpen, trigger, panel, panelId, open, close, toggle: () => isOpen ? close(true) : open() };
}
