import {HttpErrorResponse} from '@angular/common/http';
import {TestBed} from '@angular/core/testing';
import {FormArray, FormControl, FormGroup, Validators} from '@angular/forms';
import {FormErrorService} from './form-error.service';
import {ToastService} from './toast.service';

describe('FormErrorService', () => {
  let service: FormErrorService;
  let toastSpy: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    toastSpy = jasmine.createSpyObj<ToastService>('ToastService', ['error', 'warning', 'success', 'info']);
    TestBed.configureTestingModule({
      providers: [
        FormErrorService,
        { provide: ToastService, useValue: toastSpy },
      ],
    });
    service = TestBed.inject(FormErrorService);
  });

  it('maps direct, aliased, and nested ResponseVO field errors onto controls and emits toast', () => {
    const form = new FormGroup({
      name: new FormControl('', Validators.required),
      numberPhone: new FormControl(''),
      profile: new FormGroup({
        city: new FormControl(''),
      }),
    });

    const err = new HttpErrorResponse({
      status: 400,
      error: {
        message: 'Validation Failed',
        errors: [
          { field: 'lastname', message: 'Le nom est obligatoire.' },
          { field: 'phoneNumber', message: 'Numéro invalide.' },
          { field: 'city', message: 'Ville requise.' },
          { field: 'unknownField', message: 'Erreur globale non mappée.' },
        ],
      },
    });

    const parsed = service.handleServerErrors(err, form);

    expect(form.get('name')?.errors?.['serverError']).toBe('Le nom est obligatoire.');
    expect(form.get('numberPhone')?.errors?.['serverError']).toBe('Numéro invalide.');
    expect(form.get('profile.city')?.errors?.['serverError']).toBe('Ville requise.');
    expect(parsed.unmappedMessages).toEqual(['Erreur globale non mappée.']);
    expect(toastSpy.error).toHaveBeenCalledWith(
      'Veuillez corriger les erreurs suivantes : Le nom est obligatoire.',
      {
        description: 'Erreur globale non mappée.',
      }
    );
  });

  it('clears serverError recursively while preserving other control errors', () => {
    const arr = new FormArray([new FormControl('', Validators.required)]);
    const form = new FormGroup({
      email: new FormControl('bad', [Validators.required, Validators.email]),
      items: arr,
    });

    form.get('email')?.setErrors({ email: true, serverError: 'Déjà pris.' });
    arr.at(0).setErrors({ required: true, serverError: 'Erreur ligne' });

    service.clearServerErrors(form);

    expect(form.get('email')?.errors).toEqual({ email: true });
    expect(arr.at(0).errors).toEqual({ required: true });
  });
});
