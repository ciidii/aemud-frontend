import {HttpClient} from '@angular/common/http';
import {ChangeDetectionStrategy, Component, inject, OnInit, signal, ViewChild} from '@angular/core';
import {Router} from '@angular/router';
import {forkJoin} from 'rxjs';
import {environment} from '../../../../../environments/environment';
import {FormSchema} from '../../../../core/models/form-schema.model';
import {ResponseEntityApi} from '../../../../core/models/response-entity-api';
import {FormReferentialsService} from '../../../../core/services/form-referentials.service';
import {FormSchemaService} from '../../../../core/services/form-schema.service';
import {ToastService} from '../../../../core/services/toast.service';
import {DynamicFormComponent} from '../../../../shared/components/dynamic-form/dynamic-form.component';
import {
  UiBreadcrumbItem,
  UiErrorStateComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSkeletonComponent,
} from '../../../../shared/ui';

@Component({
  selector: 'app-member-add',
  imports: [
    DynamicFormComponent,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSkeletonComponent,
    UiErrorStateComponent,
  ],
  templateUrl: './member-add.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./member-add.component.scss'],
})
export class MemberAddComponent implements OnInit {
  private readonly formSchemaService = inject(FormSchemaService);
  private readonly formReferentialsService = inject(FormReferentialsService);
  private readonly http = inject(HttpClient);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  @ViewChild(DynamicFormComponent) dynamicForm?: DynamicFormComponent;

  readonly schema = signal<FormSchema | null>(null);
  readonly isLoading = signal<boolean>(true);
  readonly loadError = signal<string | null>(null);
  readonly isSubmitting = signal<boolean>(false);

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Gestion' },
    { label: 'Membres', link: '/members/list-members' },
    { label: 'Nouveau membre' },
  ];

  ngOnInit(): void {
    this.loadSchemaAndData();
  }

  loadSchemaAndData(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    forkJoin({
      schema: this.formSchemaService.getFormSchema(),
      referentials: this.formReferentialsService.getFormReferentials(),
    }).subscribe({
      next: ({ schema, referentials }) => {
        this.schema.set(this.formReferentialsService.applyReferentialsToSchema(schema, referentials));
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        const msg = "Impossible de charger le formulaire d'inscription et ses référentiels.";
        this.loadError.set(msg);
        this.toastService.fromApiError(err, msg);
        this.isLoading.set(false);
      },
    });
  }

  onFormSubmit(payload: Record<string, unknown>): void {
    this.isSubmitting.set(true);
    const apiUrl = `${environment.API_URL}/members/enroll`;

    const formattedPayload = {
      ...payload,
      firstname: payload['firstname'],
      lastname: payload['lastname'] || payload['name'] || '',
      phoneNumber: payload['phoneNumber'] || payload['numberPhone'] || '',
      isStudent: payload['isStudent'] !== undefined ? Boolean(payload['isStudent']) : true,
      dynamicAttributes: payload['dynamicAttributes'] || {},
    };

    this.http.post<ResponseEntityApi<{ id?: string }>>(apiUrl, formattedPayload).subscribe({
      next: response => {
        this.isSubmitting.set(false);
        this.toastService.success('Membre inscrit avec succès !');
        const createdMember = response.data;
        if (createdMember?.id) {
          this.router.navigate(['/members/details', createdMember.id]);
        } else {
          this.router.navigate(['/members/list-members']);
        }
      },
      error: (err: unknown) => {
        this.isSubmitting.set(false);
        if (this.dynamicForm) {
          this.dynamicForm.applyServerErrors(err);
        } else {
          this.toastService.fromApiError(err, "Une erreur est survenue lors de l'enregistrement du membre.");
        }
      },
    });
  }
}
