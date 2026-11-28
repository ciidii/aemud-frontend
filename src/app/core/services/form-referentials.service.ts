import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {forkJoin, Observable} from 'rxjs';
import {map} from 'rxjs/operators';
import {environment} from '../../../environments/environment';
import {ResponseEntityApi} from '../models/response-entity-api';
import {Club, Commission} from '../models/member-data.model';
import {
  FieldOption,
  FormFieldDefinition,
  FormReferentials,
  FormSchema,
  PureReferentials
} from '../models/form-schema.model';

@Injectable({
  providedIn: 'root'
})
export class FormReferentialsService {
  private readonly http = inject(HttpClient);
  private readonly referentialsUrl = `${environment.API_URL}/referentials`;
  private readonly clubsUrl = `${environment.API_URL}/clubs/all`;
  private readonly commissionsUrl = `${environment.API_URL}/commissions/all`;

  private static readonly KEY_TO_SOURCE: Record<string, string> = {
    gender: 'GENDER',
    maritalStatus: 'MARITAL_STATUS',
    bourseId: 'BOURSES',
    clubIds: 'CLUBS',
    commissionIds: 'COMMISSIONS',
    coranLevel: 'CORAN_LEVEL',
    arabicProficiency: 'ARABIC_PROFICIENCY',
    supportTypes: 'SUPPORT_TYPES',
    studiesLevel: 'STUDIES_LEVEL',
    bacSeries: 'BAC_SERIES',
    bacMention: 'BAC_MENTION'
  };

  getPureReferentials(): Observable<PureReferentials> {
    return this.http.get<ResponseEntityApi<PureReferentials>>(this.referentialsUrl).pipe(
      map(res => res.data)
    );
  }

  /**
   * Agrège les référentiels purs (/referentials) et les structures associatives
   * (/clubs/all, /commissions/all) pour alimenter les formulaires dynamiques.
   */
  getFormReferentials(): Observable<FormReferentials> {
    return forkJoin({
      pure: this.getPureReferentials(),
      clubs: this.http.get<ResponseEntityApi<Club[]>>(this.clubsUrl).pipe(
        map(res => (res.data || []).map(c => ({value: c.id, label: c.name})))
      ),
      commissions: this.http.get<ResponseEntityApi<Commission[]>>(`${this.commissionsUrl}?accessMode=OPEN`).pipe(
        map(res =>
          (res.data || [])
            .filter(c => !c.accessMode || c.accessMode === 'OPEN')
            .map(c => ({value: c.id, label: c.name, section: c.section, accessMode: c.accessMode}))
        )
      )
    }).pipe(
      map(({pure, clubs, commissions}) => ({
        ...pure,
        clubs,
        commissions
      }))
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
      case 'STUDIES_LEVEL':
        resolvedOptions = refs.studiesLevels;
        break;
      case 'BAC_SERIES':
        resolvedOptions = refs.bacSeries;
        break;
      case 'BAC_MENTION':
        resolvedOptions = refs.bacMentions;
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
