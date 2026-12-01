import {inject, Injectable} from '@angular/core';
import {AbstractControl, FormArray, FormGroup, ValidationErrors} from '@angular/forms';
import {ApiErrorDetail, extractApiError, focusFirstInvalidControl, ParsedApiError,} from '../utils/form-error.utils';
import {ToastService} from './toast.service';

export interface HandleServerErrorsOptions {
  showToast?: boolean;
  fallbackMessage?: string;
  fieldAliases?: Record<string, string>;
  focusInvalid?: boolean;
  rootElement?: HTMLElement | null;
}

const DEFAULT_FIELD_ALIASES: Record<string, string> = {
  lastname: 'name',
  phoneNumber: 'numberPhone',
  phone: 'numberPhone',
  lebelle: 'libelle',
  'bourse.id': 'bourseId',
};

@Injectable({
  providedIn: 'root',
})
export class FormErrorService {
  private readonly toastService = inject(ToastService);

  /**
   * Traite une erreur HTTP / ResponseVO, affiche le toast adapté,
   * et attache chaque erreur de champ (ou conflit détecté) au contrôle Angular correspondant.
   */
  public handleServerErrors(
    errorResponse: unknown,
    form?: AbstractControl | null,
    options: HandleServerErrorsOptions = {}
  ): ParsedApiError {
    if (form) {
      this.clearServerErrors(form);
    }

    const parsed = extractApiError(errorResponse, options.fallbackMessage);
    const aliases = { ...DEFAULT_FIELD_ALIASES, ...(options.fieldAliases ?? {}) };
    const unmappedMessages: string[] = [];

    if (form && parsed.fieldErrors.length > 0) {
      for (const err of parsed.fieldErrors) {
        const control = this.resolveControl(form, err, aliases);
        if (control) {
          const nextErrors: ValidationErrors = {
            ...(control.errors ?? {}),
            serverError: err.message,
          };
          control.setErrors(nextErrors);
          control.markAsTouched();
          control.markAsDirty();
        } else if (err.message) {
          unmappedMessages.push(err.message);
        }
      }
    }

    const result: ParsedApiError = {
      ...parsed,
      unmappedMessages,
    };

    if (options.showToast !== false) {
      const extraDetails = unmappedMessages.filter((m) => m !== parsed.message);
      this.toastService.error(parsed.message, {
        ...(extraDetails.length > 0
          ? { description: extraDetails.slice(0, 3).join(' • ') }
          : {}),
      });
    }

    if (options.focusInvalid !== false && form) {
      queueMicrotask(() => focusFirstInvalidControl(options.rootElement));
    }

    return result;
  }

  /**
   * Nettoie récursivement les erreurs `serverError` avant une nouvelle soumission.
   */
  public clearServerErrors(control?: AbstractControl | null): void {
    if (!control) {
      return;
    }

    if (control.errors?.['serverError']) {
      const remaining = { ...control.errors };
      delete remaining['serverError'];
      control.setErrors(Object.keys(remaining).length > 0 ? remaining : null, {
        emitEvent: false,
      });
    }

    if (control instanceof FormGroup) {
      Object.values(control.controls).forEach((child) => this.clearServerErrors(child));
    } else if (control instanceof FormArray) {
      control.controls.forEach((child) => this.clearServerErrors(child));
    }
  }

  private resolveControl(
    root: AbstractControl,
    detail: ApiErrorDetail,
    aliases: Record<string, string>
  ): AbstractControl | null {
    const candidates = new Set<string>();
    const field = detail.field;
    if (!field) {
      return null;
    }

    candidates.add(field);
    if (aliases[field]) {
      candidates.add(aliases[field]);
    }

    const leaf = field.includes('.') ? field.split('.').pop() ?? '' : '';
    if (leaf) {
      candidates.add(leaf);
      if (aliases[leaf]) {
        candidates.add(aliases[leaf]);
      }
    }

    for (const candidate of candidates) {
      const direct = root.get(candidate);
      if (direct) {
        return direct;
      }
    }

    for (const candidate of candidates) {
      const deepMatch = this.findControlByKey(root, candidate);
      if (deepMatch) {
        return deepMatch;
      }
    }

    return null;
  }

  private findControlByKey(root: AbstractControl, key: string): AbstractControl | null {
    if (root instanceof FormGroup) {
      if (root.controls[key]) {
        return root.controls[key];
      }
      for (const child of Object.values(root.controls)) {
        const found = this.findControlByKey(child, key);
        if (found) {
          return found;
        }
      }
    } else if (root instanceof FormArray) {
      for (const child of root.controls) {
        const found = this.findControlByKey(child, key);
        if (found) {
          return found;
        }
      }
    }
    return null;
  }
}
