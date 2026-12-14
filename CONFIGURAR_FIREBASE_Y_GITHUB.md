# ChessTramp · Firebase + GitHub Pages

ChessTramp funciona **al 100 % en local** sin configurar nada: perfil, Elo, puzzles,
variantes, análisis y partidas contra bots se guardan en `localStorage`.

Firebase solo es necesario para:

- Cuentas (Google / email y contraseña)
- Amigos por código
- Salas privadas 1vs1 en tiempo real
- Ranking global

Todo lo demás sigue funcionando aunque Firebase esté vacío o sin conexión.

---

## 1. Crear el proyecto (5 minutos)

1. Entra en <https://console.firebase.google.com> y pulsa **Agregar proyecto**.
2. Ponle un nombre, por ejemplo `chesstramp`. Puedes desactivar Google Analytics.
3. En el menú izquierdo abre **Compilación → Authentication** → **Comenzar**.
4. Activa estos proveedores:
   - **Email/Password**
   - **Google** (elige un correo de asistencia)
5. Abre **Compilación → Firestore Database** → **Crear base de datos**.
   - Elige una ubicación cercana (por ejemplo `eur3` o `southamerica-east1`).
   - Selecciona **Modo de producción**.

---

## 2. Copiar la configuración al proyecto

1. En Firebase abre **Configuración del proyecto** (rueda dentada) → **General**.
2. Baja hasta **Tus apps** → **Web** (`</>`) → registra una app llamada `ChessTramp`.
3. Copia el objeto que aparece:

```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "chesstramp.firebaseapp.com",
  projectId: "chesstramp",
  storageBucket: "chesstramp.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};
```

4. Abre `firebase-config.js` en la carpeta de ChessTramp y pega tus valores:

```js
export const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "chesstramp.firebaseapp.com",
  projectId: "chesstramp",
  storageBucket: "chesstramp.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};

export const firebaseVersion = "10.12.2";

export const firebaseEnabled = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);
```

> Los datos de `firebaseConfig` **no son secretos**. La seguridad real está en las
> reglas de Firestore y en los dominios autorizados.

5. Recarga ChessTramp. El botón de la esquina superior debe pasar de **Local** a **Nube · entrar**.

---

## 3. Reglas de Firestore

En **Firestore Database → Reglas**, pega esto y publica:

```
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    function signedIn() {
      return request.auth != null;
    }

    function isSelf(uid) {
      return signedIn() && request.auth.uid == uid;
    }

    // Perfiles públicos para ranking, amigos y búsqueda por código.
    match /users/{uid} {
      allow read: if signedIn();
      allow create: if isSelf(uid)
        && request.resource.data.uid == uid;
      allow update: if isSelf(uid)
        && request.resource.data.uid == uid;
      allow delete: if false;
    }

    // Salas privadas 1vs1.
    match /rooms/{roomId} {
      // Necesario para buscar una sala por su código de 6 caracteres.
      allow list: if signedIn();

      allow get: if signedIn()
        && (resource.data.hostUid == request.auth.uid
            || resource.data.guestUid == request.auth.uid
            || resource.data.status == 'waiting');

      allow create: if signedIn()
        && request.resource.data.hostUid == request.auth.uid
        && request.resource.data.guestUid == null
        && request.resource.data.status == 'waiting';

      allow update: if signedIn()
        && (
          resource.data.hostUid == request.auth.uid
          || resource.data.guestUid == request.auth.uid
          || (resource.data.status == 'waiting'
              && request.resource.data.guestUid == request.auth.uid)
        );

      allow delete: if false;
    }
  }
}
```

Notas:

- Las reglas permiten leer perfiles a cualquier usuario autenticado para poder
  buscar amigos por código y mostrar el ranking.
- Las salas solo las puede leer/actualizar el anfitrión, el invitado o alguien
  que va a entrar mientras siguen en estado `waiting`.
- No se permite borrar usuarios ni salas desde el cliente.

---

## 4. Autorizar el dominio de GitHub Pages

En **Authentication → Settings → Authorized domains** añade:

```
TUUSUARIO.github.io
```

Sin esto, Google Sign-In y el correo funcionarán en local pero fallarán en Pages.

---

## 5. Publicar en GitHub Pages

### Opción A · Desde la web de GitHub (la más simple)

1. Crea un repositorio nuevo, por ejemplo `chesstramp`.
2. Sube **el contenido** de la carpeta `ChessTramp` (no la carpeta padre):
   `index.html`, `app.js`, `style.css`, `lib/`, `engine/`, `pieces/`, `data/`, etc.
3. Ve a **Settings → Pages**.
4. En **Build and deployment** elige:
   - **Source:** Deploy from a branch
   - **Branch:** `main`
   - **Folder:** `/ (root)`
5. Pulsa **Save** y espera 1–2 minutos.
6. Tu URL será:

```
https://TUUSUARIO.github.io/chesstramp/
```

> El archivo `.nojekyll` ya está incluido para que GitHub Pages no procese las
> carpetas con Jekyll.

### Opción B · Desde Git en PowerShell

```powershell
cd "C:\Users\DETPC\Desktop\AprenderCodigo\ChessTramp"
git init
git add .
git commit -m "ChessTramp"
git branch -M main
git remote add origin https://github.com/TUUSUARIO/chesstramp.git
git push -u origin main
```

Después activa Pages en **Settings → Pages** como en la opción A.

---

## 6. Comprobar que todo va

1. Abre la URL de Pages.
2. Pulsa **Nube · entrar** y crea una cuenta o usa Google.
3. En **Amigos** copia tu código de 6 caracteres.
4. En otro navegador (o ventana privada) entra con otra cuenta, pega el código
   y pulsa **Agregar**.
5. Ve a **Jugar → Online 1vs1**, crea una sala `10+0` y comparte el código.
6. El otro jugador entra con el código. La partida sincroniza jugadas, reloj y
   Elo (K=32) al terminar.

### Si algo no carga

- **“Firebase no cargó”**: revisa `firebase-config.js`, que el proyecto exista y
  que tengas internet (el SDK se carga desde `gstatic.com`).
- **`auth/unauthorized-domain`**: falta añadir `TUUSUARIO.github.io` en
  dominios autorizados.
- **`permission-denied`**: publica las reglas del punto 3.
- **No aparece el ranking**: necesitas al menos dos cuentas con partidas.
- **El motor no arranca**: usa `INICIAR_CHESSTRAMP.bat` o un servidor HTTP.
  Abrir `index.html` con doble clic (`file://`) bloquea los Workers y el WASM.

---

## 7. Seguridad y límites conocidos

- El Elo se calcula en el cliente y se escribe en Firestore. Un usuario técnico
  podría manipular sus propios datos; para un entorno competitivo real habría
  que mover el cálculo a Cloud Functions y validar las partidas en el servidor.
- ChessTramp no guarda el historial completo de las salas más allá de la partida
  actual. Las partidas contra bots y los puzzles sí quedan en tu perfil local.
- El SDK de Firebase se carga solo cuando `firebase-config.js` tiene datos. Sin
  internet, el modo local sigue funcionando.

---

## 8. Coste

Firebase tiene un plan gratuito **Spark** más que suficiente para pruebas y
grupos pequeños: Authentication ilimitado en proveedores básicos, Firestore con
1 GiB de almacenamiento y 50 000 lecturas diarias. Para un uso intensivo, revisa
los límites actuales en la consola.
