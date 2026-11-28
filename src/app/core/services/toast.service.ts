import { Injectable } from '@angular/core';
import { ExternalToast, toast } from 'ngx-sonner';

/**
 * Unified toast notification facade backed by `ngx-sonner`.
 * Progressive replacement for legacy `ToastrService`.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  success(message: string, options?: ExternalToast): string | number {
    return toast.success(message, options);
  }

  info(message: string, options?: ExternalToast): string | number {
    return toast.info(message, options);
  }

  warning(message: string, options?: ExternalToast): string | number {
    return toast.warning(message, options);
  }

  error(message: string, options?: ExternalToast): string | number {
    return toast.error(message, options);
  }

  loading(message: string, options?: ExternalToast): string | number {
    return toast.loading(message, options);
  }

  dismiss(id?: number | string): void {
    toast.dismiss(id);
  }
}
