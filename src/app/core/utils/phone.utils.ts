import {AbstractControl, ValidationErrors, ValidatorFn} from '@angular/forms';

export interface ParsedPhoneResult {
  valid: boolean;
  e164?: string;
  errorMessage?: string;
}

const SENEGAL_LOCAL_REGEX = /^(7[015678]|3[03])\d{7}$/;
const SENEGAL_INTL_REGEX = /^\+221(7[015678]|3[03])\d{7}$/;
const E164_GENERAL_REGEX = /^\+[1-9]\d{7,14}$/;

/**
 * Analyse et valide un numéro de téléphone (format sénégalais avec ou sans +221, ou format international E.164).
 */
export function parseAndValidatePhone(rawValue: unknown): ParsedPhoneResult {
  if (rawValue === null || rawValue === undefined) {
    return {valid: true};
  }
  const raw = String(rawValue).trim();
  if (raw === '') {
    return {valid: true};
  }

  let compact = raw.replace(/[\s().-]/g, '');
  if (compact.startsWith('00')) {
    compact = `+${compact.substring(2)}`;
  }

  if (!/^\+?\d+$/.test(compact)) {
    return {
      valid: false,
      errorMessage: 'Le numéro ne doit contenir que des chiffres (et éventuellement + au début).'
    };
  }

  if (!compact.startsWith('+')) {
    if (compact.startsWith('221') && compact.length === 12) {
      const candidate = `+${compact}`;
      if (SENEGAL_INTL_REGEX.test(candidate)) {
        return {valid: true, e164: candidate};
      }
      return {
        valid: false,
        errorMessage: 'Numéro sénégalais invalide. Exemple attendu : +221 77 123 45 67.'
      };
    }

    if (SENEGAL_LOCAL_REGEX.test(compact)) {
      return {valid: true, e164: `+221${compact}`};
    }

    return {
      valid: false,
      errorMessage: 'Format invalide. Saisissez 9 chiffres (ex: 77 123 45 67) ou l\'indicatif (+221..., +33...).'
    };
  }

  if (compact.startsWith('+221')) {
    if (SENEGAL_INTL_REGEX.test(compact)) {
      return {valid: true, e164: compact};
    }
    return {
      valid: false,
      errorMessage: 'Numéro +221 invalide : 9 chiffres requis après +221 (ex: +221 77 123 45 67).'
    };
  }

  if (E164_GENERAL_REGEX.test(compact)) {
    return {valid: true, e164: compact};
  }

  return {
    valid: false,
    errorMessage: 'Numéro international invalide (ex: +33 6 12 34 56 78).'
  };
}

export function phoneValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const parsed = parseAndValidatePhone(control.value);
    if (parsed.valid) {
      return null;
    }
    return {
      invalidPhone: {
        message: parsed.errorMessage || 'Numéro de téléphone invalide.'
      }
    };
  };
}

export function normalizePhoneToE164(rawValue: unknown): string {
  const parsed = parseAndValidatePhone(rawValue);
  if (parsed.valid && parsed.e164) {
    return parsed.e164;
  }
  return typeof rawValue === 'string' ? rawValue.trim() : '';
}
