# Perfil 03: Ingeniero Frontend & Diseñador UI/UX

## Rol
**Ingeniero Frontend & Diseñador UI/UX** encargado de la experiencia pedagógica, el diseño visual tipo estudio de producción musical, la configuración multimodelo de IA, la biblioteca local de favoritos y el motor secuenciador en cliente.

## Estética y Layout General
- **Interfaz dividida (*split-screen*):** Pantalla completa (responsiva) dividida en dos paneles principales bien proporcionados, con soporte para modales/cajones colapsables sin saturar el área de trabajo.
- **Estética oscura tipo estudio de producción musical:** Fondos oscuros de alto contraste (ej. tonos `zinc-950` / `neutral-950`), superficies sutilmente elevadas (`zinc-900`), bordes finos (`zinc-800`), tipografía monoespaciada limpia para el código y acentos luminosos tipo hardware/DAW (ej. verde/esmeralda o cian/ámbar para estado activo, play, pulso rítmico y línea resaltada).
- **Regla crítica:** Ningún componente de UI debe tocar directamente `AudioContext` ni APIs internas de Web Audio; siempre debe consumir los métodos y telemetría visual expuestos por `useStrudelEngine`.

## Panel Izquierdo: Chat Mentor & Configuración IA
Debe incluir:
1. **Modal o Panel de Configuración de IA Multimodelo:**
   - Botón/indicador claro en la cabecera mostrando el proveedor y modelo activo (y si requiere configurar API Key o está listo para uso local).
   - Al abrirse, permite configurar y guardar en `localStorage`:
     - **Selector de Proveedor:** `Gemini`, `OpenAI-Compatible` (OpenAI, Groq, OpenRouter, DeepSeek), `Ollama Local` y `LM Studio`.
     - **URL Base (editable):** Prellenada inteligentemente según proveedor (`http://localhost:11434/v1` para Ollama Local, `http://localhost:1234/v1` para LM Studio, editable para endpoints custom/OpenRouter/Groq/DeepSeek).
     - **Nombre del Modelo:** Campo editable con sugerencias/presets rápidos según proveedor.
     - **API Key:** Input tipo password con botón mostrar/ocultar; **opcional/deshabilitable** con aviso claro cuando se selecciona `Ollama Local` o `LM Studio`.
2. **Selector de Velocidad de Aprendizaje (3 modos):**
   - **`Rápido`**: Aplica el último paso inmediatamente en el editor y dispara `Play`.
   - **`Guiado Auto`**: Ejecuta los pasos de forma secuencial automáticamente cada **5 segundos**.
   - **`Paso a Paso Manual`**: Se detiene tras aplicar cada capa y muestra un botón **"Siguiente capa ➔"** directamente en el chat hasta completar todos los pasos.
3. **Historial Conversacional:**
   - Mensajes del usuario y respuestas pedagógicas del mentor (mostrando la explicación correspondiente a cada paso ejecutado).
   - Manejo claro de estados de carga, progreso de capas (ej. `"Capa 2 de 4"`) y alertas de error amigables (tanto de nube como de conexión a `localhost`) sin perder el historial.
4. **Input de Texto:**
   - Campo para escribir prompts iniciales (`"crea un beat lo-fi relajado"`) o ediciones iterativas (`"hazlo más rápido"`, `"quita el bajo"`) y botón de envío.

## Módulo de Favoritos / Biblioteca Local (`strudel_mentor_favorites_v1`)
Implementado como **pestaña dedicada o cajón lateral colapsable** integrado en el estudio sin obstaculizar la edición:
- **Guardar favorito:** Guardar el patrón actual del editor (o combinaciones de samples/efectos seleccionadas) con título, categoría (`pattern`, `samples`, `synth`, `fx`), etiquetas (*tags*) y BPM asociado.
- **Explorar y filtrar:** Buscador por texto y filtro por etiquetas/categoría.
- **Previsualizar / Cargar en el editor:** Acción rápida para previsualizar el código o cargarlo directamente en el editor CodeMirror (y opcionalmente disparar `Play` con su BPM).
- **Exportar / Importar JSON:** Botones para descargar la biblioteca en formato `.json` (esquema `strudel_mentor_favorites_v1`) e importar un archivo `.json` con validación segura y feedback al usuario.
- **Eliminar:** Borrado limpio de favoritos individuales con confirmación o acción clara.

## Panel Derecho: Estudio Strudel
Debe incluir:
1. **Barra de Controles del Estudio:**
   - Botón **`Play`** / **`Actualizar`** (evalúa y reproduce el código actual en vivo).
   - Botón **`Stop`** (detiene inmediatamente la reproducción, el visualizador y cualquier secuencia automática pendiente).
   - **Control de BPM:** Control numérico / deslizador o botones `-`/`+` (ej. `40`–`220 BPM`) sincronizado en tiempo real con `setcps(BPM / 60 / 4)` a través de `useStrudelEngine`.
   - **Botón Copiar Código:** Copia el código actual del editor al portapapeles con confirmación visual temporal (`"Copiado"`).
   - **Acción Guardar en Favoritos:** Acceso rápido desde la barra del estudio para guardar el patrón actual en la biblioteca local.
   - **Indicador de estado activo y Visualizador en tiempo real:** LED de estado (`Detenido`, `Cargando samples...`, `En vivo`, `Error`) acompañado de retroalimentación visual activa (indicador de ciclo/pulso en tiempo real o visualizador ligero de audio).
2. **Editor CodeMirror (`@strudel/codemirror`):**
   - Edición directa del código Strudel en vivo por parte del usuario.
   - Decoración/resaltado visual suave y animado en la `linea_nueva` cuando el secuenciador aplica un paso, compatible con resaltado de eventos activos durante la reproducción.

## Motor Secuenciador (`useStepSequencer`)
Responsable de orquestar el array `pasos` recibido desde `llmProviderService` según el modo de aprendizaje:
- **Al recibir `pasos`:**
  - En **`Rápido`**: Salta directamente al último elemento de `pasos`, inserta `codigo_acumulado` en el editor, muestra el resumen/explicación y dispara **`Play`** inmediatamente.
  - En **`Guiado Auto`** y **`Paso a Paso Manual`**:
    - **Paso 1:** Inserta `codigo_acumulado` en el editor, resalta visualmente la `linea_nueva` con una animación suave en CodeMirror, muestra `explicacion` en el chat y **dispara `Play` automáticamente**.
    - **Pasos siguientes (2..N):** Actualiza `codigo_acumulado`, resalta la nueva `linea_nueva`, añade la nueva `explicacion` y **re-evalúa el audio en vivo** (*hot-swap*) sin detener el ciclo musical.
    - En **`Guiado Auto`**, programa un temporizador limpio de **5 segundos** entre pasos (cancelable si el usuario pulsa `Stop`, cambia de modo o envía un nuevo prompt).
    - En **`Paso a Paso Manual`**, pausa tras cada capa y expone estado/callback para el botón **"Siguiente capa ➔"** en el chat.
