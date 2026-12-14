import type { MasterclassPreset } from '../types/mentor';

export const MASTERCLASS_PRESETS: MasterclassPreset[] = [
  {
    id: 'french-touch-groove',
    title: 'French Touch Groove',
    artistInspiration: 'Estilo Daft Punk',
    genre: 'French House / Electro',
    bpm: 124,
    summary: '124 BPM · Bajo funk resonante, acordes filtrados con LFO y sidechain pronunciado.',
    pasos: [
      {
        explicacion:
          'Fijamos 124 BPM y disparamos el bombo maestro four-on-the-floor en la órbita 1 con osciloscopio inline y sidechain (.duckorbit(2)) listo para comprimir el bajo y los acordes.',
        codigo_acumulado: `setcps(124/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.85).duckattack(0.14)._scope()
)`,
        linea_nueva: 3,
      },
      {
        explicacion:
          'Añadimos una línea de bajo funk/disco sincopada en Fa menor con onda sawtooth, filtro resonante modulable con slider() en vivo y saturación .shape(0.35) en la órbita 2.',
        codigo_acumulado: `setcps(124/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.85).duckattack(0.14)._scope(),
  n("0 ~ 0 3 ~ 5 3 -2").scale("f1:minor").s("sawtooth").lpf(slider(720, 220, 2600)).lpq(6).lpenv(3.5).lpd(0.16).shape(0.35).gain(0.72).orbit(2)
)`,
        linea_nueva: 4,
      },
      {
        explicacion:
          'Sumamos acordes French House con supersaw, corte pasa-altos .hpf(260) para limpiar graves y barrido de filtro LFO lento (.slow(4)) con piano roll inline.',
        codigo_acumulado: `setcps(124/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.85).duckattack(0.14)._scope(),
  n("0 ~ 0 3 ~ 5 3 -2").scale("f1:minor").s("sawtooth").lpf(slider(720, 220, 2600)).lpq(6).lpenv(3.5).lpd(0.16).shape(0.35).gain(0.72).orbit(2),
  n("<[0,2,4,7] [3,5,7,10] [5,7,9,12] [4,6,8,11]>").scale("f3:minor").s("supersaw").detune(0.18).hpf(260).lpf(sine.range(450, 2600).slow(4)).lpq(4).gain(0.45).orbit(2)._pianoroll()
)`,
        linea_nueva: 5,
      },
      {
        explicacion:
          'Incorporamos la energía disco de percusión: claps en los tiempos 2 y 4 más hi-hats a contratiempo filtrados con .hpf(500) y paneo sutil.',
        codigo_acumulado: `setcps(124/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.85).duckattack(0.14)._scope(),
  n("0 ~ 0 3 ~ 5 3 -2").scale("f1:minor").s("sawtooth").lpf(slider(720, 220, 2600)).lpq(6).lpenv(3.5).lpd(0.16).shape(0.35).gain(0.72).orbit(2),
  n("<[0,2,4,7] [3,5,7,10] [5,7,9,12] [4,6,8,11]>").scale("f3:minor").s("supersaw").detune(0.18).hpf(260).lpf(sine.range(450, 2600).slow(4)).lpq(4).gain(0.45).orbit(2)._pianoroll(),
  s("~ cp ~ cp, [~ hh]*4").hpf(500).gain(0.55).pan(0.58)
)`,
        linea_nueva: 6,
      },
      {
        explicacion:
          'Agregamos un riff melódico electro-funk con onda square, delay sincronizado a tresillo (.delaytime(0.375)) y espacialidad estéreo con .jux(rev).',
        codigo_acumulado: `setcps(124/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.85).duckattack(0.14)._scope(),
  n("0 ~ 0 3 ~ 5 3 -2").scale("f1:minor").s("sawtooth").lpf(slider(720, 220, 2600)).lpq(6).lpenv(3.5).lpd(0.16).shape(0.35).gain(0.72).orbit(2),
  n("<[0,2,4,7] [3,5,7,10] [5,7,9,12] [4,6,8,11]>").scale("f3:minor").s("supersaw").detune(0.18).hpf(260).lpf(sine.range(450, 2600).slow(4)).lpq(4).gain(0.45).orbit(2)._pianoroll(),
  s("~ cp ~ cp, [~ hh]*4").hpf(500).gain(0.55).pan(0.58),
  n("~ 7 5 7 ~ 10 9 7").scale("f3:minor").s("square").decay(0.14).sustain(0.1).lpf(1900).delay(0.32).delaytime(0.375).room(0.3).gain(0.35).jux(rev)
)`,
        linea_nueva: 7,
      },
      {
        explicacion:
          'Cerramos el arreglo aplicando un corte de filtro automático cada 4 ciclos (.every(4, ...)) para dar tensión y respiro tipo club francés.',
        codigo_acumulado: `setcps(124/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.85).duckattack(0.14)._scope(),
  n("0 ~ 0 3 ~ 5 3 -2").scale("f1:minor").s("sawtooth").lpf(slider(720, 220, 2600)).lpq(6).lpenv(3.5).lpd(0.16).shape(0.35).gain(0.72).orbit(2),
  n("<[0,2,4,7] [3,5,7,10] [5,7,9,12] [4,6,8,11]>").scale("f3:minor").s("supersaw").detune(0.18).hpf(260).lpf(sine.range(450, 2600).slow(4)).lpq(4).gain(0.45).orbit(2)._pianoroll(),
  s("~ cp ~ cp, [~ hh]*4").hpf(500).gain(0.55).pan(0.58),
  n("~ 7 5 7 ~ 10 9 7").scale("f3:minor").s("square").decay(0.14).sustain(0.1).lpf(1900).delay(0.32).delaytime(0.375).room(0.3).gain(0.35).jux(rev)
).every(4, x => x.lpf(650))`,
        linea_nueva: 8,
      },
    ],
  },
  {
    id: 'festival-future-rave',
    title: 'Festival Future Rave Drop',
    artistInspiration: 'Estilo David Guetta',
    genre: 'EDM / Future Rave',
    bpm: 128,
    summary: '128 BPM · Supersaws masivos, snare rolls ascendentes, riser de ruido blanco y drop con sidechain.',
    pasos: [
      {
        explicacion:
          'Arrancamos a 128 BPM con un bombo de festival contundente en la órbita 1 y sidechain agresivo (.duckorbit(2).duckdepth(0.88)) más osciloscopio en vivo.',
        codigo_acumulado: `setcps(128/60/4)
stack(
  s("bd*4").gain(0.95).shape(0.2).orbit(1).duckorbit(2).duckdepth(0.88).duckattack(0.15)._scope()
)`,
        linea_nueva: 3,
      },
      {
        explicacion:
          'Construimos el cimiento del drop con un bajo Future Rave en Sol menor usando supersaw, detune, envolvente de filtro y saturación controlada en la órbita 2.',
        codigo_acumulado: `setcps(128/60/4)
stack(
  s("bd*4").gain(0.95).shape(0.2).orbit(1).duckorbit(2).duckdepth(0.88).duckattack(0.15)._scope(),
  n("<0 0 3 2>*4").scale("g1:minor").s("supersaw").detune(0.22).lpf(540).lpenv(3).lpd(0.14).shape(0.3).gain(0.7).orbit(2)
)`,
        linea_nueva: 4,
      },
      {
        explicacion:
          'Desplegamos acordes supersaw gigantes con slider() interactivo en el filtro pasa-bajos, .hpf(240) para no ensuciar el sub y piano roll inline.',
        codigo_acumulado: `setcps(128/60/4)
stack(
  s("bd*4").gain(0.95).shape(0.2).orbit(1).duckorbit(2).duckdepth(0.88).duckattack(0.15)._scope(),
  n("<0 0 3 2>*4").scale("g1:minor").s("supersaw").detune(0.22).lpf(540).lpenv(3).lpd(0.14).shape(0.3).gain(0.7).orbit(2),
  n("<[0,2,4,7] [5,7,9,12] [3,5,7,10] [2,4,6,9]>").scale("g3:minor").s("supersaw").detune(0.28).hpf(240).lpf(slider(1900, 400, 5200)).room(0.45).gain(0.48).orbit(2)._pianoroll()
)`,
        linea_nueva: 5,
      },
      {
        explicacion:
          'Añadimos el motivo lead himno de escenario principal con sawtooth brillante, delay sincronizado y apertura estéreo .jux(rev).',
        codigo_acumulado: `setcps(128/60/4)
stack(
  s("bd*4").gain(0.95).shape(0.2).orbit(1).duckorbit(2).duckdepth(0.88).duckattack(0.15)._scope(),
  n("<0 0 3 2>*4").scale("g1:minor").s("supersaw").detune(0.22).lpf(540).lpenv(3).lpd(0.14).shape(0.3).gain(0.7).orbit(2),
  n("<[0,2,4,7] [5,7,9,12] [3,5,7,10] [2,4,6,9]>").scale("g3:minor").s("supersaw").detune(0.28).hpf(240).lpf(slider(1900, 400, 5200)).room(0.45).gain(0.48).orbit(2)._pianoroll(),
  n("7 7 5 7 9 ~ 7 5").scale("g3:minor").s("sawtooth").attack(0.01).decay(0.18).sustain(0.35).lpf(3200).delay(0.35).delaytime(0.375).room(0.4).gain(0.42).jux(rev)
)`,
        linea_nueva: 6,
      },
      {
        explicacion:
          'Metemos snare rolls progresivos (sd*4 → sd*8 → sd*16) y hi-hats cortantes en el extremo agudo para disparar la energía antes de cada vuelta.',
        codigo_acumulado: `setcps(128/60/4)
stack(
  s("bd*4").gain(0.95).shape(0.2).orbit(1).duckorbit(2).duckdepth(0.88).duckattack(0.15)._scope(),
  n("<0 0 3 2>*4").scale("g1:minor").s("supersaw").detune(0.22).lpf(540).lpenv(3).lpd(0.14).shape(0.3).gain(0.7).orbit(2),
  n("<[0,2,4,7] [5,7,9,12] [3,5,7,10] [2,4,6,9]>").scale("g3:minor").s("supersaw").detune(0.28).hpf(240).lpf(slider(1900, 400, 5200)).room(0.45).gain(0.48).orbit(2)._pianoroll(),
  n("7 7 5 7 9 ~ 7 5").scale("g3:minor").s("sawtooth").attack(0.01).decay(0.18).sustain(0.35).lpf(3200).delay(0.35).delaytime(0.375).room(0.4).gain(0.42).jux(rev),
  s("<[~ cp ~ cp] [~ cp ~ cp] [sd*4] [sd*8 sd*16]>, [~ hh]*4").hpf(350).gain(0.55)
)`,
        linea_nueva: 7,
      },
      {
        explicacion:
          'Completamos el drop con un riser de ruido blanco (s("white")) cuyo filtro pasa-altos sube a lo largo de 4 ciclos bombeando con la órbita 2.',
        codigo_acumulado: `setcps(128/60/4)
stack(
  s("bd*4").gain(0.95).shape(0.2).orbit(1).duckorbit(2).duckdepth(0.88).duckattack(0.15)._scope(),
  n("<0 0 3 2>*4").scale("g1:minor").s("supersaw").detune(0.22).lpf(540).lpenv(3).lpd(0.14).shape(0.3).gain(0.7).orbit(2),
  n("<[0,2,4,7] [5,7,9,12] [3,5,7,10] [2,4,6,9]>").scale("g3:minor").s("supersaw").detune(0.28).hpf(240).lpf(slider(1900, 400, 5200)).room(0.45).gain(0.48).orbit(2)._pianoroll(),
  n("7 7 5 7 9 ~ 7 5").scale("g3:minor").s("sawtooth").attack(0.01).decay(0.18).sustain(0.35).lpf(3200).delay(0.35).delaytime(0.375).room(0.4).gain(0.42).jux(rev),
  s("<[~ cp ~ cp] [~ cp ~ cp] [sd*4] [sd*8 sd*16]>, [~ hh]*4").hpf(350).gain(0.55),
  s("white").hpf(sine.range(450, 4800).slow(4)).lpf(6500).gain(0.16).room(0.5).orbit(2)
)`,
        linea_nueva: 8,
      },
    ],
  },
  {
    id: 'acid-live-trance',
    title: 'Acid Live Trance',
    artistInspiration: 'Estilo Switch Angel',
    genre: 'Live Acid Trance / Algorave',
    bpm: 140,
    summary: '140 BPM · Semicorcheas ácidas con slider() en vivo, bajo supersaw con detune, ._pianoroll() y ._scope().',
    pasos: [
      {
        explicacion:
          'Subimos a 140 BPM con un pulso trance contundente en la órbita 1, osciloscopio inline ._scope() y sidechain rápido (.duckattack(0.12)).',
        codigo_acumulado: `setcps(140/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.82).duckattack(0.12)._scope()
)`,
        linea_nueva: 3,
      },
      {
        explicacion:
          'Anclamos la sección grave con un bajo supersaw en La frigio dos octavas abajo, con .detune(0.22) y envolvente de filtro en la órbita 2.',
        codigo_acumulado: `setcps(140/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.82).duckattack(0.12)._scope(),
  n("0 0 0 0 1 1 -1 -1").scale("a1:phrygian").s("supersaw").detune(0.22).lpf(460).lpenv(3.5).lpd(0.14).gain(0.68).orbit(2)
)`,
        linea_nueva: 4,
      },
      {
        explicacion:
          'Introducimos la secuencia ácida de 16 semicorcheas con slider() en vivo en el corte del filtro, resonancia alta (.lpq(9)), .distort(0.25) y ._pianoroll().',
        codigo_acumulado: `setcps(140/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.82).duckattack(0.12)._scope(),
  n("0 0 0 0 1 1 -1 -1").scale("a1:phrygian").s("supersaw").detune(0.22).lpf(460).lpenv(3.5).lpd(0.14).gain(0.68).orbit(2),
  n("0 4 7 1 0 7 4 3 0 8 7 4 1 3 4 7").scale("a3:phrygian").s("sawtooth").lpf(slider(950, 220, 4200)).lpq(9).lpenv(5).lpd(0.12).distort(0.25).gain(0.45)._pianoroll()
)`,
        linea_nueva: 5,
      },
      {
        explicacion:
          'Abrimos el horizonte armónico con un pad trance supersaw filtrado con .hpf(320) y reverb amplia bombeando en la órbita 2.',
        codigo_acumulado: `setcps(140/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.82).duckattack(0.12)._scope(),
  n("0 0 0 0 1 1 -1 -1").scale("a1:phrygian").s("supersaw").detune(0.22).lpf(460).lpenv(3.5).lpd(0.14).gain(0.68).orbit(2),
  n("0 4 7 1 0 7 4 3 0 8 7 4 1 3 4 7").scale("a3:phrygian").s("sawtooth").lpf(slider(950, 220, 4200)).lpq(9).lpenv(5).lpd(0.12).distort(0.25).gain(0.45)._pianoroll(),
  n("<[0,4,7,11] [1,5,8,12]>").scale("a3:phrygian").s("supersaw").attack(0.25).release(0.6).hpf(320).lpf(1800).room(0.65).gain(0.32).orbit(2)
)`,
        linea_nueva: 6,
      },
      {
        explicacion:
          'Sumamos hi-hats trance a contratiempo y percusión sincopada con paneo automático .pan(sine.slow(4)) para sensación hipnótica.',
        codigo_acumulado: `setcps(140/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.82).duckattack(0.12)._scope(),
  n("0 0 0 0 1 1 -1 -1").scale("a1:phrygian").s("supersaw").detune(0.22).lpf(460).lpenv(3.5).lpd(0.14).gain(0.68).orbit(2),
  n("0 4 7 1 0 7 4 3 0 8 7 4 1 3 4 7").scale("a3:phrygian").s("sawtooth").lpf(slider(950, 220, 4200)).lpq(9).lpenv(5).lpd(0.12).distort(0.25).gain(0.45)._pianoroll(),
  n("<[0,4,7,11] [1,5,8,12]>").scale("a3:phrygian").s("supersaw").attack(0.25).release(0.6).hpf(320).lpf(1800).room(0.65).gain(0.32).orbit(2),
  s("[~ hh]*4, [~ hh:2]/2, ~ cp ~ cp").hpf(480).gain(0.5).pan(sine.slow(4))
)`,
        linea_nueva: 7,
      },
      {
        explicacion:
          'Potenciamos la línea ácida con eco estéreo (.delay(0.4).delaytime(0.375)), .jux(rev) y variación doble velocidad cada 4 ciclos.',
        codigo_acumulado: `setcps(140/60/4)
stack(
  s("bd*4").gain(0.95).orbit(1).duckorbit(2).duckdepth(0.82).duckattack(0.12)._scope(),
  n("0 0 0 0 1 1 -1 -1").scale("a1:phrygian").s("supersaw").detune(0.22).lpf(460).lpenv(3.5).lpd(0.14).gain(0.68).orbit(2),
  n("0 4 7 1 0 7 4 3 0 8 7 4 1 3 4 7").scale("a3:phrygian").s("sawtooth").lpf(slider(950, 220, 4200)).lpq(9).lpenv(5).lpd(0.12).distort(0.25).delay(0.38).delaytime(0.375).gain(0.45).jux(rev).every(4, x => x.fast(2))._pianoroll(),
  n("<[0,4,7,11] [1,5,8,12]>").scale("a3:phrygian").s("supersaw").attack(0.25).release(0.6).hpf(320).lpf(1800).room(0.65).gain(0.32).orbit(2),
  s("[~ hh]*4, [~ hh:2]/2, ~ cp ~ cp").hpf(480).gain(0.5).pan(sine.slow(4))
)`,
        linea_nueva: 5,
      },
    ],
  },
  {
    id: 'hypnotic-peak-techno',
    title: 'Hypnotic Peak-Time Techno',
    artistInspiration: 'Estilo Charlotte de Witte / Tale Of Us',
    genre: 'Peak-Time / Melodic Techno',
    bpm: 134,
    summary: '134 BPM · Bombo rumble profundo, arpegio oscuro hipnótico, polirritmia euclidiana y automatizaciones .slow(8).',
    pasos: [
      {
        explicacion:
          'Establecemos 134 BPM con un bombo techno sólido y ligeramente saturado en la órbita 1 disparando sidechain sobre la órbita 2 y mostrando su onda con ._scope().',
        codigo_acumulado: `setcps(134/60/4)
stack(
  s("bd*4").shape(0.25).gain(0.95).orbit(1).duckorbit(2).duckdepth(0.84).duckattack(0.14)._scope()
)`,
        linea_nueva: 3,
      },
      {
        explicacion:
          'Creamos el clásico rumble de club: una segunda capa de bombo empapada en reverb oscura (.room(0.82).lpf(165).distort(0.45)) bombeando en la órbita 2.',
        codigo_acumulado: `setcps(134/60/4)
stack(
  s("bd*4").shape(0.25).gain(0.95).orbit(1).duckorbit(2).duckdepth(0.84).duckattack(0.14)._scope(),
  s("bd*4").room(0.82).lpf(165).distort(0.45).gain(0.58).orbit(2)
)`,
        linea_nueva: 4,
      },
      {
        explicacion:
          'Añadimos un arpegio hipnótico oscuro en Fa menor con filtro modulable por slider() en vivo, envolvente percusiva (.lpenv(4.5).lpd(0.14)) y ._pianoroll().',
        codigo_acumulado: `setcps(134/60/4)
stack(
  s("bd*4").shape(0.25).gain(0.95).orbit(1).duckorbit(2).duckdepth(0.84).duckattack(0.14)._scope(),
  s("bd*4").room(0.82).lpf(165).distort(0.45).gain(0.58).orbit(2),
  n("0 3 7 6 0 3 10 7").scale("f2:minor").s("sawtooth").lpf(slider(780, 200, 3600)).lpq(7).lpenv(4.5).lpd(0.14).gain(0.5).orbit(2)._pianoroll()
)`,
        linea_nueva: 5,
      },
      {
        explicacion:
          'Incorporamos un pad melódico tenso con automatización larga de filtro (.slow(8)) y .hpf(300) para crear narrativa tipo Tale Of Us sin embarrar el sub.',
        codigo_acumulado: `setcps(134/60/4)
stack(
  s("bd*4").shape(0.25).gain(0.95).orbit(1).duckorbit(2).duckdepth(0.84).duckattack(0.14)._scope(),
  s("bd*4").room(0.82).lpf(165).distort(0.45).gain(0.58).orbit(2),
  n("0 3 7 6 0 3 10 7").scale("f2:minor").s("sawtooth").lpf(slider(780, 200, 3600)).lpq(7).lpenv(4.5).lpd(0.14).gain(0.5).orbit(2)._pianoroll(),
  n("<[0,4,7] [1,5,8]>").scale("f3:minor").s("supersaw").attack(0.4).release(0.8).hpf(300).lpf(sine.range(500, 2800).slow(8)).room(0.7).gain(0.28).orbit(2)
)`,
        linea_nueva: 6,
      },
      {
        explicacion:
          'Metemos percusiones metálicas polirrítmicas usando ritmos euclidianos (5,16) y (3,16) con corte de graves .hpf(600) y movimiento estéreo.',
        codigo_acumulado: `setcps(134/60/4)
stack(
  s("bd*4").shape(0.25).gain(0.95).orbit(1).duckorbit(2).duckdepth(0.84).duckattack(0.14)._scope(),
  s("bd*4").room(0.82).lpf(165).distort(0.45).gain(0.58).orbit(2),
  n("0 3 7 6 0 3 10 7").scale("f2:minor").s("sawtooth").lpf(slider(780, 200, 3600)).lpq(7).lpenv(4.5).lpd(0.14).gain(0.5).orbit(2)._pianoroll(),
  n("<[0,4,7] [1,5,8]>").scale("f3:minor").s("supersaw").attack(0.4).release(0.8).hpf(300).lpf(sine.range(500, 2800).slow(8)).room(0.7).gain(0.28).orbit(2),
  s("hh(5,16), [~ hh:2]*4, metal(3,16)").hpf(600).gain(0.46).pan(sine.slow(4))
)`,
        linea_nueva: 7,
      },
      {
        explicacion:
          'Rematamos el tema con un pulso metálico FM agudo, delay sincronizado a semicorchea (.delaytime(0.25)) y espacialidad .jux(rev) para máxima inmersión.',
        codigo_acumulado: `setcps(134/60/4)
stack(
  s("bd*4").shape(0.25).gain(0.95).orbit(1).duckorbit(2).duckdepth(0.84).duckattack(0.14)._scope(),
  s("bd*4").room(0.82).lpf(165).distort(0.45).gain(0.58).orbit(2),
  n("0 3 7 6 0 3 10 7").scale("f2:minor").s("sawtooth").lpf(slider(780, 200, 3600)).lpq(7).lpenv(4.5).lpd(0.14).delay(0.32).delaytime(0.25).gain(0.5).orbit(2)._pianoroll(),
  n("<[0,4,7] [1,5,8]>").scale("f3:minor").s("supersaw").attack(0.4).release(0.8).hpf(300).lpf(sine.range(500, 2800).slow(8)).room(0.7).gain(0.28).orbit(2),
  s("hh(5,16), [~ hh:2]*4, metal(3,16)").hpf(600).gain(0.46).pan(sine.slow(4)),
  n("~ 12 ~ 10").scale("f3:minor").s("sine").fm(3.5).fmh(2.01).decay(0.12).sustain(0).hpf(500).delay(0.35).delaytime(0.25).room(0.6).gain(0.3).jux(rev)
)`,
        linea_nueva: 8,
      },
    ],
  },
];
