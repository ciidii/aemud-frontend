import {HttpErrorResponse} from '@angular/common/http';
import {AbstractControl, ValidationErrors, ValidatorFn} from '@angular/forms';

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ParsedApiError {
  status: number;
  message: string;
  fieldErrors: ApiErrorDetail[];
  unmappedMessages: string[];
  isConflict: boolean;
  isValidation: boolean;
  isNetwork: boolean;
}

export interface ControlErrorLabels {
  label?: string;
  duplicateMessage?: string;
  patternMessage?: string;
  minMessage?: (min: number) => string;
  maxMessage?: (max: number) => string;
}

const EXACT_MESSAGE_TRANSLATIONS: Record<string, string> = {
  'Validation Failed': 'Veuillez corriger les erreurs dans le formulaire.',
  'Old password is incorrect': "L'ancien mot de passe est incorrect.",
  'Old password is required': "L'ancien mot de passe est obligatoire.",
  'New password is required': 'Le nouveau mot de passe est obligatoire.',
  'Password must be at least 8 characters long': 'Le mot de passe doit contenir au moins 8 caractères.',
  'Password is required': 'Le mot de passe est obligatoire.',
  'Invalid credentials': 'Identifiant ou mot de passe incorrect.',
  'Bad credentials': 'Identifiant ou mot de passe incorrect.',
  'User account is locked': 'Votre compte est verrouillé. Veuillez contacter un administrateur.',
  'At least one role must be assigned': 'Au moins un rôle doit être attribué.',
  'At least one role is required': 'Au moins un rôle est requis.',
  'User not found': 'Utilisateur introuvable.',
  'Member not found': 'Membre introuvable.',
  'Member Already Registered': 'Ce membre est déjà inscrit pour cette phase.',
  'This member already has a user account.': 'Ce membre possède déjà un compte utilisateur.',
  'This member already has a user account': 'Ce membre possède déjà un compte utilisateur.',
  'An user cannot lock his own account.': 'Vous ne pouvez pas verrouiller votre propre compte.',
  'Only a SUPER_ADMIN can lock an ADMIN account.': 'Seul un SUPER_ADMIN peut verrouiller un compte ADMIN.',
  'Only a SUPER_ADMIN can modify SUPER_ADMIN accounts.': 'Seul un SUPER_ADMIN peut modifier un compte SUPER_ADMIN.',
  'Only a SUPER_ADMIN can assign ADMIN or SUPER_ADMIN roles.':
    'Seul un SUPER_ADMIN peut attribuer les rôles ADMIN ou SUPER_ADMIN.',
  'champs est obligatoire': 'Ce champ est obligatoire.',
  'Access Denied': "Vous n'avez pas les permissions nécessaires pour effectuer cette action.",
  'Malformed JSON request': 'Les données envoyées sont invalides.',
};

const HTTP_STATUS_FALLBACKS: Record<number, string> = {
  0: 'Impossible de joindre le serveur. Vérifiez votre connexion internet.',
  400: 'Les données saisies sont invalides. Veuillez vérifier les champs du formulaire.',
  401: 'Authentification requise ou identifiants invalides.',
  403: "Vous n'avez pas les permissions nécessaires pour effectuer cette action.",
  404: 'La ressource demandée est introuvable.',
  409: 'Une ressource avec ces informations existe déjà.',
  413: 'Le fichier ou la requête dépasse la taille maximale autorisée.',
  422: 'Les données fournies ne peuvent pas être traitées.',
  428: 'Un changement de mot de passe est requis pour continuer.',
  500: 'Une erreur interne du serveur est survenue. Veuillez réessayer.',
  502: 'Le serveur est temporairement indisponible. Veuillez réessayer.',
  503: 'Le service est temporairement indisponible. Veuillez réessayer.',
  504: 'Le serveur met trop de temps à répondre. Veuillez réessayer.',
};

