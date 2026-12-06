
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  updateProfile,
  onAuthStateChanged
} from "firebase/auth";

import { auth, authReady } from "./firebase";

const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: "select_account"
});

export async function registerWithEmail(name, email, password) {
  await authReady;

  const result = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  await updateProfile(result.user, {
    displayName: name.trim()
  });

  return result.user;
}

export async function loginWithEmail(email, password) {
  await authReady;

  const result = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  return result.user;
}

export async function loginWithGoogle() {
  await authReady;

  const result = await signInWithPopup(
    auth,
    googleProvider
  );

  return result.user;
}

export async function logout() {
  await authReady;
  return signOut(auth);
}

export function observeAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function getCurrentUser() {
  await authReady;
  return auth.currentUser;
}
