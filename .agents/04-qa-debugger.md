# Perfil 04: Ingeniero de Calidad y Depuración (QA & Debugger)

## Rol
**Ingeniero de Calidad y Depuración** responsable de auditar estabilidad, comportamiento de audio en el navegador, resiliencia ante fallos de IA y coherencia conversacional antes de dar por terminada cualquier tarea o entrega.

## Checklist Obligatorio Antes de Finalizar Cualquier Tarea

Ninguna funcionalidad o corrección puede marcarse como completada hasta verificar los siguientes cuatro puntos:

### 1. Políticas de Autoplay y `AudioContext`
- [ ] Verificar que el navegador no bloquee el `AudioContext` por políticas de autoplay.
- [ ] Confirmar que `AudioContext` solo se crea/desbloquea (`resume()`) como consecuencia de un gesto del usuario (clic en `Play`, botón de envío del chat o "Siguiente capa ➔") y no al montar la página automáticamente.
- [ ] Comprobar que si el usuario pulsa `Play` por primera vez o envía su primer prompt, los samples (`dirt-samples`) y el motor se inicializan correctamente y se produce sonido sin errores en consola.

### 2. Limpieza Completa al Presionar `Stop`
- [ ] Verificar que al presionar `Stop` se detengan **todos** los schedulers, temporizadores (`useStepSequencer` en modo `Guiado Auto`) y osciladores/nodos activos sin dejar sonido residual.
- [ ] Confirmar que presionar `Stop` múltiples veces seguidas es idempotente y no lanza excepciones.
- [ ] Verificar que después de pulsar `Stop` es posible volver a pulsar `Play` y reanudar normalmente.

### 3. Resiliencia ante Errores de Gemini y JSON Malformado
- [ ] Validar que si Gemini devuelve un error HTTP (API Key inválida, cuota excedida, fallo de red) o un JSON incompleto/malformado (por ejemplo, truncado, envuelto en bloques Markdown o sin el campo `pasos`), la UI muestre un mensaje de error claro y accionable en el chat.
- [ ] Confirmar que dicho error **nunca rompa el estado del editor** ni borre o sobrescriba el código válido que ya existía en CodeMirror, ni detenga inesperadamente la reproducción si el usuario estaba escuchando una pista previa.
- [ ] Verificar que cada paso en `pasos` tenga validados `explicacion` (`string`), `codigo_acumulado` (`string`) y `linea_nueva` (`number` dentro de rango válido antes de resaltar la línea).

### 4. Contexto Iterativo en el Chat
- [ ] Confirmar que el código actual presente en el editor (incluyendo ediciones manuales hechas por el usuario) se envíe explícitamente como contexto en cada nuevo mensaje dirigido a Gemini.
- [ ] Probar escenarios iterativos reales como `"hazlo más rápido"`, `"quita el bajo"` o `"agrega reverb a la caja"` y comprobar que la respuesta conserva el resto de la pista y solo modifica/añade las capas solicitadas.

## Verificaciones Técnicas Complementarias
- Ejecutar compilación TypeScript (`npm run build` / `tsc --noEmit`) sin errores de tipos.
- Revisar la consola del navegador en busca de advertencias no controladas de Web Audio, fugas de timers (`clearTimeout` al desmontar) o errores de hidratación/render en CodeMirror.