export function localizeBackendMessage(rawMessage: string | null | undefined): string {
  const trimmed = (rawMessage ?? '').trim();
  if (!trimmed) {
    return '';
  }

  const direct = EXACT_MESSAGE_TRANSLATIONS[trimmed];
  if (direct) {
    return direct;
  }

  const userEmailMatch = /^User with email (.+?) already exists\.?$/i.exec(trimmed);
  if (userEmailMatch) {
    return `Un utilisateur avec l'adresse e-mail ${userEmailMatch[1]} existe déjà.`;
  }

  const accessMatch = /^Access Denied/i.exec(trimmed);
  if (accessMatch) {
    return EXACT_MESSAGE_TRANSLATIONS['Access Denied'];
  }

  const memberNotFoundMatch = /^Member not found with id\s*:?\s*(.+)$/i.exec(trimmed);
  if (memberNotFoundMatch) {
    return `Membre introuvable (${memberNotFoundMatch[1]}).`;
  }

  const userNotFoundMatch = /^User not found with (?:id|email)\s*:?\s*(.+)$/i.exec(trimmed);
  if (userNotFoundMatch) {
    return `Utilisateur introuvable (${userNotFoundMatch[1]}).`;
  }

  if (/data integrity|constraint violation/i.test(trimmed)) {
    return 'Une valeur identique existe déjà ou viole une contrainte de données.';
  }

  return trimmed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function inferFieldFromMessage(message: string): string | null {
  const lower = message.toLowerCase();

  if (
    lower.includes('ancien mot de passe') ||
    lower.includes('old password')
  ) {
    return 'oldPassword';
  }
  if (lower.includes('mot de passe') || lower.includes('password')) {
    return 'newPassword';
  }
  if (
    lower.includes('e-mail') ||
    lower.includes('email')
  ) {
    return 'email';
  }
  if (lower.includes('téléphone') || lower.includes('telephone') || lower.includes('phone')) {
    return 'numberPhone';
  }
  if (lower.includes('libellé') || lower.includes('libelle') || lower.includes('bourse')) {
    return 'libelle';
  }
  if (
    (lower.includes('commission') || lower.includes('club')) &&
    (lower.includes('existe déjà') || lower.includes('exists') || lower.includes('nommé'))
  ) {
    return 'name';
  }
  if (
    (lower.includes('periodemandat') || lower.includes('mandat') || lower.includes('phase')) &&
    (lower.includes('existe déjà') || lower.includes('nom'))
  ) {
    return 'nom';
  }
  if (lower.includes('possède déjà un compte') || lower.includes('already has a user account')) {
    return 'memberId';
  }

  return null;
}

function normalizeErrorPayload(
  payload: unknown,
  status: number,
  fallbackMessage?: string
): ParsedApiError {
  const fieldErrors: ApiErrorDetail[] = [];
  let rawMessage = '';

  if (typeof payload === 'string') {
    const trimmed = payload.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        return normalizeErrorPayload(JSON.parse(trimmed) as unknown, status, fallbackMessage);
      } catch {
        rawMessage = trimmed;
      }
    } else {
      rawMessage = trimmed;
    }
  } else if (isRecord(payload)) {
    if (typeof payload['message'] === 'string') {
      rawMessage = payload['message'];
    } else if (typeof payload['error'] === 'string') {
      rawMessage = payload['error'];
    }

    const rawErrors = payload['errors'];
    if (Array.isArray(rawErrors)) {
      for (const item of rawErrors) {
        if (isRecord(item) && typeof item['message'] === 'string') {
          const field = typeof item['field'] === 'string' ? item['field'].trim() : '';
          fieldErrors.push({
            field,
            message: localizeBackendMessage(item['message']),
          });
        }
      }
    }
  }

  let message = localizeBackendMessage(rawMessage);

  // If the generic validation wrapper is the main message, surface the first concrete field error
  if (
    (!message || message === EXACT_MESSAGE_TRANSLATIONS['Validation Failed']) &&
    fieldErrors.length > 0
  ) {
    message =
      fieldErrors.length === 1
        ? fieldErrors[0].message
        : `Veuillez corriger les erreurs suivantes : ${fieldErrors[0].message}`;
  }

  if (!message) {
    message =
      HTTP_STATUS_FALLBACKS[status] ||
      fallbackMessage ||
      'Une erreur est survenue. Veuillez réessayer.';
  }

  // Infer a target form field when backend returns a 409/401/400 business conflict without ErrorDetail
  if (fieldErrors.length === 0 && (status === 409 || status === 400 || status === 401)) {
    const inferredField = inferFieldFromMessage(message);
    if (inferredField) {
      fieldErrors.push({ field: inferredField, message });
    }
  }

  return {
    status,
    message,
    fieldErrors,
    unmappedMessages: [],
    isConflict: status === 409,
    isValidation: status === 400 || status === 422 || fieldErrors.length > 0,
    isNetwork: status === 0,
  };
}

