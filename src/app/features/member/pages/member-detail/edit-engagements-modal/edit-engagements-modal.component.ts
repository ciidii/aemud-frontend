import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Club, Commission } from '../../../../../core/models/member-data.model';
import { AemudSection } from '../../../../../core/models/user.model';
import { CustomMultiselectComponent } from '../../../../../shared/components/custom-multiselect/custom-multiselect.component';
import {
  UiButtonDirective,
  UiFormFieldComponent,
  UiModalComponent,
  UiSkeletonComponent,
} from '../../../../../shared/ui';
import { ClubService } from '../../../../organisation/services/club.service';
import { CommissionService } from '../../../../organisation/services/commission.service';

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
    UiSkeletonComponent,
    UiButtonDirective,
  ],
  templateUrl: './edit-engagements-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./edit-engagements-modal.component.scss'],
})
export class EditEngagementsModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clubService = inject(ClubService);
  private readonly commissionService = inject(CommissionService);

  @Input() memberClubs: Club[] = [];
  @Input() memberCommissions: Commission[] = [];
  @Input() memberSection?: AemudSection;
  @Input() memberGender?: string;

  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<EngagementsData>();

  engagementsForm!: FormGroup;
  readonly allClubs = signal<Club[]>([]);
  readonly allCommissions = signal<Commission[]>([]);
  readonly isLoading = signal<boolean>(true);

  ngOnInit(): void {
    const resolvedSection = this.resolveTargetSection();
    this.engagementsForm = this.fb.group({
      clubIds: [this.memberClubs.map(c => c.id)],
      commissionIds: [this.memberCommissions.map(c => c.id)],
    });

    this.isLoading.set(true);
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
      error: () => {
        this.isLoading.set(false);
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
    if (this.engagementsForm.valid) {
      this.save.emit(this.engagementsForm.value);
      this.onClose();
    }
  }

  onClose(): void {
    this.closed.emit();
  }
}
