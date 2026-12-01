import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {BourseModel} from '../../../../../core/models/bourse.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {BourseService} from '../../../../configuration/services/bourse.service';
import {EditBourseInfoModalComponent} from './edit-bourse-info-modal.component';

describe('EditBourseInfoModalComponent', () => {
  let component: EditBourseInfoModalComponent;
  let fixture: ComponentFixture<EditBourseInfoModalComponent>;
  let bourseServiceSpy: jasmine.SpyObj<BourseService>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  const catalog: BourseModel[] = [
    { id: 'b-1' as unknown as number, libelle: 'Bourse Sociale', montant: 30000 },
    { id: 'b-2' as unknown as number, libelle: 'Bourse Excellence', montant: 50000 },
  ];

  beforeEach(async () => {
    bourseServiceSpy = jasmine.createSpyObj<BourseService>('BourseService', ['getAllBourses']);
    bourseServiceSpy.getAllBourses.and.returnValue(of(catalog));
    toastSpy = jasmine.createSpyObj<ToastService>('ToastService', ['validationWarning', 'fromApiError']);

    await TestBed.configureTestingModule({
      imports: [EditBourseInfoModalComponent],
      providers: [
        { provide: BourseService, useValue: bourseServiceSpy },
        { provide: ToastService, useValue: toastSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EditBourseInfoModalComponent);
    component = fixture.componentInstance;
    component.initialData = catalog[0];
    fixture.detectChanges();
  });

  it('loads bourses from catalog, preselects initialData, and emits selected bourse without closing prematurely', () => {
    const saveSpy = spyOn(component.save, 'emit');
    const closedSpy = spyOn(component.closed, 'emit');

    expect(component.isLoadingBourses()).toBeFalse();
    expect(component.bourses().length).toBe(2);
    expect(component.bourseForm.get('bourseId')?.value).toBe('b-1');

    component.bourseForm.patchValue({ bourseId: 'b-2' });
    component.onSave();

    expect(saveSpy).toHaveBeenCalledWith(catalog[1]);
    expect(closedSpy).not.toHaveBeenCalled();

    component.bourseForm.patchValue({ bourseId: '' });
    component.onSave();
    expect(saveSpy).toHaveBeenCalledWith(null);
  });
});
