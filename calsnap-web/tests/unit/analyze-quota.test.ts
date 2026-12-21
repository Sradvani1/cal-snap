import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAdminFirestore: vi.fn(),
}));

vi.mock('@/lib/firebase/admin', () => ({
  getAdminFirestore: mocks.getAdminFirestore,
}));

import {
  AnalyzeQuotaExceededError,
  analyzeQuotaDocId,
  canConsumeAnalyzeQuota,
  consumeAnalyzeQuota,
  MAX_ANALYSES_PER_USER_PER_DAY,
} from '@/lib/api/analyze-quota';

function fakeDb(existingCount?: number) {
  const set = vi.fn();
  const doc = vi.fn(() => ({ path: 'quota-doc' }));
  const runTransaction = vi.fn(
    async (handler: (transaction: unknown) => Promise<void>) => {
      const transaction = {
        get: vi.fn().mockResolvedValue(
          existingCount === undefined
            ? { exists: false }
            : { exists: true, data: () => ({ count: existingCount }) },
        ),
        set,
      };
      return handler(transaction);
    },
  );
  return {
    db: { collection: () => ({ doc }), runTransaction },
    set,
    runTransaction,
  };
}

describe('analyze quota', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('keys the quota document by Pacific day and uid', () => {
    expect(analyzeQuotaDocId('user-1', new Date('2026-08-21T06:59:59Z'))).toBe(
      '2026-08-20_user-1',
    );
    expect(analyzeQuotaDocId('user-1', new Date('2026-08-21T07:00:00Z'))).toBe(
      '2026-08-21_user-1',
    );
  });

  it('allows counts below the limit', () => {
    expect(canConsumeAnalyzeQuota(undefined)).toBe(true);
    expect(canConsumeAnalyzeQuota(0)).toBe(true);
    expect(canConsumeAnalyzeQuota(MAX_ANALYSES_PER_USER_PER_DAY - 1)).toBe(true);
    expect(canConsumeAnalyzeQuota(MAX_ANALYSES_PER_USER_PER_DAY)).toBe(false);
    expect(canConsumeAnalyzeQuota(MAX_ANALYSES_PER_USER_PER_DAY + 5)).toBe(false);
  });

  it('increments the daily counter when under the limit', async () => {
    const { db, set } = fakeDb(3);
    mocks.getAdminFirestore.mockReturnValue(db);

    await consumeAnalyzeQuota('user-1');

    expect(set).toHaveBeenCalledWith(
      { path: 'quota-doc' },
      expect.objectContaining({
        count: expect.anything(),
        expiresAt: expect.anything(),
      }),
      { merge: true },
    );
  });

  it('rejects without writing when the limit is reached', async () => {
    const { db, set } = fakeDb(MAX_ANALYSES_PER_USER_PER_DAY);
    mocks.getAdminFirestore.mockReturnValue(db);

    await expect(consumeAnalyzeQuota('user-1')).rejects.toBeInstanceOf(
      AnalyzeQuotaExceededError,
    );
    expect(set).not.toHaveBeenCalled();
  });
});
