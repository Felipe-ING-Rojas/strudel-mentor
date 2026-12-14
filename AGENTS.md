# Strudel Mentor — Índice Maestro de Agentes (`AGENTS.md`)

Bienvenido al proyecto **Strudel Mentor v2.0**, una aplicación web y de escritorio pedagógica de *live coding* musical asistido por IA multimodelo (React + Vite + TypeScript + Tailwind CSS + Strudel + Gemini / OpenAI-Compatible / Ollama / LM Studio + Electron/Tauri).

## Regla Obligatoria para Todo Agente

**Antes de escribir, refactorizar o depurar cualquier archivo de código**, todo agente debe leer obligatoriamente:

1. **El documento de arquitectura general:** [`.agents/01-arquitecto.md`](./.agents/01-arquitecto.md)
2. **Su perfil de rol específico** según la tarea asignada (listado en la tabla inferior).
3. **El checklist de calidad:** [`.agents/04-qa-debugger.md`](./.agents/04-qa-debugger.md) antes de marcar cualquier tarea como terminada.

---

## Directorio de Perfiles Especializados (`.agents/`)

| # | Archivo | Rol | Alcance Principal |
|---|---|---|---|
| 01 | [`.agents/01-arquitecto.md`](./.agents/01-arquitecto.md) | **Arquitecto de Software y Orquestador** | Separación de capas, abstracción multimodelo (`src/services/llmProviderService.ts`), contrato JSON `{ "pasos": [...] }`, esquema de favoritos (`strudel_mentor_favorites_v1`) y aislamiento de `useStrudelEngine`. |
| 02 | [`.agents/02-especialista-strudel.md`](./.agents/02-especialista-strudel.md) | **Especialista Strudel y Audio Web** | Inicialización segura de `AudioContext`, carga de `dirt-samples`, *hot-swapping* sin cortar el ciclo musical, control dinámico de BPM vía `setcps(BPM / 60 / 4)`, telemetría/visualizador en tiempo real y mantenimiento de `src/prompts/strudelSystemPrompt.ts`. |
| 03 | [`.agents/03-frontend-ui.md`](./.agents/03-frontend-ui.md) | **Ingeniero Frontend & Diseñador UI/UX** | Layout *split-screen* oscuro tipo estudio, Modal/Panel de Configuración de IA multimodelo, Biblioteca de Favoritos local, barra de estudio con BPM y Copiar Código, CodeMirror y `useStepSequencer` (3 modos). |
| 04 | [`.agents/04-qa-debugger.md`](./.agents/04-qa-debugger.md) | **Ingeniero de Calidad y Depuración** | Checklist obligatorio de políticas de autoplay, limpieza total al pulsar `Stop`, resiliencia ante errores/JSON incompleto de IA y contexto iterativo. |
| 05 | [`.agents/05-release-desktop.md`](./.agents/05-release-desktop.md) | **Ingeniero de Empaquetado Desktop y Documentación Open Source** | Empaquetado nativo con Electron (`electron-builder`) o Tauri (`.exe`/`.msi`, `.dmg`, `.AppImage`) con soporte intacto de `Web Audio API` y `localhost` (Ollama/LM Studio), licencia AGPL-3.0, `.gitignore` limpio y `README.md` profesional con `docs/screenshots/`. |

---

## Principios Fundamentales del Proyecto

1. **Cero Web Audio directo en componentes de UI:** Toda interacción con Strudel, `AudioContext`, `setcps()` o telemetría de audio debe pasar exclusivamente por `useStrudelEngine`.
2. **Abstracción multimodelo y contrato JSON estricto:** Toda consulta a IA (Gemini, OpenAI-Compatible, Ollama o LM Studio) pasa por `src/services/llmProviderService.ts` y cumple `{ "pasos": [{ "explicacion": string, "codigo_acumulado": string, "linea_nueva": number }] }`.
3. **Sintaxis 100% Strudel (JavaScript):** Prohibido introducir funciones o sintaxis exclusivas de TidalCycles en Haskell.
4. **Edición iterativa con contexto:** Cada consulta al mentor debe adjuntar el código actual del editor.
5. **Persistencia local transparente y Open Source:** Credenciales de IA y favoritos (`strudel_mentor_favorites_v1`) viven solo en `localStorage`, y el repositorio se distribuye bajo licencia **AGPL-3.0** compatible con Strudel.
6. **Versionado Semántico y Release Continuo Obligatorio:** Ante cualquier actualización (por mínima que sea), se debe incrementar la versión (`MAJOR.MINOR.PATCH`) en `package.json` y en la UI, actualizar el Changelog del `README.md`, recompilar y verificar el instalador desktop con la nueva versión, hacer push a `https://github.com/Felipe-ING-Rojas/strudel-mentor` y publicar el GitHub Release `vX.Y.Z` con el `.exe` adjunto (ver `.agents/05-release-desktop.md`).
