import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const popoverOpened = 'technews:popover-opened';

export default function usePopover() {
    const [isOpen, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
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

    useLayoutEffect(() => {
        const content = panel.current;
        const button = trigger.current;
        if (!isOpen || !content || !button) return;

        function alignPanel() {
            if (!content) return;
            content.style.translate = '';
            const { left, right } = content.getBoundingClientRect();
            const viewportRight = document.documentElement.clientWidth - 8;
            const offset = Math.max(8 - left, Math.min(0, viewportRight - right));
            if (offset) content.style.translate = `${offset}px`;
        }

        alignPanel();
        const size = new ResizeObserver(alignPanel);
        size.observe(content);
        size.observe(button);
        window.addEventListener('resize', alignPanel);
        return () => {
            size.disconnect();
            window.removeEventListener('resize', alignPanel);
        };
    }, [isOpen]);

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
            if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
            // Pointer interaction with non-focusable panel content can leave focus on the body.
            if (event.target !== document.body && !isInside(event)) return;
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
