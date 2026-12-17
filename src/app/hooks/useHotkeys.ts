import { useEffect, useRef } from 'react';
import { resolveHotkey, type HotkeyAction } from '@utils/hotkeys';

type HotkeyHandlers = Record<HotkeyAction, () => void>;

/**
 * Global keyboard shortcuts. The handlers are read through a ref so the
 * listener is attached once, however often the callbacks change identity.
 */
function useHotkeys(
  handlers: HotkeyHandlers,
  onUsed?: (action: HotkeyAction) => void
) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  const onUsedRef = useRef(onUsed);
  onUsedRef.current = onUsed;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const action = resolveHotkey(event);
      if (!action) return;

      // Space would otherwise scroll the page and re-trigger a focused
      // button; the arrows would scroll too.
      event.preventDefault();
      handlersRef.current[action]();
      if (!event.repeat) onUsedRef.current?.(action);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}

export default useHotkeys;
