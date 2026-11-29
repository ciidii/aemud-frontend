import {ChangeDetectionStrategy, Component, EventEmitter, inject, Input, OnInit, Output, signal,} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {forkJoin} from 'rxjs';
import {Club, Commission} from '../../../../../core/models/member-data.model';
import {AemudSection} from '../../../../../core/models/user.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {
  CustomMultiselectComponent
} from '../../../../../shared/components/custom-multiselect/custom-multiselect.component';
import {
  UiButtonDirective,
  UiCalloutComponent,
  UiFormFieldComponent,
  UiModalComponent,
  UiSkeletonComponent,
} from '../../../../../shared/ui';
import {ClubService} from '../../../../organisation/services/club.service';
import {CommissionService} from '../../../../organisation/services/commission.service';

export interface EngagementsData {
  clubIds: string[];
  commissionIds: string[];
}

@Component({
  selector: 'app-edit-engagements-modal',
  imports: [
    ReactiveFormsModule,
    CustomMultiselectComponent,
    UiModalComponent,
    UiFormFieldComponent,
    UiCalloutComponent,
    UiSkeletonComponent,
    UiButtonDirective,
  ],
  templateUrl: './edit-engagements-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditEngagementsModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clubService = inject(ClubService);
  private readonly commissionService = inject(CommissionService);
  private readonly toastService = inject(ToastService);

  @Input() memberClubs: Club[] = [];
  @Input() memberCommissions: Commission[] = [];
  @Input() memberSection?: AemudSection;
  @Input() memberGender?: string;
  @Input() isSaving = false;

  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<EngagementsData>();

  engagementsForm!: FormGroup;
  readonly allClubs = signal<Club[]>([]);
  readonly allCommissions = signal<Commission[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly loadError = signal<string | null>(null);

  ngOnInit(): void {
    const resolvedSection = this.resolveTargetSection();
    this.engagementsForm = this.fb.group({
      clubIds: [this.memberClubs.map(c => c.id)],
      commissionIds: [this.memberCommissions.map(c => c.id)],
    });

    this.loadData(resolvedSection);
  }

  private loadData(resolvedSection: AemudSection | null): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    forkJoin({
      clubs: this.clubService.getAllClubs(),
      commissions: this.commissionService.getAllCommissions(resolvedSection),
    }).subscribe({
      next: ({ clubs, commissions }) => {
        this.allClubs.set(clubs ?? []);
        const filteredCommissions = (commissions ?? [])
          .filter(c => !resolvedSection || !c.section || c.section === resolvedSection)
          .map(c => ({
            ...c,
            name: c.accessMode === 'COOPTATION' ? `${c.name} (Sur cooptation)` : c.name,
          }));
        this.allCommissions.set(filteredCommissions);
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        const parsed = this.toastService.fromApiError(
          err,
          'Impossible de charger la liste des clubs et commissions.'
        );
        this.loadError.set(parsed.message);
      },
    });
  }

  private resolveTargetSection(): AemudSection | null {
    if (this.memberSection) {
      return this.memberSection;
    }
    const g = (this.memberGender || '').trim().toUpperCase();
    if (!g) return null;
    return g === 'FEMME' || g === 'FEMALE' || g === 'F' ? 'FEMININE' : 'MASCULINE';
  }

  onSave(): void {
    if (this.engagementsForm.invalid) {
      this.engagementsForm.markAllAsTouched();
      this.toastService.validationWarning();
      return;
    }
    this.save.emit(this.engagementsForm.value as EngagementsData);
  }

  onClose(): void {
    this.closed.emit();
  }
}
