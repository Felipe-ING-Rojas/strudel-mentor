<div align="center">

# Strudel Mentor v2.1.0

**Estudio pedagógico de *live coding* musical asistido por IA multimodelo (Web & Desktop)**  
*Pedagogical AI-assisted musical live coding studio powered by Strudel (Web & Desktop)*

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-emerald.svg)](./LICENSE)
[![Release](https://img.shields.io/github/v/release/Felipe-ING-Rojas/strudel-mentor?color=10B981&label=Release)](https://github.com/Felipe-ING-Rojas/strudel-mentor/releases)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Strudel](https://img.shields.io/badge/Audio-Strudel_WebAudio-10B981)](https://strudel.cc/)
[![Electron](https://img.shields.io/badge/Desktop-Electron-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![LLM Support](https://img.shields.io/badge/AI-Gemini_%7C_OpenAI_%7C_Ollama_%7C_LM_Studio-22D3EE)](#conexión-con-ia-nube-y-local--ai-provider-setup)

[Español](#-español) · [English](#-english) · [Novedades / Changelog](#-novedades--changelog) · [Descargar Instalador (Releases)](https://github.com/Felipe-ING-Rojas/strudel-mentor/releases)

</div>

---

## 🚀 Novedades / Changelog

### `v2.1.0` — Cerebro Musical de Élite, Sliders Interactivos y Presets Masterclass
- **Cerebro Musical Nivel Productor Electrónico (`src/prompts/strudelSystemPrompt.ts`):**
  - Arreglos pedagógicos avanzados en **5 a 7 capas progresivas** inspirados en referentes de la música electrónica (**Daft Punk**, **David Guetta**, **Switch Angel**, **Deadmau5** y **Charlotte de Witte / Tale Of Us**).
  - Síntesis sustractiva y FM real (`.attack()`, `.decay()`, `.sustain()`, `.release()`, `.lpf()`, `.lpq()`, `.lpenv()`, `.lpd()`, `supersaw`, `white`, `.detune()`, `.shape()`, `.distort()`, `.fm()`, `.fmh()`).
  - Soporte completo de escalas y acordes vía **`@strudel/tonal`** (`.scale("g:minor")`, `f:minor`, `c:dorian`, `a:phrygian`).
  - Ingeniería de mezcla y ***sidechain pumping* real por órbitas** (`.orbit(1).duckorbit(2).duckdepth(0.85).duckattack(0.14)`).
- **Controles y Visualizadores Inline en CodeMirror:**
  - Soporte nativo para **`slider(valor, min, max)`** interactivo en vivo dentro del código.
  - Visualizadores inline **`._scope()`** (osciloscopio) y **`._pianoroll()`** renderizados directamente dentro del editor mediante `@strudel/draw` (`Drawer`) y `@strudel/codemirror`.
- **Selector "Inspiración / Presets Pro" (4 Masterclasses de 6 capas listas sin API Key):**
  1. *French Touch Groove* (estilo Daft Punk · `124 BPM`)
  2. *Festival Future Rave Drop* (estilo David Guetta · `128 BPM`)
  3. *Acid Live Trance* (estilo Switch Angel · `140 BPM`)
  4. *Hypnotic Peak-Time Techno* (estilo Charlotte de Witte / Tale Of Us · `134 BPM`)
- **Estabilidad Desktop:** Protocolo seguro `app://-/` leyendo directamente desde `app.asar` y montaje síncrono de CodeMirror en el primer frame (`useLayoutEffect`).

### `v2.0.0` — Multimodelo IA, Favoritos Locales, BPM Dinámico y App de Escritorio
- Capa universal multimodelo (`Gemini`, `OpenAI-Compatible`, `Ollama Local`, `LM Studio`) con botón **"Probar conexión"**.
- Control de **BPM (60–200)** sincronizado con `setcps(bpm / 60 / 4)`, visualizador de espectro/pulso en `<canvas>` y botón **Copiar código**.
- Biblioteca de Favoritos Locales (`strudel_mentor_favorites_v1`) con inserción directa **`+ Capa en stack`** y exportación/importación JSON.
- Empaquetado nativo con **Electron + `electron-builder`** bajo licencia **GNU AGPL-3.0**.

---

## 🇪🇸 Español

### ¿Qué es Strudel Mentor?

**Strudel Mentor** es una aplicación web y de escritorio diseñada para aprender y practicar *live coding* musical con [Strudel](https://strudel.cc/) (JavaScript + Web Audio API) acompañado de un mentor de IA que construye, explica y edita arreglos electrónicos profesionales **capa por capa en vivo**.

#### Características principales
- **Aprendizaje progresivo en 3 modos:**
  - **Rápido:** Aplica la mezcla final y dispara `Play` al instante.
  - **Guiado Auto:** Introduce cada capa musical automáticamente cada **5 segundos** con cuenta regresiva visual y *hot-swapping* sin cortar el ciclo.
  - **Paso a Paso Manual:** Pausa tras cada capa y muestra el botón **`Siguiente capa ➔`** directamente en el chat.
- **Presets Masterclass Pro (4 estilos listos al instante):** Lanza arreglos de 6 capas inspirados en Daft Punk, David Guetta, Switch Angel y Charlotte de Witte con *sidechain* real, `slider()` en vivo, `._scope()` y `._pianoroll()` incluso sin configurar API Key.
- **IA Multimodelo (Nube y Local):** Soporte unificado para **Google Gemini**, proveedores **OpenAI-Compatible** (OpenAI, Groq, OpenRouter, DeepSeek) y servidores locales **Ollama** y **LM Studio** sin necesidad de API Key, con botón **"Probar conexión"** y detección de modelos.
- **Edición iterativa con contexto:** Cada consulta adjunta el código actual del editor (incluyendo tus cambios manuales) para pedir transformaciones incrementales (*"hazlo más rápido"*, *"quita el bajo"*, *"agrega un riser de ruido blanco"*).
- **Motor Strudel aislado y estable:** Desbloqueo seguro de `AudioContext`, carga de `dirt-samples`, `@strudel/tonal` (`.scale()`), control dinámico de **BPM (60–200)** vía `setcps(bpm / 60 / 4)`, visualizador de espectro/pulso + widgets inline y `Stop` completamente limpio.
- **Biblioteca de Favoritos Locales (`strudel_mentor_favorites_v1`):** Guarda patrones y combinaciones de samples en `localStorage` con categoría, etiquetas y BPM; cárgalos al editor, insértalos como nueva capa dentro del `stack(...)` actual o exporta/importa tu biblioteca en `.json`.
- **Aplicación de Escritorio Multiplataforma:** Empaquetable con Electron para Windows (`.exe`/`.msi`), macOS (`.dmg`) y Linux (`.AppImage`/`.deb`) con acceso nativo a `Web Audio API` (`AudioWorklet`) y CORS automático para `localhost` (Ollama / LM Studio).

---

### Capturas de pantalla (`./docs/screenshots/`)

#### 1. Estudio Principal v2.1.0 (*Split-Screen* con `slider()`, `._scope()` y `._pianoroll()` en vivo)
![Estudio Principal de Strudel Mentor](./docs/screenshots/01-estudio-principal.png)

#### 2. Modo Guiado / Paso a Paso con resaltado animado
![Modo Paso a Paso y resaltado de capa](./docs/screenshots/02-modo-guiado.png)

#### 3. Configuración de IA Multimodelo (Nube y Local)
![Configuración de Proveedores de IA](./docs/screenshots/03-configuracion-ia.png)

#### 4. Biblioteca de Favoritos Locales
![Biblioteca de Favoritos Locales](./docs/screenshots/04-biblioteca-favoritos.png)

---

### Arquitectura del proyecto

El proyecto sigue una separación estricta por capas documentada en [`AGENTS.md`](./AGENTS.md) y [`.agents/`](./.agents/):

```text
strudel-mentor/
├── .agents/                        # Perfiles de ingeniería (Arquitecto, Strudel, UI, QA, Release)
├── electron/
│   ├── main.cjs                    # Proceso principal Electron (protocolo seguro app://-/ + CORS localhost)
│   ├── preload.cjs                 # Puente seguro (contextIsolation: true, nodeIntegration: false)
│   └── dev-runner.mjs              # Lanzador multiplataforma Vite + Electron en desarrollo
├── src/
│   ├── components/
│   │   ├── AiSettingsModal.tsx     # Configuración multimodelo + Probar conexión
│   │   ├── AudioVisualizer.tsx     # Espectro y pulso de 4 beats en <canvas>
│   │   ├── ChatMentorPanel.tsx     # Historial, Presets Masterclass Pro, badge versión y 3 modos
│   │   ├── FavoritesDrawer.tsx     # Biblioteca local (CRUD, + Capa en stack, exportar/importar JSON)
│   │   ├── StrudelCodeEditor.tsx   # CodeMirror con linea_nueva, sliders y widgets inline
│   │   └── StudioPanel.tsx         # Controles Play/Stop, BPM, Copiar código y estado LED
│   ├── data/
│   │   └── masterclassPresets.ts   # 4 plantillas progresivas de 6 capas estilo DJ/Club
│   ├── hooks/
│   │   ├── useStrudelEngine.ts     # Único contacto con Web Audio, dirt-samples, tonal, Drawer y setcps
│   │   └── useStepSequencer.ts     # Orquestador de los 3 modos pedagógicos
│   ├── prompts/
│   │   └── strudelSystemPrompt.ts  # Cerebro musical de élite y contrato JSON estricto
│   ├── services/
│   │   ├── llmProviderService.ts   # Adaptadores Gemini + OpenAI/Ollama/LM Studio + parser anti-Haskell
│   │   └── favoritesService.ts     # Persistencia versionada `strudel_mentor_favorites_v1`
│   └── types/                      # Contratos TypeScript compartidos
├── docs/screenshots/               # Capturas reales de la aplicación
├── electron-builder.yml            # Configuración de instaladores Windows / macOS / Linux
├── AGENTS.md                       # Índice maestro de arquitectura y versionado continuo
└── LICENSE                         # Licencia GNU AGPL-3.0
```

**Principio clave de diseño:** Ningún componente de UI importa `@strudel/webaudio` ni manipula `AudioContext` directamente; toda interacción con audio, `setcps()`, `Drawer` y telemetría de espectro pasa exclusivamente por `useStrudelEngine.ts`.

---

### Conexión con IA (Nube y Local) / AI Provider Setup

Haz clic en el botón de configuración de IA en la esquina superior del **Chat Mentor**, elige tu proveedor y pulsa **"Probar conexión"**. Todas las credenciales se guardan únicamente en el `localStorage` de tu navegador/app.

| Proveedor | URL Base por defecto | API Key | Modelos sugeridos |
|---|---|---|---|
| **Google Gemini** | `https://generativelanguage.googleapis.com/v1beta` | Requerida | `gemini-3.5-flash-lite`, `gemini-2.5-flash` |
| **OpenAI-Compatible** | `https://api.openai.com/v1` (presets para Groq, OpenRouter, DeepSeek) | Requerida | `gpt-4o-mini`, `llama-3.3-70b-versatile`, `deepseek-chat` |
| **Ollama Local** | `http://localhost:11434/v1` | No requerida | `qwen2.5-coder:7b`, `llama3.2`, `gemma3:4b` |
| **LM Studio** | `http://localhost:1234/v1` | No requerida | Cualquier modelo cargado en el servidor local |

#### Guía rápida para Ollama (IA 100% local y gratuita)
1. Instala [Ollama](https://ollama.com/) y descarga un modelo recomendado para código:
   ```bash
   ollama pull qwen2.5-coder:7b
   ```
2. **En la app de escritorio (Electron):** Funciona directo sin pasos extra (Electron habilita el acceso CORS local hacia `localhost` automáticamente).
3. **En navegador web (`npm run dev`):** Si el navegador bloquea CORS hacia `localhost:11434`, inicia Ollama habilitando orígenes:
   ```bash
   # Windows PowerShell
   $env:OLLAMA_ORIGINS="*"; ollama serve

   # macOS / Linux
   OLLAMA_ORIGINS="*" ollama serve
   ```

#### Guía rápida para LM Studio
1. Descarga un modelo en [LM Studio](https://lmstudio.ai/) y abre la pestaña **Developer / Local Server**.
2. Activa **CORS** e inicia el servidor en `http://localhost:1234`.
3. En Strudel Mentor elige **LM Studio**, pulsa **"Probar conexión"** y haz clic sobre el modelo detectado.

---

### Descarga e Instalación (Web y Desktop)

#### Descarga directa (Instalador Desktop)
Descarga el instalador más reciente desde la sección **[GitHub Releases](https://github.com/Felipe-ING-Rojas/strudel-mentor/releases)**.

#### Compilación desde código fuente
**Requisitos previos:** Node.js `>= 20` y npm.

```bash
# 1. Clonar el repositorio
git clone https://github.com/Felipe-ING-Rojas/strudel-mentor.git
cd strudel-mentor

# 2. Instalar dependencias
npm install

# 3. Desarrollo web (http://localhost:5173)
npm run dev

# 4. Desarrollo en ventana de escritorio Electron
npm run dev:desktop

# 5. Compilación web de producción (dist/)
npm run build
```

#### Empaquetado de instaladores de escritorio (`release/`)
```bash
# Empaquetado rápido sin instalador (verificación local)
npm run pack:desktop

# Generar instalador según tu sistema operativo
npm run dist:win     # Windows (.exe NSIS + .msi)
npm run dist:mac     # macOS (.dmg x64 / arm64)
npm run dist:linux   # Linux (.AppImage + .deb)
```

---

## 🇬🇧 English

### Overview

**Strudel Mentor v2.1.0** is an open-source web and desktop live coding music studio built on [Strudel](https://strudel.cc/), React, TypeScript, Tailwind CSS, and Electron. An AI mentor—now upgraded with electronic music production archetypes inspired by Daft Punk, David Guetta, Switch Angel, Deadmau5, and Charlotte de Witte—teaches pattern composition layer by layer with live `slider()` controls, inline `._scope()` / `._pianoroll()` visualizers, and real orbit sidechain pumping.

### Key Features
- **Elite Producer AI Brain (`v2.1.0`):** Progressive 5–7 layer arrangements using subtractive/FM synthesis (`supersaw`, `white`, `.lpenv()`, `.lpq()`, `.shape()`, `.distort()`, `.detune()`), `@strudel/tonal` scales, and real orbit sidechain (`.orbit(1).duckorbit(2).duckdepth(0.85)`).
- **4 Built-In Masterclass Presets:** Launch 6-layer step-by-step grooves (*French Touch Groove*, *Festival Future Rave Drop*, *Acid Live Trance*, *Hypnotic Peak-Time Techno*) right out of the box—no API key required.
- **Inline Interactive Widgets:** Live `slider(val, min, max)` controls, `._scope()` oscilloscopes, and `._pianoroll()` canvases embedded directly inside CodeMirror.
- **Multimodel AI Abstraction:** Unified support for **Google Gemini**, **OpenAI-Compatible APIs** (OpenAI, Groq, OpenRouter, DeepSeek), **Ollama**, and **LM Studio** with one-click connection testing and anti-Haskell validation.
- **Live Studio & Local Favorites:** Dynamic BPM (`60–200`), real-time spectrum & 4-beat pulse visualizer, Copy Code, and `strudel_mentor_favorites_v1` with `+ Capa en stack` and JSON export/import.
- **Cross-Platform Desktop App:** Electron & `electron-builder` serving `dist/` over a secure `app://-/` custom protocol so `AudioWorklet`, `Web Audio API`, and `localhost` LLM endpoints run reliably on Windows, macOS, and Linux.

### Quick Start
```bash
git clone https://github.com/Felipe-ING-Rojas/strudel-mentor.git
cd strudel-mentor
npm install
npm run dev          # Web dev server (http://localhost:5173)
npm run dev:desktop  # Electron desktop app in dev mode
npm run build        # TypeScript check + production web bundle
npm run dist:win     # Build Windows .exe / .msi installer
npm run dist:mac     # Build macOS .dmg installer
npm run dist:linux   # Build Linux .AppImage / .deb package
```

Prebuilt installers are published under **[GitHub Releases](https://github.com/Felipe-ING-Rojas/strudel-mentor/releases)**.

---

## Créditos y Licencia / Credits & License

- Motor musical impulsado por el ecosistema open source de **[Strudel](https://strudel.cc/)** y **[TidalCycles](https://tidalcycles.org/)** (`dirt-samples`).
- Distribuido bajo licencia **[GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE)**, compatible con la licencia de Strudel.
