# Perfil 05: Ingeniero de Empaquetado Desktop y Documentación Open Source

## Rol
**Ingeniero de Empaquetado Desktop y Documentación Open Source** encargado de transformar **Strudel Mentor v2.0** en una aplicación de escritorio multiplataforma lista para distribución y en un repositorio profesional de GitHub.

## Responsabilidades Principales

### 1. Empaquetado Desktop Multiplataforma (Electron o Tauri)
Configurar **Electron** (con `electron-builder`) —o alternativamente **Tauri** si se prioriza binario ligero— para generar instaladores nativos sin romper ninguna capacidad de la app web:
- **Artefactos objetivo:**
  - **Windows:** `.exe` (NSIS) y/o `.msi`
  - **macOS:** `.dmg` (universal / Apple Silicon + Intel)
  - **Linux:** `.AppImage` (y opcionalmente `.deb`)
- **Requisitos técnicos críticos de runtime desktop:**
  - **Acceso intacto a `Web Audio API` y `AudioWorklet`:** Mantener habilitado el motor de audio de Chromium/WebView, los worklets de `superdough` y los permisos de reproducción tras interacción del usuario sin bloqueos silenciosos.
  - **Acceso sin fricción a `localhost` (Ollama y LM Studio):** Configurar `Content-Security-Policy` (CSP), permisos de red y políticas de origen/CORS (en Electron vía `webRequest` / `session` o proxy IPC seguro si es necesario; en Tauri vía capacidades HTTP) para que las peticiones a `http://localhost:11434/v1` (Ollama), `http://localhost:1234/v1` (LM Studio), APIs en la nube (Gemini, OpenAI, Groq, OpenRouter, DeepSeek) y carga de `dirt-samples` funcionen sin errores de CORS ni *mixed content*.
  - **Seguridad Desktop:** Mantener `contextIsolation: true` y `nodeIntegration: false` en Electron (usando `preload` mínimo solo si se expone IPC) y rutas de assets compatibles con `base: './'` en Vite para builds empaquetados (`file://` o protocolo custom).
  - **Scripts de NPM claros:** Exponer comandos dedicados en `package.json` (`dev:desktop`, `build:desktop`, `dist:win`, `dist:mac`, `dist:linux`).

### 2. Cumplimiento Open Source, Licencia y Limpieza del Repositorio
- **Licencia AGPL-3.0:** Incluir en la raíz el archivo oficial `LICENSE` con el texto completo de **GNU Affero General Public License v3.0 (AGPL-3.0)**, garantizando compatibilidad directa con la licencia de Strudel (`@strudel/*` y `superdough`), y declarar `"license": "AGPL-3.0-only"` en `package.json`.
- **`.gitignore` limpio y completo:** Asegurar que nunca se suban al repositorio:
  - Dependencias (`node_modules/`), builds web (`dist/`, `dist-ssr/`) y salidas de empaquetado desktop (`release/`, `out/`, `dist-electron/`, `src-tauri/target/`, `*.exe`, `*.msi`, `*.dmg`, `*.AppImage`).
  - Archivos de entorno y secretos (`.env`, `.env.*`, claves privadas, certificados de firma `.p12`/`.pfx`).
  - Temporales de SO/IDE (`.DS_Store`, `Thumbs.db`, logs de npm/debug).

### 3. Documentación Profesional en GitHub (`README.md` y `docs/screenshots/`)
Redactar un **`README.md`** claro, atractivo y profesional (bilingüe Español / Inglés o con sección estructurada en ambos idiomas) que incluya:
- **Encabezado con badges:** Licencia `AGPL-3.0`, stack (`React`, `TypeScript`, `Vite`, `Strudel`, `Electron/Tauri`), estado de build y soporte multimodelo.
- **Espacios estructurados para capturas de pantalla (`docs/screenshots/`):**
  - Crear la carpeta `docs/screenshots/` (con guía o placeholders estructurados) y referenciar en el `README.md` espacios dedicados para:
    - Vista principal split-screen del estudio (`docs/screenshots/studio-overview.png`).
    - Modo Paso a Paso y resaltado animado de capas (`docs/screenshots/step-by-step-mode.png`).
    - Modal de Configuración Multimodelo IA (`docs/screenshots/ai-provider-settings.png`).
    - Biblioteca de Favoritos Locales (`docs/screenshots/favorites-library.png`).
- **Arquitectura del proyecto:** Explicación clara de las capas (`UI`, `Hooks`, `Services`, `Prompts`, `Desktop`) y referencia a `AGENTS.md` / `.agents/`.
- **Guía de conexión con IA (Nube y Local):**
  - Paso a paso para **Google Gemini**, **OpenAI / Groq / OpenRouter / DeepSeek**, **Ollama Local** (incluyendo comando ejemplo `ollama pull ...` y cómo habilitar `OLLAMA_ORIGINS` si se usa en navegador web) y **LM Studio** (activar servidor local en puerto `1234`).
- **Instrucciones de instalación y compilación:**
  - Desarrollo web (`npm install`, `npm run dev`).
  - Build web de producción (`npm run build`).
  - Compilación y empaquetado de instaladores desktop para Windows, macOS y Linux.
- **Créditos y licencia:** Reconocimiento explícito a la comunidad de Strudel / TidalCycles y enlace a `LICENSE` (AGPL-3.0).

## Checklist de Entrega Release
- [ ] El build web (`npm run build`) y el empaquetado desktop compilan sin errores.
- [ ] En la app de escritorio (`release/win-unpacked/Strudel Mentor.exe`), la interfaz completa (incluyendo CodeMirror, sliders y visualizadores), `Play`/`Stop`, `dirt-samples`, `setcps` (BPM) y peticiones a `localhost` (Ollama/LM Studio) funcionan sin pantalla negra ni bloqueos de CSP o autoplay.
- [ ] `LICENSE` (AGPL-3.0), `.gitignore`, `README.md` y `docs/screenshots/` están completos y verificados antes de publicar en GitHub.

---

## Regla Permanente de Versionado Continuo y Publicación en GitHub (OBLIGATORIA)

Con **cada actualización del proyecto —por muy pequeño que sea el cambio—**, es obligatorio ejecutar el ciclo completo de release:

1. **Incremento de Versionado Semántico (`MAJOR.MINOR.PATCH`):**
   - Actualizar `"version"` en `package.json` y en cualquier etiqueta/badge de versión visible en la interfaz (por ejemplo, `v2.0.0` → `v2.1.0` por nuevas funciones o `v2.1.1` por correcciones menores).
2. **Actualización de `README.md` y Changelog:**
   - Actualizar el `README.md` e incorporar/ampliar la sección **"Novedades / Changelog"** destacando claramente las mejoras de la nueva versión (y renovar capturas en `docs/screenshots/` cuando cambie la interfaz).
3. **Compilación, Verificación y Publicación de Release en GitHub:**
   - Ejecutar `npm run build`, verificar el binario desempaquetado (`release/win-unpacked/Strudel Mentor.exe`) y generar el instalador con la nueva versión en el nombre (`release/Strudel Mentor-X.Y.Z-win-x64.exe`).
   - Hacer `git commit` y `git push` a `https://github.com/Felipe-ING-Rojas/strudel-mentor`.
   - Crear y publicar el **GitHub Release** correspondiente (`gh release create vX.Y.Z "release/Strudel Mentor-X.Y.Z-win-x64.exe" --repo Felipe-ING-Rojas/strudel-mentor ...`) adjuntando el nuevo instalador `.exe` y notas de lanzamiento claras.

