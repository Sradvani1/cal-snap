import {
  collection,
  doc,
  deleteDoc,
  deleteField,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { getFirestoreDb, getFirebaseStorage } from '@/lib/firebase/client';
import type { MealEntry } from '@/lib/models/meal-entry';
import {
  mealEntryDocToEntry,
  mealDocToEntry,
  mealEntryToDoc,
  parseMealEntryDoc,
} from '@/lib/models/meal-entry-doc';
import { mapValidFirestoreDocs } from '@/lib/models/validate-doc';
import { calendarDayRange, endOfLocalDayExclusive, startOfLocalDay } from '@/lib/dashboard/date-window';
import { isLoggableDate } from '@/lib/meal-log/log-date';
import { MealDateOutOfRangeError, MealNotFoundError } from '@/lib/repositories/meal-errors';

export function mealPhotoStoragePath(uid: string, mealId: string): string {
  return `users/${uid}/meals/${mealId}/photo.jpg`;
}

export async function uploadMealPhoto(
  uid: string,
  mealId: string,
  blob: Blob,
): Promise<string> {
  const path = mealPhotoStoragePath(uid, mealId);
  const storageRef = ref(getFirebaseStorage(), path);
  await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
  return path;
}

export async function createMeal(
  entry: MealEntry,
  db: Firestore = getFirestoreDb(),
): Promise<string> {
  if (!isLoggableDate(entry.timestamp)) {
    throw new MealDateOutOfRangeError();
  }
  const docRef = doc(db, 'users', entry.userId, 'meals', entry.id);
  await setDoc(docRef, mealEntryToDoc(entry));
  return entry.id;
}

export async function fetchMealsForCalendarDay(
  uid: string,
  day: Date,
  db: Firestore = getFirestoreDb(),
): Promise<MealEntry[]> {
  const { start, end } = calendarDayRange(day);
  const mealsRef = collection(db, 'users', uid, 'meals');
  const mealsQuery = query(
    mealsRef,
    where('timestamp', '>=', Timestamp.fromDate(start)),
    where('timestamp', '<', Timestamp.fromDate(end)),
    orderBy('timestamp'),
  );

  const snapshot = await getDocs(mealsQuery);
  return mapValidFirestoreDocs(
    snapshot.docs,
    'meals',
    (docId, raw) => mealDocToEntry(docId, raw),
  );
}

export async function fetchMealsInRange(
  uid: string,
  rangeStart: Date,
  rangeEndInclusive: Date,
  db: Firestore = getFirestoreDb(),
): Promise<MealEntry[]> {
  const start = startOfLocalDay(rangeStart);
  const end = endOfLocalDayExclusive(rangeEndInclusive);
  const mealsRef = collection(db, 'users', uid, 'meals');
  const mealsQuery = query(
    mealsRef,
    where('timestamp', '>=', Timestamp.fromDate(start)),
    where('timestamp', '<', Timestamp.fromDate(end)),
    orderBy('timestamp'),
  );

  const snapshot = await getDocs(mealsQuery);
  return mapValidFirestoreDocs(
    snapshot.docs,
    'meals',
    (docId, raw) => mealDocToEntry(docId, raw),
  );
}

export interface FetchedMeal {
  entry: MealEntry;
  createdAt: Timestamp;
}

export async function fetchMeal(
  uid: string,
  mealId: string,
  db: Firestore = getFirestoreDb(),
): Promise<FetchedMeal> {
  const docRef = doc(db, 'users', uid, 'meals', mealId);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) {
    throw new MealNotFoundError(mealId);
  }
  const data = parseMealEntryDoc(snapshot.id, snapshot.data());
  return {
    entry: mealEntryDocToEntry(snapshot.id, data),
    createdAt: data.createdAt,
  };
}

export async function updateMeal(
  entry: MealEntry,
  db: Firestore = getFirestoreDb(),
): Promise<void> {
  const docRef = doc(db, 'users', entry.userId, 'meals', entry.id);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) {
    throw new MealNotFoundError(entry.id);
  }
  const data = parseMealEntryDoc(snapshot.id, snapshot.data());
  const updatedEntry: MealEntry = {
    ...entry,
    photoStoragePath: entry.photoStoragePath ?? data.photoStoragePath,
    textDescription: entry.textDescription ?? data.textDescription,
    estimationNotes: entry.estimationNotes ?? data.estimationNotes,
  };
  await setDoc(docRef, mealEntryToDoc(updatedEntry, data.createdAt));
}

export async function deleteMeal(
  uid: string,
  mealId: string,
  db: Firestore = getFirestoreDb(),
): Promise<MealEntry> {
  const docRef = doc(db, 'users', uid, 'meals', mealId);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) {
    throw new MealNotFoundError(mealId);
  }

  const entry = mealDocToEntry(snapshot.id, snapshot.data());
  await deleteDoc(docRef);

  if (entry.photoStoragePath) {
    await deleteMealPhoto(entry.photoStoragePath);
  }

  return entry;
}

export async function deleteMealPhoto(path: string): Promise<void> {
  try {
    const storageRef = ref(getFirebaseStorage(), path);
    await deleteObject(storageRef);
  } catch (error) {
    console.warn('Failed to delete meal photo from Storage:', error);
  }
}

export async function setMealPhotoPath(
  uid: string,
  mealId: string,
  path: string,
  db: Firestore = getFirestoreDb(),
): Promise<void> {
  await updateDoc(doc(db, 'users', uid, 'meals', mealId), {
    photoStoragePath: path,
  });
}

/** Removes the link to the favorite this meal was logged from. */
export async function clearMealSourceFavoriteId(
  uid: string,
  mealId: string,
  db: Firestore = getFirestoreDb(),
): Promise<void> {
  await updateDoc(doc(db, 'users', uid, 'meals', mealId), {
    sourceFavoriteId: deleteField(),
  });
}

export async function getMealPhotoDownloadUrl(path: string): Promise<string> {
  const storageRef = ref(getFirebaseStorage(), path);
  return getDownloadURL(storageRef);
}

export async function fetchAllMeals(
  uid: string,
  sortAscending = true,
  db: Firestore = getFirestoreDb(),
): Promise<MealEntry[]> {
  const mealsRef = collection(db, 'users', uid, 'meals');
  const mealsQuery = query(
    mealsRef,
    orderBy('timestamp', sortAscending ? 'asc' : 'desc'),
  );

  const snapshot = await getDocs(mealsQuery);
  return mapValidFirestoreDocs(
    snapshot.docs,
    'meals',
    (docId, raw) => mealDocToEntry(docId, raw),
  );
}
