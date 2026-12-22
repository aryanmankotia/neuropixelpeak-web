/**
 * Progressive-enhancement wrapper for the Same-Document View Transitions API.
 * Falls back immediately on unsupported browsers or when reduced motion is preferred.
 */
export function withViewTransition(update) {
  if (
    typeof document === 'undefined' ||
    typeof document.startViewTransition !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    update();
    return;
  }

  try {
    document.startViewTransition(update);
  } catch {
    update();
  }
}