export function extractApiError(error: unknown, fallbackMessage?: string): ParsedApiError {
  if (error instanceof HttpErrorResponse) {
    return normalizeErrorPayload(error.error, error.status, fallbackMessage);
  }

  if (isRecord(error)) {
    const status = typeof error['status'] === 'number' ? error['status'] : 0;
    const nested = 'error' in error ? error['error'] : error;
    return normalizeErrorPayload(nested, status, fallbackMessage);
  }

  if (error instanceof Error) {
    return normalizeErrorPayload(error.message, 0, fallbackMessage);
  }

  if (typeof error === 'string') {
    return normalizeErrorPayload(error, 0, fallbackMessage);
  }

  return normalizeErrorPayload(null, 0, fallbackMessage);
}

export async function extractApiErrorAsync(
  error: unknown,
  fallbackMessage?: string
): Promise<ParsedApiError> {
  if (error instanceof HttpErrorResponse && error.error instanceof Blob) {
    try {
      const text = await error.error.text();
      return normalizeErrorPayload(text, error.status, fallbackMessage);
    } catch {
      return normalizeErrorPayload(null, error.status, fallbackMessage);
    }
  }
  return extractApiError(error, fallbackMessage);
}

export function getControlErrors(
  control: AbstractControl | null | undefined,
  options?: ControlErrorLabels
): string[] {
  const errors = control?.errors;
  if (!errors) {
    return [];
  }

  const messages: string[] = [];

  for (const key of Object.keys(errors)) {
    const value = errors[key];
    switch (key) {
      case 'serverError': {
        if (typeof value === 'string' && value.trim()) {
          messages.push(localizeBackendMessage(value));
        } else if (isRecord(value) && typeof value['message'] === 'string') {
          messages.push(localizeBackendMessage(value['message']));
        }
        break;
      }
      case 'alreadyExists':
      case 'duplicate': {
        if (typeof value === 'string' && value.trim()) {
          messages.push(value);
        } else if (isRecord(value) && typeof value['message'] === 'string') {
          messages.push(value['message']);
        } else {
          messages.push(options?.duplicateMessage ?? 'Cette valeur existe déjà.');
        }
        break;
      }
      case 'emailTaken':
      case 'phoneTaken': {
        messages.push(typeof value === 'string' ? value : 'Cette valeur est déjà utilisée.');
        break;
      }
      case 'invalidPhone': {
        if (isRecord(value) && typeof value['message'] === 'string') {
          messages.push(value['message']);
        } else {
          messages.push('Numéro de téléphone invalide.');
        }
        break;
      }
      case 'required': {
        messages.push(
          options?.label
            ? `Le champ "${options.label}" est obligatoire.`
            : 'Ce champ est obligatoire.'
        );
        break;
      }
      case 'email': {
        messages.push("L'adresse e-mail est invalide.");
        break;
      }
      case 'minlength': {
        const requiredLength = isRecord(value) ? Number(value['requiredLength'] ?? 0) : 0;
        messages.push(`Ce champ doit contenir au moins ${requiredLength} caractères.`);
        break;
      }
      case 'maxlength': {
        const requiredLength = isRecord(value) ? Number(value['requiredLength'] ?? 0) : 0;
        messages.push(`Ce champ ne peut pas dépasser ${requiredLength} caractères.`);
        break;
      }
      case 'min': {
        const min = isRecord(value) ? Number(value['min'] ?? 0) : 0;
        messages.push(
          options?.minMessage
            ? options.minMessage(min)
            : `La valeur minimale autorisée est ${min}.`
        );
        break;
      }
      case 'max': {
        const max = isRecord(value) ? Number(value['max'] ?? 0) : 0;
        messages.push(
          options?.maxMessage
            ? options.maxMessage(max)
            : `La valeur maximale autorisée est ${max}.`
        );
        break;
      }
      case 'pattern': {
        messages.push(options?.patternMessage ?? 'Le format saisi est invalide.');
        break;
      }
      case 'passwordMismatch':
      case 'mismatch': {
        messages.push('Les mots de passe ne correspondent pas.');
        break;
      }
      case 'dateOrder': {
        messages.push(
          typeof value === 'string'
            ? value
            : 'La date de fin doit être postérieure ou égale à la date de début.'
        );
        break;
      }
      default: {
        if (typeof value === 'string' && value.trim()) {
          messages.push(localizeBackendMessage(value));
        } else if (isRecord(value) && typeof value['message'] === 'string') {
          messages.push(localizeBackendMessage(value['message']));
        } else {
          messages.push('Valeur invalide.');
        }
      }
    }
  }

  return messages;
}

