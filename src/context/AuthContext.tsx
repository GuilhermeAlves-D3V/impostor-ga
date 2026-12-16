"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getRedirectResult,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInAnonymously,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
} from "@/lib/firebase";
import {
  deleteUserProfile,
  ensureUserProfile,
  updateUserEmail,
} from "@/lib/user-service";
import type { UserProfile } from "@/types/game";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  isGuest: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  configured: false,
  loading: true,
  firebaseUser: null,
  profile: null,
  isGuest: true,
  authError: null,
  signInWithGoogle: async () => {},
  signInWithEmail: async () => {},
  registerWithEmail: async () => {},
  signOut: async () => {},
  deleteAccount: async () => {},
  clearError: () => {},
});

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email ou palavra-passe inválidos.";
    case "auth/email-already-in-use":
      return "Já existe uma conta com este email. Usa 'Entrar' em vez de 'Criar Conta'.";
    case "auth/weak-password":
      return "A palavra-passe deve ter pelo menos 6 caracteres.";
    case "auth/popup-closed-by-user":
      return "Janela da Google fechada antes de concluir o login.";
    case "auth/popup-blocked":
      return "O browser bloqueou a janela pop-up. A tentar redirecionar...";
    case "auth/unauthorized-domain":
      return "Este domínio não está autorizado no Firebase Authentication.";
    case "auth/operation-not-allowed":
      return "Este método de autenticação não está ativo no Firebase Console.";
    case "auth/network-request-failed":
      return "Sem ligação à internet. Verifica a tua rede.";
    case "auth/internal-error":
      return "Erro interno ao contactar a Google. Verifica se as cookies de terceiros estão ativas.";
    default:
      return err instanceof Error ? err.message : "Erro ao autenticar.";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [loading, setLoading] = useState(configured);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const autoGuestInFlightRef = useRef(false);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    const db = getFirebaseDb();
    if (!auth || !db) {
      setLoading(false);
      return;
    }

    getRedirectResult(auth)
      .then(async (res) => {
        if (res?.user?.email) {
          await updateUserEmail(res.user.uid, res.user.email);
        }
      })
      .catch((err) => {
        setAuthError(formatAuthError(err));
      });

    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!user) {
        setFirebaseUser(null);
        setIsGuest(true);
        setProfile(null);
        if (!autoGuestInFlightRef.current) {
          autoGuestInFlightRef.current = true;
          signInAnonymously(auth)
            .catch((err) => {
              setAuthError(formatAuthError(err));
              setLoading(false);
            })
            .finally(() => {
              autoGuestInFlightRef.current = false;
            });
        }
        return;
      }

      setFirebaseUser(user);
      setIsGuest(Boolean(user.isAnonymous));

      try {
        const ensured = await ensureUserProfile(user);
        setProfile(ensured);
        unsubProfile = onSnapshot(doc(db, "users", user.uid), (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setProfile({
              ...ensured,
              ...data,
              customDecks: Array.isArray(data.customDecks)
                ? data.customDecks
                : [],
              recordedMatchIds: Array.isArray(data.recordedMatchIds)
                ? data.recordedMatchIds
                : [],
            });
          }
        });
      } catch (err) {
        setAuthError(formatAuthError(err));
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, [configured]);

  const signInWithGoogle = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    setAuthError(null);

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    try {
      if (auth.currentUser?.isAnonymous) {
        try {
          const result = await linkWithPopup(auth.currentUser, provider);
          if (result.user.email) {
            await updateUserEmail(result.user.uid, result.user.email);
          }
          setFirebaseUser(result.user);
          setIsGuest(Boolean(result.user.isAnonymous));
          return;
        } catch (linkErr) {
          const code = (linkErr as { code?: string })?.code ?? "";
          if (
            code === "auth/credential-already-in-use" ||
            code === "auth/email-already-in-use"
          ) {
            const credential = GoogleAuthProvider.credentialFromError(
              linkErr as Parameters<typeof GoogleAuthProvider.credentialFromError>[0]
            );
            if (credential) {
              await signInWithCredential(auth, credential);
              return;
            }
            await signInWithPopup(auth, provider);
            return;
          }
          if (
            code === "auth/popup-blocked" ||
            code === "auth/operation-not-supported-in-this-environment"
          ) {
            await signInWithRedirect(auth, provider);
            return;
          }
          throw linkErr;
        }
      }

      const result = await signInWithPopup(auth, provider);
      if (result.user.email) {
        await updateUserEmail(result.user.uid, result.user.email);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/operation-not-supported-in-this-environment"
      ) {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirErr) {
          setAuthError(formatAuthError(redirErr));
          throw redirErr;
        }
      }
      setAuthError(formatAuthError(err));
      throw err;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    }
  }, []);

  const registerWithEmail = useCallback(
    async (email: string, password: string) => {
      const auth = getFirebaseAuth();
      if (!auth) return;
      setAuthError(null);
      const cleanEmail = email.trim();
      try {
        if (auth.currentUser?.isAnonymous) {
          const cred = EmailAuthProvider.credential(cleanEmail, password);
          const linked = await linkWithCredential(auth.currentUser, cred);
          await updateUserEmail(linked.user.uid, cleanEmail);
          setFirebaseUser(linked.user);
          setIsGuest(Boolean(linked.user.isAnonymous));
          return;
        }
        await createUserWithEmailAndPassword(auth, cleanEmail, password);
      } catch (err) {
        setAuthError(formatAuthError(err));
        throw err;
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    setAuthError(null);
    await firebaseSignOut(auth);
  }, []);

  const deleteAccount = useCallback(async () => {
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (!auth || !user) return;
    setAuthError(null);

    try {
      await deleteUserProfile(user.uid);
      try {
        window.localStorage.removeItem("ga-impostor-profile-setup");
        window.localStorage.removeItem("ga-impostor-pwa-dismissed");
      } catch {
        // ignore storage errors
      }
      try {
        await deleteUser(user);
      } catch (delErr) {
        const code = (delErr as { code?: string })?.code ?? "";
        if (code === "auth/requires-recent-login") {
          const isGoogleUser = user.providerData.some(
            (p) => p.providerId === "google.com"
          );
          if (isGoogleUser) {
            await reauthenticateWithPopup(user, new GoogleAuthProvider());
            await deleteUser(user);
            return;
          }
          await firebaseSignOut(auth);
          const msg =
            "Os teus dados foram apagados. Por segurança, volta a entrar se quiseres remover também o login de email.";
          setAuthError(msg);
          throw new Error(msg);
        }
        throw delErr;
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    }
  }, []);

  const clearError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        firebaseUser,
        profile,
        isGuest,
        authError,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        signOut,
        deleteAccount,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
