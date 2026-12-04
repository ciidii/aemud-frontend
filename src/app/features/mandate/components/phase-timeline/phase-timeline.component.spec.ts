import {registerLocaleData} from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {PhaseTimelineComponent, TimelinePhase} from './phase-timeline.component';

registerLocaleData(localeFr);

describe('PhaseTimelineComponent', () => {
  let fixture: ComponentFixture<PhaseTimelineComponent>;
  let component: PhaseTimelineComponent;

  const phases: TimelinePhase[] = [
    {
      id: 'p1',
      nom: 'Semestre 1',
      dateDebut: '2026-01-01',
      dateFin: '2026-03-31',
      isValid: true,
    },
    {
      id: 'p2',
      nom: 'Semestre 2',
      dateDebut: '2026-05-01',
      dateFin: '2026-06-30',
      isValid: true,
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PhaseTimelineComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PhaseTimelineComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('periodeMandatStartDate', '2026-01-01');
    fixture.componentRef.setInput('periodeMandatEndDate', '2026-06-30');
    fixture.componentRef.setInput('phases', phases);
    fixture.componentRef.setInput('interactive', true);
    fixture.detectChanges();
  });

  it('renders dedicated vertical mobile timeline cards, free slot actions, and split buttons', () => {
    const mobileContainer = fixture.nativeElement.querySelector('.md\\:hidden') as HTMLElement | null;
    expect(mobileContainer).toBeTruthy();
    expect(mobileContainer!.textContent).toContain('Semestre 1');
    expect(mobileContainer!.textContent).toContain('Semestre 2');
    expect(mobileContainer!.textContent).toContain('Ajouter sur ce créneau libre');

    const selectedIndexes: number[] = [];
    const splitIndexes: number[] = [];
    const gaps: { startDate: string; endDate: string }[] = [];
    component.phaseSelect.subscribe(idx => selectedIndexes.push(idx));
    component.phaseSplit.subscribe(idx => splitIndexes.push(idx));
    component.gapClick.subscribe(gap => gaps.push(gap));

    const buttons = Array.from(mobileContainer!.querySelectorAll('button')) as HTMLButtonElement[];
    const phaseBtn = buttons.find(b => b.textContent?.includes('Semestre 1'))!;
    phaseBtn.click();
    expect(selectedIndexes).toEqual([0]);

    const splitBtn = buttons.find(
      b => b.getAttribute('aria-label') === 'Scinder cette phase en 2'
    )!;
    splitBtn.click();
    expect(splitIndexes).toEqual([0]);

    const gapBtn = buttons.find(b => b.textContent?.includes('Ajouter sur ce créneau libre'))!;
    gapBtn.click();
    expect(gaps).toEqual([{ startDate: '2026-04-01', endDate: '2026-04-30' }]);
  });
});
