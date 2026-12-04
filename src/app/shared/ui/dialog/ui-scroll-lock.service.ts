import {DestroyRef, effect, inject, Injectable} from '@angular/core';

/**
 * Reference-counted root scroll lock for stacked modal/drawer overlays.
 * Prevents background scrolling without prematurely unlocking when an inner dialog closes.
 */
@Injectable({providedIn: 'root'})
export class UiScrollLockService {
  private lockCount = 0;
  private previousOverflow: string | null = null;

  acquire(): void {
    if (typeof document === 'undefined') {
      return;
    }

    if (this.lockCount === 0) {
      this.previousOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
    }
    this.lockCount += 1;
  }

  release(): void {
    if (typeof document === 'undefined' || this.lockCount === 0) {
      return;
    }

    this.lockCount -= 1;
    if (this.lockCount === 0) {
      document.documentElement.style.overflow = this.previousOverflow ?? '';
      this.previousOverflow = null;
    }
  }
}

/**
 * Returns true if `dialogEl` is the topmost rendered `[role="dialog"]` in DOM order.
 */
export function isTopmostDialog(dialogEl: HTMLElement | null): boolean {
  if (!dialogEl || typeof document === 'undefined') {
    return false;
  }
  const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]');
  return dialogs.length > 0 && dialogs[dialogs.length - 1] === dialogEl;
}

/**
 * Wires shared scroll-lock, focus restoration, and topmost-Escape closing for modal/drawer hosts.
 * Must be invoked within an Angular injection context (e.g. a component field initializer or constructor).
 */
export function attachDialogLifecycle(options: {
  open: () => boolean;
  closable: () => boolean;
  dialogEl: () => HTMLElement | null;
  onClose: () => void;
}): (event: Event) => void {
  const scrollLock = inject(UiScrollLockService);
  const destroyRef = inject(DestroyRef);
  let hasLock = false;
  let previouslyFocused: HTMLElement | null = null;

  const restoreFocus = (): void => {
    const target = previouslyFocused;
    previouslyFocused = null;
    if (target?.isConnected) {
      queueMicrotask(() => {
        if (target.isConnected) {
          target.focus();
        }
      });
    }
  };

  effect(() => {
    if (options.open()) {
      if (!hasLock) {
        hasLock = true;
        previouslyFocused =
          typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        scrollLock.acquire();
      }
    } else if (hasLock) {
      hasLock = false;
      scrollLock.release();
      restoreFocus();
    }
  });

  destroyRef.onDestroy(() => {
    if (hasLock) {
      hasLock = false;
      scrollLock.release();
      restoreFocus();
    }
  });

  return (event: Event): void => {
    if (event.defaultPrevented || !options.open() || !options.closable()) {
      return;
    }
    if (typeof document !== 'undefined' && document.querySelector('.cdk-overlay-pane')) {
      return;
    }
    if (!isTopmostDialog(options.dialogEl())) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    options.onClose();
  };
}
