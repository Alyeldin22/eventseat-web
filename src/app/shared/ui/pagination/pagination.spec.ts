import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { Pagination } from './pagination';

describe('Pagination', () => {
  let fixture: ComponentFixture<Pagination>;
  let el: HTMLElement;
  let emitted: number[];

  function render(page: number, totalPages: number): void {
    fixture.componentRef.setInput('page', page);
    fixture.componentRef.setInput('totalPages', totalPages);
    fixture.detectChanges();
  }

  const button = (id: string) => el.querySelector<HTMLButtonElement>(`[data-testid=${id}]`);

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Pagination, getTranslocoTestingModule()] });
    fixture = TestBed.createComponent(Pagination);
    el = fixture.nativeElement as HTMLElement;
    emitted = [];
    fixture.componentInstance.pageChange.subscribe((page) => emitted.push(page));
  });

  it('is hidden for a single page', () => {
    render(1, 1);
    expect(el.querySelector('nav')).toBeNull();
  });

  it('disables previous on the first page and emits the next page', () => {
    render(1, 3);

    expect(button('page-previous')?.disabled).toBeTrue();
    expect(el.textContent).toContain('Page 1 of 3');
    button('page-next')?.click();
    expect(emitted).toEqual([2]);
  });

  it('disables next on the last page', () => {
    render(3, 3);

    expect(button('page-next')?.disabled).toBeTrue();
    button('page-previous')?.click();
    expect(emitted).toEqual([2]);
  });
});