export function getControlError(
  control: AbstractControl | null | undefined,
  options?: ControlErrorLabels
): string {
  return getControlErrors(control, options)[0] ?? '';
}

export function hasControlError(
  control: AbstractControl | null | undefined,
  submitted = false
): boolean {
  if (!control || !control.invalid || control.pending) {
    return false;
  }
  return Boolean(
    control.dirty ||
      control.touched ||
      submitted ||
      control.errors?.['serverError']
  );
}

export function duplicateValueValidator(
  getExistingValues: () => readonly (string | null | undefined)[],
  message = 'Cette valeur existe déjà.',
  normalize: (value: string) => string = (val) => val.trim().toLowerCase()
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (typeof raw !== 'string') {
      return null;
    }
    const candidate = normalize(raw);
    if (!candidate) {
      return null;
    }

    const exists = getExistingValues().some(
      (item) => typeof item === 'string' && normalize(item) === candidate
    );
    return exists ? { alreadyExists: message } : null;
  };
}

export function focusFirstInvalidControl(rootElement?: HTMLElement | null): void {
  if (typeof document === 'undefined') {
    return;
  }

  const scope: ParentNode = rootElement ?? document;
  const target = scope.querySelector<HTMLElement>(
    '.aemud-control[data-state="invalid"], [aria-invalid="true"], input.ng-invalid, select.ng-invalid, textarea.ng-invalid'
  );
  if (!target) {
    return;
  }

  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (typeof target.focus === 'function') {
    target.focus({ preventScroll: true });
  }
}

export function passwordMatchValidator(
  controlName: string,
  matchingControlName: string
): ValidatorFn {
  return (formGroup: AbstractControl): ValidationErrors | null => {
    const control = formGroup.get(controlName);
    const matchingControl = formGroup.get(matchingControlName);

    if (!control || !matchingControl) {
      return null;
    }

    const matchingVal = matchingControl.value;
    const isEmptyMatching =
      matchingVal === null || matchingVal === undefined || matchingVal === '';
    const existingErrors = matchingControl.errors
      ? { ...matchingControl.errors }
      : {};

    if (!isEmptyMatching && control.value !== matchingVal) {
      matchingControl.setErrors(
        { ...existingErrors, passwordMismatch: true },
        { emitEvent: false }
      );
      return { passwordMismatch: true };
    }

    if (existingErrors['passwordMismatch']) {
      delete existingErrors['passwordMismatch'];
      matchingControl.setErrors(
        Object.keys(existingErrors).length > 0 ? existingErrors : null,
        { emitEvent: false }
      );
    }

    return null;
  };
}
