import { describe, expect, it } from 'vitest';
import { errorRetryAction } from '@/lib/scanner/error-retry-action';

describe('errorRetryAction', () => {
  it('discards input that can no longer be reused', () => {
    expect(errorRetryAction('photoPrep')).toBe('discard');
  });

  it('returns to capture, keeping input, when food was unrecognizable', () => {
    expect(errorRetryAction('unrecognizable')).toBe('capture');
  });

  it('retries the same input for transient failures', () => {
    expect(errorRetryAction('offline')).toBe('retry');
    expect(errorRetryAction('api')).toBe('retry');
    expect(errorRetryAction('parse')).toBe('retry');
  });
});
