import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core';

@Component({
    selector: 'app-confirm-delete-modal',
    imports: [],
    templateUrl: './confirm-delete-modal.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './confirm-delete-modal.component.scss'
})
export class ConfirmDeleteModalComponent {
  @Input() itemCount = 0;
  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<void>();
}
