import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ToastService} from '../../../../core/services/toast.service';
import {BourseFormComponent} from './bourse-form.component';

describe('BourseFormComponent', () => {
  let component: BourseFormComponent;
  let fixture: ComponentFixture<BourseFormComponent>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  beforeEach(async () => {
    toastSpy = jasmine.createSpyObj<ToastService>('ToastService', ['validationWarning', 'error', 'success', 'info', 'warning']);
    await TestBed.configureTestingModule({
      imports: [BourseFormComponent],
      providers: [{ provide: ToastService, useValue: toastSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(BourseFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('existingBourses', [
      { id: 1, libelle: 'Bourse Entière', montant: 40000 },
    ]);
    fixture.detectChanges();
  });

  it('marks fields touched and emits validationWarning when submitted empty', () => {
    const saveSpy = spyOn(component.save, 'emit');
    component.onSubmit();

    expect(saveSpy).not.toHaveBeenCalled();
    expect(toastSpy.validationWarning).toHaveBeenCalled();
    expect(component.getError('libelle')).toBe('Le champ "Type de bourse" est obligatoire.');
    expect(component.getError('montant')).toBe('Le champ "Montant (XAF)" est obligatoire.');
  });

  it('rejects duplicate libelle case-insensitively and accepts edited current item', () => {
    component.bourseForm.patchValue({ libelle: '  bourse entière ', montant: 20000 });
    component.bourseForm.markAllAsTouched();
    expect(component.getError('libelle')).toBe('Une bourse avec ce libellé existe déjà.');

    fixture.componentRef.setInput('bourse', { id: 1, libelle: 'Bourse Entière', montant: 40000 });
    fixture.detectChanges();
    expect(component.getError('libelle')).toBeNull();
  });
});
