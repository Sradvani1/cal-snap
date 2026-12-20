import type { ScannerErrorKind } from '@/lib/scanner/use-meal-scanner';

/**
 * Action the error banner's retry button should take for a given error kind.
 * - `retry`: re-run analysis with the same input.
 * - `capture`: return to the capture screen keeping the current input, so
 *   the user can change the photo/description and try again.
 * - `discard`: reset to capture (the current input can't be reused, e.g. a
 *   photo that failed preparation).
 */
export type ErrorRetryAction = 'retry' | 'discard' | 'capture';

export function errorRetryAction(error: ScannerErrorKind): ErrorRetryAction {
  switch (error) {
    case 'photoPrep':
      return 'discard';
    case 'unrecognizable':
      return 'capture';
    default:
      return 'retry';
  }
}
