import {Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {map} from 'rxjs/operators';
import {environment} from '../../../environments/environment';
import {ResponseEntityApi} from '../models/response-entity-api';
import {FieldOption, FormFieldDefinition, FormReferentials, FormSchema} from '../models/form-schema.model';

@Injectable({
  providedIn: 'root'
})
export class FormReferentialsService {
  private readonly apiUrl = `${environment.API_URL}/members/form-referentials`;

  private static readonly KEY_TO_SOURCE: Record<string, string> = {
    gender: 'GENDER',
    maritalStatus: 'MARITAL_STATUS',
    bourseId: 'BOURSES',
    clubIds: 'CLUBS',
    commissionIds: 'COMMISSIONS',
    coranLevel: 'CORAN_LEVEL',
    arabicProficiency: 'ARABIC_PROFICIENCY',
    supportTypes: 'SUPPORT_TYPES'
  };

  constructor(private http: HttpClient) {}

  getFormReferentials(): Observable<FormReferentials> {
    return this.http.get<ResponseEntityApi<FormReferentials>>(this.apiUrl).pipe(
      map(res => res.data)
    );
  }

  /**
   * Hydrate les champs du schéma dynamique avec les options normalisées { value, label }.
   */
  applyReferentialsToSchema(schema: FormSchema, referentials: FormReferentials): FormSchema {
    if (!schema || !schema.groups) {
      return schema;
    }

    return {
      ...schema,
      groups: schema.groups.map(group => ({
        ...group,
        fields: (group.fields || []).map(field => this.resolveFieldOptions(field, referentials))
      }))
    };
  }

  private resolveFieldOptions(field: FormFieldDefinition, refs: FormReferentials): FormFieldDefinition {
    const source = field.optionsSource || FormReferentialsService.KEY_TO_SOURCE[field.key];
    let resolvedOptions: FieldOption[] | undefined;

    switch (source) {
      case 'BOURSES':
        resolvedOptions = refs.bourses;
        break;
      case 'CLUBS':
        resolvedOptions = refs.clubs;
        break;
      case 'COMMISSIONS':
        resolvedOptions = refs.commissions;
        break;
      case 'GENDER':
        resolvedOptions = refs.genders;
        break;
      case 'MARITAL_STATUS':
        resolvedOptions = refs.maritalStatuses;
        break;
      case 'CORAN_LEVEL':
        resolvedOptions = refs.coranLevels;
        break;
      case 'ARABIC_PROFICIENCY':
        resolvedOptions = refs.arabicProficiencies;
        break;
      case 'SUPPORT_TYPES':
        resolvedOptions = refs.supportTypes;
        break;
    }

    if (resolvedOptions && resolvedOptions.length > 0) {
      return {
        ...field,
        optionsSource: source,
        resolvedOptions
      };
    }

    return field;
  }
}
