import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ArabicProficiency, CORAN_LEVEL} from '../../../../../core/models/member-data.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {EditReligiousKnowledgeModalComponent} from './edit-religious-knowledge-modal.component';

describe('EditReligiousKnowledgeModalComponent', () => {
  let component: EditReligiousKnowledgeModalComponent;
  let fixture: ComponentFixture<EditReligiousKnowledgeModalComponent>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  beforeEach(async () => {
    toastSpy = jasmine.createSpyObj<ToastService>('ToastService', ['validationWarning']);

    await TestBed.configureTestingModule({
      imports: [EditReligiousKnowledgeModalComponent],
      providers: [{ provide: ToastService, useValue: toastSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(EditReligiousKnowledgeModalComponent);
    component = fixture.componentInstance;
    component.initialData = {
      coranLevel: CORAN_LEVEL.TABAARAKA,
      arabicProficiency: ArabicProficiency.READ_AND_UNDERSTAND,
      aqida: [{ acquired: true, bookName: 'Oumoul Barahim', teacherName: 'Imam Diop', learningPlace: 'UCAD' }],
      fiqhs: [{ acquired: true, bookName: 'Al-Akhdari', teacherName: 'Oustaz Fall', learningPlace: 'Mosquée' }],
    };
    fixture.detectChanges();
  });

  it('loads fiqhs and enum values and emits backend DTO contract without closing prematurely', () => {
    const saveSpy = spyOn(component.save, 'emit');
    const closedSpy = spyOn(component.closed, 'emit');

    expect(component.knowledgeForm.get('coranLevel')?.value).toBe(CORAN_LEVEL.TABAARAKA);
    expect(component.knowledgeForm.get('arabicProficiency')?.value).toBe(ArabicProficiency.READ_AND_UNDERSTAND);
    expect(component.fiqh.length).toBe(1);
    expect(component.aqida.length).toBe(1);

    component.knowledgeForm.patchValue({ coranLevel: CORAN_LEVEL.FURQANA });
    component.onSave();

    expect(saveSpy).toHaveBeenCalledWith({
      coranLevel: CORAN_LEVEL.FURQANA,
      arabicProficiency: ArabicProficiency.READ_AND_UNDERSTAND,
      aqida: [{ acquired: true, bookName: 'Oumoul Barahim', teacherName: 'Imam Diop', learningPlace: 'UCAD' }],
      fiqhs: [{ acquired: true, bookName: 'Al-Akhdari', teacherName: 'Oustaz Fall', learningPlace: 'Mosquée' }],
    });
    expect(closedSpy).not.toHaveBeenCalled();
  });
});
