import { TestBed } from '@angular/core/testing';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { FieldError } from './field-error';

describe('FieldError', () => {
  function render(errors: Record<string, unknown> | null, show = true): string {
    TestBed.configureTestingModule({ imports: [FieldError, getTranslocoTestingModule()] });
    const fixture = TestBed.createComponent(FieldError);
    fixture.componentRef.setInput('id', 'email-error');
    fixture.componentRef.setInput('errors', errors);
    fixture.componentRef.setInput('show', show);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent?.trim() ?? '';
  }

  it('renders nothing until the field should show errors', () => {
    expect(render({ required: true }, false)).toBe('');
  });

  it('translates the first error', () => {
    expect(render({ required: true, email: true })).toBe('This field is required.');
  });

  it('interpolates length limits', () => {
    expect(render({ minlength: { requiredLength: 8, actualLength: 3 } })).toBe(
      'Must be at least 8 characters.',
    );
  });

  it('shows server-side messages by translation key', () => {
    expect(render({ server: 'errors.EMAIL_ALREADY_REGISTERED' })).toBe(
      'An account with this email already exists.',
    );
  });

  it('interpolates numeric minimums', () => {
    expect(render({ min: { min: 1, actual: 0 } })).toBe('Must be at least 1.');
  });

  it('interpolates numeric maximums', () => {
    expect(render({ max: { max: 60, actual: 99 } })).toBe('Must be at most 60.');
  });

  it('shows the end-after-start rule', () => {
    expect(render({ endsAfterStart: true })).toBe('Must be after the start time.');
  });

  it('shows the URL rule', () => {
    expect(render({ url: true })).toBe('Enter a valid https:// address.');
  });
});
