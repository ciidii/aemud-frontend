import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core';
import {FormGroup, ReactiveFormsModule} from '@angular/forms';


@Component({
    selector: 'app-phase-form-item',
    imports: [ReactiveFormsModule],
    templateUrl: './phase-form-item.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./phase-form-item.component.scss']
})
export class PhaseFormItemComponent {
  @Input() phaseForm!: FormGroup;
  @Input() index!: number;
  @Output() delete = new EventEmitter<number>();

  constructor() {
  }

  onDelete(): void {
    this.delete.emit(this.index);
  }
}
