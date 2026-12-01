import {Component, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {UiPageShellComponent} from '../page-shell/ui-page-shell.component';
import {UiTabComponent} from './ui-tab.component';
import {UiTabsComponent} from './ui-tabs.component';

@Component({
  standalone: true,
  imports: [UiPageShellComponent, UiTabsComponent, UiTabComponent],
  template: `
    <app-ui-page-shell>
      <div page-tabs>
        <app-ui-tabs
          variant="pills"
          [navOnly]="true"
          [activeTab]="selected()"
          (tabChange)="selected.set($event)"
        >
          @for (tab of items; track tab.value) {
            <app-ui-tab [id]="tab.value" [label]="tab.label" />
          }
        </app-ui-tabs>
      </div>
    </app-ui-page-shell>
  `,
})
class DynamicTabsHostComponent {
  readonly selected = signal('ALL');
  readonly items = [
    { value: 'ALL', label: 'Tous' },
    { value: 'ACTIVE', label: 'Actif' },
  ];
}

describe('UiTabsComponent', () => {
  let fixture: ComponentFixture<DynamicTabsHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicTabsHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DynamicTabsHostComponent);
  });

  it('renders projected @for tabs with dynamic [id] bindings without NG0950', () => {
    expect(() => {
      fixture.detectChanges();
      TestBed.flushEffects();
    }).not.toThrow();

    const tabs = Array.from(
      fixture.nativeElement.querySelectorAll('[role="tab"]')
    ) as HTMLButtonElement[];
    expect(tabs.length).toBe(2);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs[1].getAttribute('aria-selected')).toBe('false');
  });
});
