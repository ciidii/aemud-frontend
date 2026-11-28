import {inject, Injectable} from '@angular/core';
import {ToastService} from './toast.service';

/**
 * @deprecated Utiliser directement `ToastService` (basé sur ngx-sonner).
 * Conservé uniquement comme façade de compatibilité sans dépendance à ngx-toastr.
 */
@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly toastService = inject(ToastService);

  showSuccess(message: string, title?: string): void {
    this.toastService.success(title ? `${title} — ${message}` : message);
  }

  showError(message: string, title?: string): void {
    this.toastService.error(title || message, {
      ...(title ? { description: message } : {}),
    });
  }

  showInfo(message: string, title?: string): void {
    this.toastService.info(title || message, {
      ...(title ? { description: message } : {}),
    });
  }

  showWarning(message: string, title?: string): void {
    this.toastService.warning(title || message, {
      ...(title ? { description: message } : {}),
    });
  }
}
