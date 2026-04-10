import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAol8k6udG96cVCBccTQZe-K_VTlaNeqB8",
  authDomain: "linkhub-saas.firebaseapp.com",
  projectId: "linkhub-saas",
  storageBucket: "linkhub-saas.firebasestorage.app",
  messagingSenderId: "837375974646",
  appId: "1:837375974646:web:456347d7b25117891ea0d7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
