import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
} from '@angular/core';
import {AbstractControl} from '@angular/forms';
import {Subscription} from 'rxjs';
import {getControlErrors, hasControlError} from '../../../core/utils/form-error.utils';

@Component({
  selector: 'app-validation-message',
  imports: [],
  templateUrl: './validation-message.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./validation-message.component.scss'],
})
export class ValidationMessageComponent implements OnChanges, OnDestroy {
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() control: AbstractControl | null = null;
  @Input() label?: string;
  @Input() duplicateMessage?: string;
  @Input() patternMessage?: string;
  @Input() submitted = false;

  private eventsSub?: Subscription;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['control']) {
      this.eventsSub?.unsubscribe();
      if (this.control) {
        this.eventsSub = this.control.events.subscribe(() => {
          this.cdr.markForCheck();
        });
      }
      this.cdr.markForCheck();
    } else if (changes['submitted']) {
      this.cdr.markForCheck();
    }
  }

  ngOnDestroy(): void {
    this.eventsSub?.unsubscribe();
  }

  shouldShowErrors(): boolean {
    return hasControlError(this.control, this.submitted);
  }

  listOfErrors(): string[] {
    return getControlErrors(this.control, {
      label: this.label,
      duplicateMessage: this.duplicateMessage,
      patternMessage: this.patternMessage,
    });
  }
}
