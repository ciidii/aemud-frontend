import {Injectable} from '@angular/core';
import {ExternalToast, toast} from 'ngx-sonner';
import {extractApiError, ParsedApiError} from '../utils/form-error.utils';

const DEFAULT_ERROR_DURATION_MS = 6000;
const VALIDATION_WARNING_TOAST_ID = 'aemud-form-validation-warning';

/**
 * Service de notifications toast centralisé (ngx-sonner).
 * Fournit des méthodes typées pour les retours utilisateur et l'extraction des erreurs API.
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
    return toast.error(message, {
      duration: DEFAULT_ERROR_DURATION_MS,
      ...options,
    });
  }

  /**
   * Extrait le message d'une erreur HTTP / ResponseVO et l'affiche dans un toast d'erreur.
   */
  fromApiError(
    error: unknown,
    fallbackMessage?: string,
    options?: ExternalToast
  ): ParsedApiError {
    const parsed = extractApiError(error, fallbackMessage);
    const description =
      parsed.fieldErrors.length > 1
        ? parsed.fieldErrors
            .slice(1, 4)
            .map((e) => e.message)
            .join(' • ')
        : undefined;

    this.error(parsed.message, {
      ...(description ? { description } : {}),
      ...options,
    });

    return parsed;
  }

  /**
   * Alerte uniforme et dédupliquée lorsqu'un formulaire contient des champs manquants ou invalides.
   */
  validationWarning(
    message = 'Veuillez remplir les champs obligatoires et corriger les erreurs indiquées.',
    options?: ExternalToast
  ): string | number {
    return this.warning(message, {
      id: VALIDATION_WARNING_TOAST_ID,
      ...options,
    });
  }

  loading(message: string, options?: ExternalToast): string | number {
    return toast.loading(message, options);
  }

  dismiss(id?: number | string): void {
    toast.dismiss(id);
  }
}
