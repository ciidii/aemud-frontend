import {HttpClient, HttpParams} from '@angular/common/http';
import {inject, Injectable} from '@angular/core';
import {AbstractControl, AsyncValidatorFn, ValidationErrors} from '@angular/forms';
import {Observable, of, timer} from 'rxjs';
import {catchError, map, switchMap} from 'rxjs/operators';
import {environment} from '../../../environments/environment';
import {ResponseEntityApi} from '../models/response-entity-api';
import {parseAndValidatePhone} from '../utils/phone.utils';

export interface ContactAvailability {
  emailAvailable: boolean;
  phoneAvailable: boolean;
  emailMessage?: string | null;
  phoneMessage?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class MemberContactValidationService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.API_URL}/members/check-availability`;

  checkAvailability(params: {
    email?: string;
    phoneNumber?: string;
    excludeMemberId?: string;
  }): Observable<ContactAvailability> {
    let httpParams = new HttpParams();
    if (params.email && params.email.trim() !== '') {
      httpParams = httpParams.set('email', params.email.trim());
    }
    if (params.phoneNumber && params.phoneNumber.trim() !== '') {
      httpParams = httpParams.set('phoneNumber', params.phoneNumber.trim());
    }
    if (params.excludeMemberId && params.excludeMemberId.trim() !== '') {
      httpParams = httpParams.set('excludeMemberId', params.excludeMemberId.trim());
    }

    return this.http
      .get<ResponseEntityApi<ContactAvailability>>(this.apiUrl, {params: httpParams})
      .pipe(map(res => res.data));
  }

  emailAvailabilityValidator(getExcludeMemberId: () => string | undefined): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      const value = typeof control.value === 'string' ? control.value.trim() : '';
      if (!value) {
        return of(null);
      }

      return timer(400).pipe(
        switchMap(() =>
          this.checkAvailability({
            email: value,
            excludeMemberId: getExcludeMemberId()
          })
        ),
        map(res =>
          res.emailAvailable
            ? null
            : {emailTaken: res.emailMessage || 'Cette adresse email est déjà enregistrée.'}
        ),
        catchError(() => of(null))
      );
    };
  }

  phoneAvailabilityValidator(getExcludeMemberId: () => string | undefined): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      const value = typeof control.value === 'string' ? control.value.trim() : '';
      if (!value) {
        return of(null);
      }

      const parsed = parseAndValidatePhone(value);
      if (!parsed.valid || !parsed.e164) {
        return of(null);
      }

      return timer(400).pipe(
        switchMap(() =>
          this.checkAvailability({
            phoneNumber: parsed.e164,
            excludeMemberId: getExcludeMemberId()
          })
        ),
        map(res =>
          res.phoneAvailable
            ? null
            : {phoneTaken: res.phoneMessage || 'Ce numéro de téléphone est déjà enregistré.'}
        ),
        catchError(() => of(null))
      );
    };
  }
}
