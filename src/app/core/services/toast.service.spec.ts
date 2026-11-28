import {HttpErrorResponse} from '@angular/common/http';
import {TestBed} from '@angular/core/testing';
import {toast} from 'ngx-sonner';
import {ToastService} from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ToastService],
    });
    service = TestBed.inject(ToastService);
  });

  it('delegates success, info, warning, and error notifications to ngx-sonner', () => {
    const successSpy = spyOn(toast, 'success').and.returnValue('1');
    const errorSpy = spyOn(toast, 'error').and.returnValue('2');
    const warnSpy = spyOn(toast, 'warning').and.returnValue('3');

    service.success('Enregistré !');
    service.error('Erreur serveur');
    service.validationWarning();

    expect(successSpy).toHaveBeenCalledWith('Enregistré !', undefined);
    expect(errorSpy).toHaveBeenCalledWith('Erreur serveur', jasmine.objectContaining({ duration: 6000 }));
    expect(warnSpy).toHaveBeenCalledWith(
      'Veuillez remplir les champs obligatoires et corriger les erreurs indiquées.',
      jasmine.objectContaining({ id: 'aemud-form-validation-warning' })
    );
  });

  it('parses HttpErrorResponse in fromApiError and includes extra details', () => {
    const errorSpy = spyOn(toast, 'error').and.returnValue('4');
    const httpErr = new HttpErrorResponse({
      status: 400,
      error: {
        message: 'Validation Failed',
        errors: [
          { field: 'a', message: 'Champ A invalide.' },
          { field: 'b', message: 'Champ B requis.' },
        ],
      },
    });

    const parsed = service.fromApiError(httpErr);
    expect(parsed.message).toBe('Veuillez corriger les erreurs suivantes : Champ A invalide.');
    expect(errorSpy).toHaveBeenCalledWith(
      'Veuillez corriger les erreurs suivantes : Champ A invalide.',
      jasmine.objectContaining({ description: 'Champ B requis.' })
    );
  });
});
