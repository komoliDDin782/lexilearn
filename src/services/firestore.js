
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
  Timestamp,
  runTransaction
} from "firebase/firestore";

import { auth, authReady, db } from "./firebase";

async function getVocabularyCollection() {
  await authReady;

  const user = auth.currentUser;

  if (!user) {
    throw new Error("You must be logged in.");
  }

  return collection(db, "users", user.uid, "vocabulary");
}

// Calculate a future date using calendar days.
function getFutureDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return Timestamp.fromDate(date);
}

// Add a new vocabulary word.
export async function addVocabularyWord({
  english,
  translation,
  example = ""
}) {
  const cleanEnglish = english.trim();
  const cleanTranslation = translation.trim();

  if (!cleanEnglish || !cleanTranslation) {
    throw new Error("Both word and translation are required.");
  }

  const vocabulary = await getVocabularyCollection();

  return addDoc(vocabulary, {
    english: cleanEnglish,
    translation: cleanTranslation,
    example: example.trim(),

    stage: 0,
    status: "learning",

    correctReviews: 0,
    incorrectReviews: 0,

    createdAt: serverTimestamp(),
    nextReviewAt: Timestamp.now(),
    learnedAt: null
  });
}

// Listen for vocabulary changes.
export async function subscribeToVocabulary(callback, onError) {
  const vocabulary = await getVocabularyCollection();

  const vocabularyQuery = query(
    vocabulary,
    orderBy("createdAt", "desc")
  );

  return onSnapshot(
    vocabularyQuery,
    (snapshot) => {
      const words = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
      }));

      callback(words);
    },
    onError
  );
}

// Update a vocabulary word.
export async function updateVocabularyWord(wordId, changes) {
  const vocabulary = await getVocabularyCollection();

  return updateDoc(
    doc(vocabulary, wordId),
    changes
  );
}

// Record a correct or incorrect revision.
export async function recordVocabularyReview(wordId, isCorrect) {
  const vocabulary = await getVocabularyCollection();
  const wordRef = doc(vocabulary, wordId);

  // Intervals after successful revisions.
const reviewIntervals = [1, 2, 7, 14];

  return runTransaction(db, async (transaction) => {
    const wordSnapshot = await transaction.get(wordRef);

    if (!wordSnapshot.exists()) {
      throw new Error("This vocabulary word no longer exists.");
    }

    const word = wordSnapshot.data();

    if (word.status === "learned") {
      throw new Error("This word has already been learned.");
    }

    const currentStage = Number(word.stage ?? 0);
    const correctReviews = Number(word.correctReviews ?? 0);
    const incorrectReviews = Number(word.incorrectReviews ?? 0);

if (!isCorrect) {
  transaction.update(wordRef, {
    stage: 0,
    status: "learning",
    incorrectReviews: incorrectReviews + 1,
    nextReviewAt: getFutureDate(1),
    learnedAt: null
  });

  return {
    correct: false,
    learned: false,
    nextStage: 0,
    daysUntilNextReview: 1
  };
}

    // The final successful revision marks the word as learned.
    if (currentStage >= 4) {
      transaction.update(wordRef, {
        correctReviews: correctReviews + 1,
        status: "learned",
        nextReviewAt: null,
        learnedAt: serverTimestamp()
      });

      return {
        correct: true,
        learned: true
      };
    }

    const nextStage = currentStage + 1;
    const daysUntilNextReview = reviewIntervals[currentStage];

    transaction.update(wordRef, {
      correctReviews: correctReviews + 1,
      stage: nextStage,
      nextReviewAt: getFutureDate(daysUntilNextReview)
    });

    return {
      correct: true,
      learned: false,
      nextStage,
      daysUntilNextReview
    };
  });
}

// Delete a vocabulary word.
export async function deleteVocabularyWord(wordId) {
  const vocabulary = await getVocabularyCollection();

  return deleteDoc(
    doc(vocabulary, wordId)
  );
}
