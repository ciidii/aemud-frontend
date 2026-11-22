import { ComponentType } from '@angular/cdk/portal';
import { Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { inject, Injectable } from '@angular/core';

export type UiDialogSize = 'sm' | 'md' | 'lg';

export interface UiDialogOptions<D = unknown> {
  data?: D;
  size?: UiDialogSize;
  disableClose?: boolean;
  ariaLabel?: string;
}

/**
 * Wrapper around `@angular/cdk/dialog` providing responsive Bottom Sheet (mobile)
 * and centered modal (desktop) presentation.
 */
@Injectable({ providedIn: 'root' })
export class UiDialogService {
  private readonly dialog = inject(Dialog);

  open<R = unknown, D = unknown, C = unknown>(
    component: ComponentType<C>,
    options: UiDialogOptions<D> = {}
  ): DialogRef<R, C> {
    const size = options.size ?? 'md';
    const config: DialogConfig<D, DialogRef<R, C>> = {
      data: options.data,
      disableClose: options.disableClose ?? false,
      ariaLabel: options.ariaLabel,
      hasBackdrop: true,
      backdropClass: 'aemud-dialog-backdrop',
      panelClass: ['aemud-dialog-panel', `aemud-dialog-panel--${size}`],
      autoFocus: 'first-tabbable',
      restoreFocus: true,
    };

    return this.dialog.open<R, D, C>(component, config);
  }
}
