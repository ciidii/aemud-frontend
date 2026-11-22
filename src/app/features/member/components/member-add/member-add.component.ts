import {ChangeDetectionStrategy, Component, OnInit} from '@angular/core';

import {HttpClient} from '@angular/common/http';
import {Router, RouterModule} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {forkJoin} from 'rxjs';
import {FormSchema} from '../../../../core/models/form-schema.model';
import {FormSchemaService} from '../../../../core/services/form-schema.service';
import {FormReferentialsService} from '../../../../core/services/form-referentials.service';
import {DynamicFormComponent} from '../../../../shared/components/dynamic-form/dynamic-form.component';
import {environment} from '../../../../../environments/environment';
import {ResponseEntityApi} from '../../../../core/models/response-entity-api';

@Component({
    selector: 'app-member-add',
    imports: [RouterModule, DynamicFormComponent],
    templateUrl: './member-add.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./member-add.component.scss']
})
export class MemberAddComponent implements OnInit {
  schema: FormSchema | null = null;
  isLoading: boolean = true;
  isSubmitting: boolean = false;

  constructor(
    private formSchemaService: FormSchemaService,
    private formReferentialsService: FormReferentialsService,
    private http: HttpClient,
    private toastr: ToastrService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSchemaAndData();
  }

  private loadSchemaAndData(): void {
    this.isLoading = true;
    forkJoin({
      schema: this.formSchemaService.getFormSchema(),
      referentials: this.formReferentialsService.getFormReferentials()
    }).subscribe({
      next: ({schema, referentials}) => {
        this.schema = this.formReferentialsService.applyReferentialsToSchema(schema, referentials);
        this.isLoading = false;
      },
      error: () => {
        this.toastr.error('Impossible de charger le formulaire d\'inscription et ses référentiels.', 'Erreur');
        this.isLoading = false;
      }
    });
  }

  onFormSubmit(payload: Record<string, any>): void {
    this.isSubmitting = true;
    const apiUrl = `${environment.API_URL}/members/enroll`;

    const formattedPayload = {
      ...payload,
      firstname: payload['firstname'],
      lastname: payload['lastname'] || payload['name'] || '',
      phoneNumber: payload['phoneNumber'] || payload['numberPhone'] || '',
      isStudent: payload['isStudent'] !== undefined ? Boolean(payload['isStudent']) : true,
      dynamicAttributes: payload['dynamicAttributes'] || {}
    };

    this.http.post<ResponseEntityApi<any>>(apiUrl, formattedPayload).subscribe({
      next: response => {
        this.isSubmitting = false;
        this.toastr.success('Membre inscrit avec succès !', 'Inscription Réussie');
        const createdMember = response.data;
        if (createdMember?.id) {
          this.router.navigate(['/members/details', createdMember.id]);
        } else {
          this.router.navigate(['/members/list-members']);
        }
      },
      error: (err: any) => {
        this.isSubmitting = false;
        const msg = err.error?.message || "Une erreur est survenue lors de l'enregistrement du membre.";
        this.toastr.error(msg, 'Erreur');
      }
    });
  }
}
