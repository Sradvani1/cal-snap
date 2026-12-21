import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firebase/client';
import type { MealEntry } from '@/lib/models/meal-entry';
import {
  autoFavoriteName,
  favoriteEntryToDoc,
  favoriteDocToEntry,
} from '@/lib/models/favorite-meal-doc';
import { foodItemToDoc } from '@/lib/models/food-item-doc';
import type { FavoriteMeal } from '@/lib/models/favorite-meal';
import { mapValidFirestoreDocs } from '@/lib/models/validate-doc';

export async function fetchFavorites(
  uid: string,
  db: Firestore = getFirestoreDb(),
): Promise<FavoriteMeal[]> {
  const ref = collection(db, 'users', uid, 'favorites');
  const snapshot = await getDocs(ref);
  const result = mapValidFirestoreDocs(
    snapshot.docs,
    'favorites',
    (docId, raw) => favoriteDocToEntry(docId, raw),
  );
  result.sort((a, b) => {
    const useDiff = (b.useCount ?? 0) - (a.useCount ?? 0);
    if (useDiff !== 0) return useDiff;
    const lastA = a.lastUsedAt?.getTime() ?? 0;
    const lastB = b.lastUsedAt?.getTime() ?? 0;
    if (lastB !== lastA) return lastB - lastA;
    // Oldest first: new (never-used) favorites land at the very bottom
    // and only climb once logged.
    return a.createdAt.getTime() - b.createdAt.getTime();
  });
  return result;
}

export async function logFavorite(
  uid: string,
  favoriteId: string,
  db: Firestore = getFirestoreDb(),
): Promise<void> {
  const docRef = doc(db, 'users', uid, 'favorites', favoriteId);
  const now = Timestamp.fromDate(new Date());
  await updateDoc(docRef, {
    useCount: increment(1),
    lastUsedAt: now,
    updatedAt: now,
  });
}

export interface SaveFavoriteResult {
  id: string;
  created: boolean;
}

export async function saveFavorite(
  uid: string,
  meal: MealEntry,
  db: Firestore = getFirestoreDb(),
): Promise<SaveFavoriteResult> {
  const favoritesRef = collection(db, 'users', uid, 'favorites');

  // Dedupe by identity: if this meal was logged from an existing favorite,
  // that favorite already covers it.
  if (meal.sourceFavoriteId) {
    const sourceSnap = await getDoc(doc(favoritesRef, meal.sourceFavoriteId));
    if (sourceSnap.exists()) {
      return { id: sourceSnap.id, created: false };
    }
  }

  // Dedupe by origin meal: a favorite created from this meal already exists.
  const existingSnap = await getDocs(
    query(favoritesRef, where('originalMealId', '==', meal.id), limit(1)),
  );
  if (!existingSnap.empty) {
    return { id: existingSnap.docs[0].id, created: false };
  }

  // Deterministic ID: concurrent saves for the same meal converge on one doc.
  const id = meal.id;
  const now = new Date();
  const entry: FavoriteMeal = {
    id,
    userId: uid,
    originalMealId: meal.id,
    name: autoFavoriteName(meal.items),
    mealType: meal.mealType,
    totalCalories: meal.totalCalories,
    totalProteinG: meal.totalProteinG,
    totalCarbsG: meal.totalCarbsG,
    totalFatG: meal.totalFatG,
    totalFiberG: meal.totalFiberG,
    items: meal.items,
    useCount: 0,
    lastUsedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  const docRef = doc(db, 'users', uid, 'favorites', id);
  await setDoc(docRef, favoriteEntryToDoc(entry));
  return { id, created: true };
}

/** Keeps a favorite in sync with the final content of the meal logged from it. */
export async function updateFavoriteFromMeal(
  uid: string,
  favoriteId: string,
  meal: MealEntry,
  db: Firestore = getFirestoreDb(),
): Promise<void> {
  await updateDoc(doc(db, 'users', uid, 'favorites', favoriteId), {
    mealType: meal.mealType,
    totalCalories: meal.totalCalories,
    totalProteinG: meal.totalProteinG,
    totalCarbsG: meal.totalCarbsG,
    totalFatG: meal.totalFatG,
    totalFiberG: meal.totalFiberG,
    items: meal.items.map(foodItemToDoc),
    updatedAt: Timestamp.fromDate(new Date()),
  });
}

export async function updateFavoriteName(
  uid: string,
  favoriteId: string,
  name: string,
  db: Firestore = getFirestoreDb(),
): Promise<void> {
  const docRef = doc(db, 'users', uid, 'favorites', favoriteId);
  await updateDoc(docRef, { name, updatedAt: Timestamp.fromDate(new Date()) });
}

export async function deleteFavorite(
  uid: string,
  favoriteId: string,
  db: Firestore = getFirestoreDb(),
): Promise<void> {
  const docRef = doc(db, 'users', uid, 'favorites', favoriteId);
  await deleteDoc(docRef);
}
