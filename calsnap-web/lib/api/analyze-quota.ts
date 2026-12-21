import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { pacificDateKey } from '@/lib/usage/day-key';

export const MAX_ANALYSES_PER_USER_PER_DAY = 20;

const QUOTA_COLLECTION = 'internalAnalyzeQuota';
const QUOTA_RETENTION_DAYS = 3;

export class AnalyzeQuotaExceededError extends Error {
  constructor() {
    super('Daily meal analysis limit reached');
    this.name = 'AnalyzeQuotaExceededError';
  }
}

export function analyzeQuotaDocId(uid: string, date = new Date()): string {
  return `${pacificDateKey(date)}_${uid}`;
}

export function canConsumeAnalyzeQuota(
  acceptedCount: unknown,
  limit = MAX_ANALYSES_PER_USER_PER_DAY,
): boolean {
  return typeof acceptedCount !== 'number' || acceptedCount < limit;
}

/**
 * Counts one analysis for the user's current day, throwing
 * `AnalyzeQuotaExceededError` when the daily limit is already reached.
 */
export async function consumeAnalyzeQuota(
  uid: string,
  limit = MAX_ANALYSES_PER_USER_PER_DAY,
): Promise<void> {
  const db = getAdminFirestore();
  const quotaRef = db.collection(QUOTA_COLLECTION).doc(analyzeQuotaDocId(uid));

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(quotaRef);
    const acceptedCount = snapshot.exists ? snapshot.data()?.count : 0;
    if (!canConsumeAnalyzeQuota(acceptedCount, limit)) {
      throw new AnalyzeQuotaExceededError();
    }

    transaction.set(
      quotaRef,
      {
        count: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
        expiresAt: Timestamp.fromMillis(Date.now() + QUOTA_RETENTION_DAYS * 86_400_000),
      },
      { merge: true },
    );
  });
}
