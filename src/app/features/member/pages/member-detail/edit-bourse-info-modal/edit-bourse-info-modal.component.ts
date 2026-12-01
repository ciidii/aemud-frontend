import {CurrencyPipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  inject,
  Input,
  OnInit,
  Output,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormBuilder, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {BourseModel} from '../../../../../core/models/bourse.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiFormFieldComponent,
  UiModalComponent,
  UiSkeletonComponent,
} from '../../../../../shared/ui';
import {BourseService} from '../../../../configuration/services/bourse.service';

@Component({
  selector: 'app-edit-bourse-info-modal',
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    UiModalComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiCalloutComponent,
    UiSkeletonComponent,
    UiButtonDirective,
  ],
  templateUrl: './edit-bourse-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditBourseInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly bourseService = inject(BourseService);
  private readonly toastService = inject(ToastService);

  @Input() initialData?: BourseModel | null;
  @Input() isSaving = false;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<BourseModel | null>();

  bourseForm!: FormGroup;
  readonly bourses = signal<BourseModel[]>([]);
  readonly isLoadingBourses = signal<boolean>(true);
  readonly loadError = signal<string | null>(null);

  ngOnInit(): void {
    const initialId = this.initialData?.id !== undefined && this.initialData?.id !== null
      ? String(this.initialData.id)
      : '';
    this.bourseForm = this.fb.group({
      bourseId: [initialId],
    });

    this.bourseForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());

    this.loadBourses();
  }

  private loadBourses(): void {
    this.isLoadingBourses.set(true);
    this.loadError.set(null);
    this.bourseService.getAllBourses().subscribe({
      next: list => {
        this.bourses.set(list ?? []);
        this.isLoadingBourses.set(false);
        this.cdr.markForCheck();
      },
      error: (err: unknown) => {
        this.isLoadingBourses.set(false);
        const parsed = this.toastService.fromApiError(err, 'Impossible de charger la liste des bourses.');
        this.loadError.set(parsed.message);
        this.cdr.markForCheck();
      },
    });
  }

  getSelectedBourse(): BourseModel | null {
    const selectedId = String(this.bourseForm?.get('bourseId')?.value ?? '');
    if (!selectedId) return null;
    const fromCatalog = this.bourses().find(b => String(b.id) === selectedId);
    if (fromCatalog) return fromCatalog;
    if (this.initialData && String(this.initialData.id) === selectedId) {
      return this.initialData;
    }
    return null;
  }

  onSave(): void {
    if (this.isLoadingBourses() || this.loadError() !== null) return;
    this.save.emit(this.getSelectedBourse());
  }

  onClose(): void {
    this.closed.emit();
  }
}
