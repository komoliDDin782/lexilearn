import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, auth, authReady } from "./firebase";

async function getUserDocRef() {
  await authReady;
  const user = auth.currentUser;
  if (!user) throw new Error("You must be logged in.");
  return doc(db, "users", user.uid);
}

export async function saveBannerUrl(url) {
  const ref = await getUserDocRef();
  await setDoc(
    ref,
    {
      bannerURL: url,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

export async function getBannerUrl() {
  const ref = await getUserDocRef();
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data().bannerURL || "" : "";
}