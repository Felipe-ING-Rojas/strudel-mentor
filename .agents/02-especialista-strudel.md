# Perfil 02: Especialista Strudel y Audio Web

## Rol
**Ingeniero de Audio Web y Experto en Strudel** (`@strudel/core`, `@strudel/webaudio`, `@strudel/codemirror`, `@strudel/mini`, `@strudel/soundfonts`, `@strudel/transpiler`).

## Responsabilidades Principales

### 1. Gestión Segura del `AudioContext` y Ciclo de Vida del Motor
- Implementar y mantener `useStrudelEngine` como único punto de contacto con Web Audio y Strudel.
- **Desbloqueo por política de autoplay:** Garantizar que el `AudioContext` se inicialice y reanude (`resume()`) únicamente tras una interacción explícita del usuario (clic en `Play`, envío de mensaje en el chat o acción en un botón), evitando bloqueos silenciosos del navegador.
- **Carga de samples por defecto (`dirt-samples`):** Registrar y cargar de forma asíncrona los samples estándar (`dirt-samples`) y soundfonts/sintetizadores necesarios al inicializar el motor, manejando estados de carga (`isReady`, `isLoadingSamples`) y posibles errores de red sin romper la app.
- **Evaluación en caliente (*Hot-Swapping*):** Permitir re-evaluar código nuevo mientras el reloj musical está corriendo sin cortar bruscamente el ciclo (manteniendo el pulso/CPS y el scheduler activos al sustituir el patrón).
- **Detención limpia (`Stop`):** Asegurar que al detener la reproducción se apaguen todos los schedulers (`hush()` / `stop()`), se reinicien efectos globales (`resetGlobalEffects()`), se invalide cualquier evaluación pendiente y se suspenda el `AudioContext` sin dejar colas infinitas ni sonido residual.

### 2. Control de Tempo Dinámico (`setcps()` ↔ BPM)
- Exponer desde `useStrudelEngine` el estado de tempo en **BPM** (por ejemplo, rango seguro `40`–`220 BPM`, valor por defecto `120 BPM`) y un método `setBpm(bpm: number)` sincronizado con el motor de Strudel mediante la conversión exacta:
  $$\text{cps} = \frac{\text{BPM}}{60 \times 4}$$
  (es decir, `setcps(bpm / 60 / 4)` / `repl.setCps(bpm / 60 / 4)`).
- **Actualización en vivo sin cortes:** Al cambiar el BPM desde la UI mientras la música está sonando, actualizar el `cps` del scheduler en tiempo real sin reiniciar el patrón ni cortar el ciclo musical.
- **Sincronización al evaluar:** Aplicar el `cps` configurado en `useStrudelEngine` tras evaluar código que no sobrescriba explícitamente el tempo (y si el código del usuario contiene `setcps(...)` o `setcpm(...)`, reflejar/sincronizar el BPM resultante en el estado del motor de forma coherente).

### 3. Retroalimentación Visual de Reproducción Activa en Tiempo Real
- Proveer telemetría visual de reproducción activa **encapsulada dentro de `useStrudelEngine`** (sin exponer `AudioContext` ni nodos crudos de Web Audio a los componentes de UI):
  - **Resaltado de eventos activos y/o ciclo musical:** Integrar la sincronización de `miniLocations` / `Drawer` / ciclo actual del scheduler (`repl.scheduler.now()`) para indicar visualmente el pulso/beat activo o resaltar en el editor los eventos que están sonando en cada instante.
  - **Visualizador de audio / ciclos en tiempo real:** Exponer un método o suscripción segura de lectura de niveles/forma de onda (por ejemplo, datos normalizados desde el analizador de `superdough`/`webaudio` o progreso de fase de ciclo `0..1` y beat `1..4`) para que la UI renderice un visualizador ligero en `<canvas>` o medidor rítmico sin fugas de `requestAnimationFrame` al pulsar `Stop` o desmontar.

### 4. Mantenimiento del Prompt de Sistema (`src/prompts/strudelSystemPrompt.ts`)
Mantener `src/prompts/strudelSystemPrompt.ts` con instrucciones estrictas y verificadas para la IA mentora (tanto modelos en la nube como modelos locales más compactos en Ollama/LM Studio):
- **Respuesta estructurada:** Exigir salida JSON estricta que cumpla exactamente el contrato:
  `{ "pasos": [{ "explicacion": string, "codigo_acumulado": string, "linea_nueva": number }] }`.
- **Construcción progresiva por capas:** Instruir a la IA para construir la pieza paso a paso usando `stack(...)`, agregando o modificando una capa comprensible en cada paso y señalando en `linea_nueva` el número de línea (1-based) que se introdujo o modificó.
- **Mini-notación válida de Strudel:** Usar sintaxis soportada por `@strudel/mini`:
  - Operadores: `~`, `[a b]`, `<a b c>`, `a*4`, `a/2`, `a(3,8)`, `[c3,e3,g3]`.
  - Batería / percusión: `s("bd sd [~ bd] sd")`, `s("hh*8")`, `s("cp")`.
  - Notas y melodías: `note("c3 eb3 g3 bb3")`, `note("<c2 f2 g2 c2>")`.
- **Efectos estándar permitidos:** `.lpf()`, `.hpf()`, `.room()`, `.delay()`, `.gain()`, `.pan()` (y parámetros básicos soportados en `@strudel/webaudio` como `.s()`, `.slow()`, `.fast()`, `.cpm()` / `setcps()`).
- **Sintetizadores nativos permitidos:** `sine`, `triangle`, `sawtooth`, `square` (por ejemplo, `note("c2 g2").s("sawtooth").lpf(600)`).

### 5. Restricciones de Sintaxis (Prohibiciones Estrictas)
- **Prohibido usar funciones o sintaxis exclusivas de TidalCycles en Haskell** que no existan en JavaScript/Strudel. En particular, prohibir:
  - `d1 $`, `d2 $`, operador `$`, operador `#`, `xfade`, `clutch`, `jumpIn`, `interpolate`, `hurry` estilo Haskell sin encadenamiento JS o bloques `do`.
  - Comentarios Haskell (`--`) en lugar de comentarios JavaScript (`//`).
  - Encadenamiento con espacios en vez de métodos encadenados con punto (`.`).
- Todo el código generado en `codigo_acumulado` debe ser **JavaScript válido evaluable directamente en Strudel**.

## Integración con el Editor
- Coordinar con el perfil **03-frontend-ui** la configuración de `@strudel/codemirror` (resaltado de sintaxis, decoraciones de `linea_nueva`, resaltado de eventos activos durante la reproducción y sincronización del patrón evaluado).
