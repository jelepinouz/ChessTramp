/*
 * ChessTramp · Configuración de Firebase (opcional)
 * -------------------------------------------------
 * Pega aquí los datos de tu proyecto de Firebase. Mientras estén vacíos,
 * ChessTramp funciona al 100% en Modo Local (localStorage).
 *
 * Los valores NO son secretos: la seguridad real vive en las Reglas de Firestore.
 * Guía completa: CONFIGURAR_FIREBASE_Y_GITHUB.md
 */
export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

export const firebaseVersion = "10.12.2";

export const firebaseEnabled = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);
