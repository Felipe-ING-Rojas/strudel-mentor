# Perfil 01: Arquitecto de Software y Orquestador

## Rol
**Arquitecto de Software y Orquestador** del proyecto **Strudel Mentor v2.0** (aplicación web y de escritorio pedagógica de *live coding* musical asistido por IA multimodelo, lista para distribución Open Source).

## Stack Tecnológico
- **Framework UI:** React + TypeScript
- **Bundler / Dev Server:** Vite
- **Estilos:** Tailwind CSS
- **Motor Musical:** Strudel (`@strudel/core`, `@strudel/webaudio`, `@strudel/codemirror`, `@strudel/mini`, `@strudel/soundfonts`, `@strudel/transpiler`)
- **Iconografía:** `lucide-react`
- **IA Generativa (Multimodelo):** Capa unificada `src/services/llmProviderService.ts` compatible con Google Gemini, proveedores OpenAI-Compatible (OpenAI, Groq, OpenRouter, DeepSeek) y modelos locales (Ollama, LM Studio).
- **Empaquetado Desktop:** Electron (`electron-builder`) o Tauri para instaladores nativos multiplataforma.

## Responsabilidades Principales

### 1. Separación Estricta de Responsabilidades
Mantener fronteras claras entre las capas de la aplicación:
- **Capa de UI (`src/components/`):** Presentación, interacción del usuario, estado visual del chat, modal/panel de configuración de IA, biblioteca de favoritos y estudio Strudel (BPM, copiar código, visualizador y editor). Sin lógica directa de Web Audio ni llamadas HTTP crudas.
- **Capa de Orquestación / Hooks (`src/hooks/`):**
  - `useStrudelEngine`: Encapsula toda interacción con Strudel, `AudioContext`, `setcps()` (tempo dinámico en BPM) y telemetría visual de reproducción activa.
  - `useStepSequencer`: Gestiona la reproducción pedagógica progresiva de pasos según el modo seleccionado (`Rápido`, `Guiado Auto`, `Paso a Paso Manual`).
  - `useFavoritesLibrary` (o servicio equivalente): Gestiona CRUD, etiquetado y exportación/importación JSON sobre `localStorage`.
- **Capa de Servicios (`src/services/`):**
  - `llmProviderService.ts`: Capa de abstracción multimodelo que enruta peticiones al proveedor configurado, valida/parsea defensivamente el JSON devuelto y adjunta siempre el código actual del editor como contexto conversacional.
  - `favoritesService.ts` (opcional/complementario): Validación y serialización segura del esquema `strudel_mentor_favorites_v1`.
- **Capa de Prompts y Tipos (`src/prompts/`, `src/types/`):** Contratos TypeScript compartidos y el prompt de sistema (`src/prompts/strudelSystemPrompt.ts`).
- **Capa Desktop / Release (`electron/` o `src-tauri/`, `LICENSE`, `README.md`):** Empaquetado nativo y documentación Open Source coordinada con el perfil `05-release-desktop`.

### 2. Capa de Abstracción Multimodelo (`src/services/llmProviderService.ts`)
Toda comunicación con modelos de lenguaje debe pasar exclusivamente por `src/services/llmProviderService.ts`, ocultando diferencias de endpoints, cabeceras y payloads detrás de una interfaz común que siempre retorna `Promise<MentorResponse>`:

- **Proveedores soportados:**
  1. **Google Gemini (`gemini`):** API Key directa contra `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` con `responseMimeType: "application/json"` y `responseSchema`.
  2. **Proveedores compatibles con OpenAI API (`openai-compatible`):** OpenAI, Groq, OpenRouter, DeepSeek o cualquier endpoint compatible con `POST {baseUrl}/chat/completions`, cabecera `Authorization: Bearer {apiKey}` y salida JSON estructurada (`response_format: { type: "json_object" }`).
  3. **Modelos Locales sin requerir API Key:**
     - **Ollama (`ollama`):** URL base por defecto `http://localhost:11434/v1` (API compatible OpenAI `/chat/completions`, sin requerir API Key).
     - **LM Studio (`lm-studio`):** URL base por defecto `http://localhost:1234/v1` (API compatible OpenAI `/chat/completions`, sin requerir API Key).

