import {HttpErrorResponse} from '@angular/common/http';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {
  duplicateValueValidator,
  extractApiError,
  extractApiErrorAsync,
  getControlError,
  getControlErrors,
  hasControlError,
  localizeBackendMessage,
  passwordMatchValidator,
} from './form-error.utils';

describe('form-error.utils', () => {
  describe('localizeBackendMessage', () => {
    it('translates known English API messages to French', () => {
      expect(localizeBackendMessage('Old password is incorrect')).toBe(
        "L'ancien mot de passe est incorrect."
      );
      expect(localizeBackendMessage('User with email test@aemud.sn already exists.')).toBe(
        "Un utilisateur avec l'adresse e-mail test@aemud.sn existe déjà."
      );
      expect(localizeBackendMessage('This member already has a user account.')).toBe(
        'Ce membre possède déjà un compte utilisateur.'
      );
      expect(localizeBackendMessage('Member Already Registered')).toBe(
        'Ce membre est déjà inscrit pour cette phase.'
      );
      expect(localizeBackendMessage('champs est obligatoire')).toBe('Ce champ est obligatoire.');
    });

    it('preserves already-French messages', () => {
      const msg = "Une commission nommée 'CTIC' existe déjà pour la Section Masculine.";
      expect(localizeBackendMessage(msg)).toBe(msg);
    });
  });

  describe('extractApiError', () => {
    it('extracts field errors from ResponseVO and surfaces the first error message', () => {
      const err = new HttpErrorResponse({
        status: 400,
        error: {
          success: false,
          message: 'Validation Failed',
          errors: [{ field: 'email', message: 'Invalid email' }],
        },
      });

      const parsed = extractApiError(err);
      expect(parsed.status).toBe(400);
      expect(parsed.isValidation).toBeTrue();
      expect(parsed.fieldErrors).toEqual([{ field: 'email', message: 'Invalid email' }]);
      expect(parsed.message).toBe('Invalid email');
    });

    it('infers target field for 409 conflict messages without ErrorDetail', () => {
      const err = new HttpErrorResponse({
        status: 409,
        error: {
          message: "Un membre avec l'email 'ali@aemud.sn' existe déjà.",
          errors: [],
        },
      });

      const parsed = extractApiError(err);
      expect(parsed.isConflict).toBeTrue();
      expect(parsed.fieldErrors.length).toBe(1);
      expect(parsed.fieldErrors[0].field).toBe('email');
    });

    it('infers oldPassword on 401 bad old password response', () => {
      const err = new HttpErrorResponse({
        status: 401,
        error: { message: 'Old password is incorrect' },
      });

      const parsed = extractApiError(err);
      expect(parsed.message).toBe("L'ancien mot de passe est incorrect.");
      expect(parsed.fieldErrors).toEqual([
        { field: 'oldPassword', message: "L'ancien mot de passe est incorrect." },
      ]);
    });

    it('provides a French network error fallback on status 0', () => {
      const err = new HttpErrorResponse({ status: 0, error: null });
      const parsed = extractApiError(err);
      expect(parsed.isNetwork).toBeTrue();
      expect(parsed.message).toContain('Impossible de joindre le serveur');
    });

    it('parses JSON payload inside Blob error asynchronously', async () => {
      const blob = new Blob([JSON.stringify({ message: 'Export vide pour ces critères.' })], {
        type: 'application/json',
      });
      const err = new HttpErrorResponse({ status: 400, error: blob });

      const parsed = await extractApiErrorAsync(err);
      expect(parsed.message).toBe('Export vide pour ces critères.');
    });
  });

  describe('control error helpers', () => {
    it('shows errors only when touched/dirty/submitted or serverError', () => {
      const ctrl = new FormControl('', Validators.required);
      expect(hasControlError(ctrl)).toBeFalse();
      expect(hasControlError(ctrl, true)).toBeTrue();

      ctrl.markAsTouched();
      expect(hasControlError(ctrl)).toBeTrue();
      expect(getControlError(ctrl, { label: 'Nom' })).toBe('Le champ "Nom" est obligatoire.');

      const serverCtrl = new FormControl('val');
      serverCtrl.setErrors({ serverError: 'Erreur serveur' });
      expect(hasControlError(serverCtrl)).toBeTrue();
      expect(getControlError(serverCtrl)).toBe('Erreur serveur');
    });

    it('prioritizes serverError and lists multiple errors', () => {
      const ctrl = new FormControl('a', [Validators.minLength(3)]);
      ctrl.setErrors({
        serverError: 'Doublon serveur',
        minlength: { requiredLength: 3, actualLength: 1 },
      });

      expect(getControlErrors(ctrl)).toEqual([
        'Doublon serveur',
        'Ce champ doit contenir au moins 3 caractères.',
      ]);
      expect(getControlError(ctrl)).toBe('Doublon serveur');
    });
  });

  describe('duplicateValueValidator', () => {
    it('detects existing values case-insensitively and ignores blanks', () => {
      const existing = ['Bourse Entière', 'Demi-Bourse'];
      const ctrl = new FormControl('', duplicateValueValidator(() => existing, 'Déjà existante.'));
      expect(ctrl.valid).toBeTrue();

      ctrl.setValue('  bourse entière ');
      expect(ctrl.errors).toEqual({ alreadyExists: 'Déjà existante.' });

      ctrl.setValue('Quart de bourse');
      expect(ctrl.valid).toBeTrue();
    });
  });

  describe('passwordMatchValidator', () => {
    it('sets passwordMismatch when passwords differ without wiping other errors and clears only passwordMismatch', () => {
      const form = new FormGroup(
        {
          password: new FormControl('secret123'),
          confirmPassword: new FormControl('different'),
        },
        { validators: passwordMatchValidator('password', 'confirmPassword') }
      );

      expect(form.get('confirmPassword')?.errors).toEqual({ passwordMismatch: true });

      form.get('confirmPassword')?.setErrors({
        serverError: 'Serveur err',
      });
      form.get('password')?.setValue('another-secret');
      expect(form.get('confirmPassword')?.errors).toEqual({
        serverError: 'Serveur err',
        passwordMismatch: true,
      });

      form.get('password')?.setValue('different');
      expect(form.get('confirmPassword')?.errors).toEqual({ serverError: 'Serveur err' });
    });
  });
});
