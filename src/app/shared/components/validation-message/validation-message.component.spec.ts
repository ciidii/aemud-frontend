import {ComponentFixture, TestBed} from '@angular/core/testing';
import {FormControl, Validators} from '@angular/forms';
import {ValidationMessageComponent} from './validation-message.component';

describe('ValidationMessageComponent', () => {
  let component: ValidationMessageComponent;
  let fixture: ComponentFixture<ValidationMessageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ValidationMessageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ValidationMessageComponent);
    component = fixture.componentInstance;
  });

  it('shows localized error message under OnPush when control is touched or has serverError', () => {
    const ctrl = new FormControl('', Validators.required);
    fixture.componentRef.setInput('control', ctrl);
    fixture.componentRef.setInput('label', 'Libellé');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('obligatoire');

    ctrl.markAsTouched();
    fixture.detectChanges();
    expect(component.shouldShowErrors()).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Le champ "Libellé" est obligatoire.');

    ctrl.setValue('abc');
    ctrl.setErrors({ serverError: 'Cette valeur existe déjà.' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cette valeur existe déjà.');
  });
});
