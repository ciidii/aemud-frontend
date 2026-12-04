import {Component} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {UiPageHeaderComponent} from './ui-page-header.component';

@Component({
  standalone: true,
  imports: [UiPageHeaderComponent],
  template: `
    <app-ui-page-header title="Paramétrage">
      <ng-container actions>
        <button type="button">Ajouter</button>
      </ng-container>
    </app-ui-page-header>
  `,
})
class PageHeaderHostComponent {}

describe('UiPageHeaderComponent actions alignment', () => {
  let fixture: ComponentFixture<PageHeaderHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageHeaderHostComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(PageHeaderHostComponent);
    fixture.detectChanges();
  });

  it('aligns header action buttons to the right on mobile and desktop viewports', () => {
    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    const actionsWrapper = btn.parentElement as HTMLElement;
    expect(actionsWrapper.className).toContain('justify-end');
    expect(actionsWrapper.className).toContain('w-full');
    expect(actionsWrapper.className).toContain('@lg:w-auto');
    expect(actionsWrapper.className).toContain('@lg:ml-auto');
  });
});