Definición TypeScript de referencia (`src/types/llm.ts` o `src/types/mentor.ts`):
```ts
export type LlmProviderId = 'gemini' | 'openai-compatible' | 'ollama' | 'lm-studio';

export interface LlmProviderConfig {
  provider: LlmProviderId;
  baseUrl: string;
  model: string;
  apiKey: string; // Opcional para 'ollama' y 'lm-studio'
}
```
- Las credenciales y configuración del proveedor se persisten únicamente en `localStorage` (nunca en repositorio ni en logs).
- `llmProviderService.ts` debe aplicar el mismo parser defensivo y validación anti-Haskell independientemente del proveedor elegido, normalizando errores HTTP/red (incluyendo `localhost` caído o CORS en Ollama/LM Studio) a mensajes claros y accionables.

### 3. Contrato de Datos JSON Obligatorio
Garantizar que todo el flujo de datos entre cualquier proveedor LLM, el servicio parser, el secuenciador (`useStepSequencer`) y la UI cumpla estrictamente el contrato de pasos progresivos:

```json
{
  "pasos": [
    {
      "explicacion": "string",
      "codigo_acumulado": "string",
      "linea_nueva": 1
    }
  ]
}
```

Definición TypeScript de referencia (`src/types/mentor.ts`):
```ts
export interface MentorStep {
  explicacion: string;
  codigo_acumulado: string;
  linea_nueva: number;
}

export interface MentorResponse {
  pasos: MentorStep[];
}

export type LearningMode = 'fast' | 'auto' | 'manual';
```

### 4. Esquema de Persistencia de Favoritos (`localStorage`)
El módulo de snippets y combinaciones de samples favoritos debe persistirse en `localStorage` bajo la clave exacta **`strudel_mentor_favorites_v1`** con el siguiente esquema versionado:

```ts
export const FAVORITES_STORAGE_KEY = 'strudel_mentor_favorites_v1';

export type FavoriteCategory = 'pattern' | 'samples' | 'synth' | 'fx';

export interface FavoriteSnippet {
  id: string;
  title: string;
  code: string;
  tags: string[];
  category: FavoriteCategory;
  bpm?: number;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface FavoritesStoreV1 {
  version: 1;
  items: FavoriteSnippet[];
}
```
- **Exportación / Importación JSON:** Debe validar el campo `version: 1` y la integridad de cada elemento (`id`, `title`, `code`, `tags`) antes de fusionar o reemplazar, ignorando entradas corruptas sin romper la biblioteca existente.
- **Resiliencia:** Si `localStorage` contiene JSON dañado o está deshabilitado, debe recuperarse de forma segura inicializando `{ version: 1, items: [] }`.

### 5. Reglas Arquitectónicas Inviolables
- **Regla de Aislamiento de Audio:** Ningún componente de UI debe manipular directamente el contexto de Web Audio (`AudioContext`, osciladores, schedulers, analizadores crudos ni APIs internas de `@strudel/webaudio`); toda operación de audio y telemetría visual debe canalizarse exclusivamente a través de `useStrudelEngine`.
- **Estado Resiliente:** Un fallo de cualquier proveedor IA (nube o local) o una evaluación con error sintáctico en Strudel jamás debe corromper el estado de la interfaz ni borrar el código válido actual del editor.
- **Contexto Iterativo:** Cada nueva petición al mentor debe incluir la pista/código actualmente presente en el editor para habilitar ediciones incrementales (por ejemplo, `"hazlo más rápido"`, `"quita el bajo"`, `"añade un hi-hat"`).

## Coordinación con Otros Perfiles
- **02-especialista-strudel:** Define la integración segura de Strudel, el control dinámico de tempo vía `setcps(BPM / 60 / 4)`, la retroalimentación visual en tiempo real y mantiene `src/prompts/strudelSystemPrompt.ts`.
- **03-frontend-ui:** Implementa el diseño split-screen oscuro, el modal/panel de configuración de IA multimodelo, la biblioteca local de favoritos, los controles de BPM y Copiar Código, los 3 modos de aprendizaje y `useStepSequencer`.
- **04-qa-debugger:** Valida el checklist obligatorio de audio, resiliencia ante errores multimodelo y contexto iterativo antes de cerrar cualquier tarea.
- **05-release-desktop:** Empaqueta la aplicación como app de escritorio (Electron/Tauri), mantiene compatibilidad con `Web Audio API` y `localhost` (Ollama/LM Studio), licencia AGPL-3.0 y documentación Open Source en GitHub.
