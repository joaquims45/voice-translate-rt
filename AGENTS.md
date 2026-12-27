# AGENTS.md

Guía para agentes y personas que trabajen en este repositorio.

## Objetivo

Voice Translate in Real Time traduce voz del español al inglés conservando la voz de quien habla, y muestra subtítulos en español de reuniones en inglés. Todo corre localmente, sin APIs pagas ni créditos externos.

```
Micrófono → STT (es) → Traducción es→en → TTS con voz clonada (en) → Audio
Reunión → STT (en) + quién habla → Traducción en→es → Subtítulos
```

Equipo de referencia: RTX 3060 de 12 GB, 32 GB de RAM, i7-12700KF, Windows 11 con Docker Desktop (WSL 2). Los modelos de todo el pipeline tienen que convivir en esos 12 GB de VRAM.

## Estado

La aplicación web permite grabar, clonar una voz y traducir por turnos o en modo conversación (fase 6), y subtitular reuniones (fase 7). La clonación se validó con una voz real. Queda pendiente evaluar con grabaciones reales la pronunciación del inglés y el reconocimiento de voz.

Medición del 2026-12-26 en el equipo de referencia, con la voz incluida en el modelo: entre 4,3 y 5,5 s para generar frases de 6,6 a 8,8 s (RTF de 0,63 a 0,67) y 3,5 GB de VRAM reservada como máximo. El audio se entrega completo, sin streaming.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `services/tts/app/` | API FastAPI (`main.py`), modelo (`engine.py`) y configuración (`config.py`) |
| `services/tts/scripts/benchmark.py` | Genera tres frases y mide la velocidad |
| `services/tts/tests/` | Tests de la API con un motor falso, sin GPU |
| `services/stt/app/` | API de reconocimiento de voz con Faster-Whisper, con la misma división |
| `services/stt/scripts/compare_models.py` | Compara modelos de Whisper por errores y velocidad |
| `services/stt/tests/` | Tests de la API con un motor falso, sin GPU |
| `services/translate/app/` | API de traducción es→en y en→es con un LLM local y OPUS-MT de respaldo |
| `services/translate/scripts/evaluate.py` | Traduce frases fijas (29 es→en, 24 en→es) y controla los términos técnicos |
| `services/translate/tests/` | Tests de la API con un motor falso, sin modelo |
| `services/pipeline/app/` | Coordina los servicios: audio en español → audio en inglés, y reunión en inglés → texto en español por persona (`meeting.py`) |
| `services/pipeline/scripts/translate_file.py` | Traduce una grabación y muestra el tiempo de cada etapa |
| `services/pipeline/tests/` | Tests con servicios simulados |
| `services/speakers/app/` | API que indica quién habla en cada momento, en CPU |
| `services/speakers/tests/` | Tests de la API con un motor falso, sin modelos |
| `frontend/` | Aplicación React (Vite, TypeScript), servida por nginx, que también redirige `/api` |
| `config/glossary.txt` | Términos técnicos que Whisper debe reconocer. También se edita desde Ajustes |
| `voices/` | Muestras de voz (ignoradas por git) |
| `outputs/` | Audios generados (ignorados por git) |

Cada etapa del pipeline será un servicio propio en `services/`, con su `Dockerfile` y sus tests.

## Comandos

```powershell
docker compose up -d --build                                     # iniciar
docker compose logs -f tts                                       # ver la carga del modelo
docker compose run --rm --build tts-test                         # tests de TTS
docker compose run --rm --build stt-test                         # tests de STT
docker compose run --rm --build translate-test                   # tests de traducción
docker compose run --rm --build pipeline-test                    # tests del pipeline
docker compose run --rm --build speakers-test                    # tests de hablantes
docker compose build web                                         # compila el frontend y corre sus tests
docker compose exec tts python scripts/benchmark.py --voice mi_voz
docker compose exec stt python scripts/compare_models.py
docker compose exec translate python scripts/evaluate.py
docker compose exec translate python scripts/evaluate.py --source en
docker compose exec pipeline python scripts/translate_file.py /data/voices/mi_voz.wav --voice mi_voz
docker compose down                                              # detener
```

No uses `docker compose down -v` salvo que quieras volver a descargar los modelos.

## Plan

### Fase 1: clonación y API de voz
- [x] Servicio FastAPI con Chatterbox Multilingual V3
- [x] Docker con GPU
- [x] Benchmark con tres frases: presentación, explicación técnica y entrevista
- [x] Evaluar el parecido con una muestra propia: el usuario confirmó que la voz se parece a la suya (2026-12-26)
- [ ] Evaluar la pronunciación y el acento en inglés con esa muestra

**Criterio de salida:** la voz generada se reconoce como la original y el inglés se entiende sin esfuerzo. Si no se cumple, evaluar OpenVoice V2 antes de seguir.

### Fase 2: reconocimiento de voz
- [x] Servicio con Faster-Whisper en Docker con GPU
- [x] Comparar `small` y `large-v3-turbo` con audio sintético
- [x] Glosario de términos técnicos editable
- [ ] Repetir la comparación con grabaciones reales y elegir el modelo

Medición del 2026-12-26 con once frases sintéticas, casi todas técnicas (144 palabras):

| Modelo | Errores sin glosario | Errores con glosario |
| --- | --- | --- |
| `small` | 17 | 8 |
| `large-v3-turbo` | 3 | 2 |

En otra prueba con ocho frases y glosario quedaron parejos (4 y 5 errores), así que la elección de `large-v3-turbo` sigue siendo provisoria.

**Criterio de salida:** transcribe correctamente frases reales, incluidos los términos técnicos en inglés, y convive con el TTS en la GPU.

### Fase 3: traducción
- [x] Traducción local es→en con `Helsinki-NLP/opus-mt-es-en`, en CPU
- [x] Conjunto fijo de 29 frases de prueba
- [x] Comparar con LLM cuantizados y elegir

Evaluación del 2026-12-26:

| Motor | Términos conservados | Tiempo por frase |
| --- | --- | --- |
| OPUS-MT (CPU) | 65 de 69 | 0,11 s |
| Qwen3.5-4B Q4_K_M | 68 de 69 | 0,29 s |
| **Qwen3-4B-Instruct-2507 Q4_K_M** | **69 de 69** | **0,18 s** |

El elegido corre en llama.cpp (servicio `llm`) y usa unos 3 GB de VRAM. También corrige errores de transcripción, como "node.hs" por "Node.js". Si no responde o su respuesta no sirve, se usa OPUS-MT; el campo `engine` de la respuesta indica cuál tradujo. El texto se envía marcado como `<speech>`: sin eso, el LLM contestaba algunos saludos ("Gracias" → "You're welcome"). Agregar ejemplos al pedido empeoró los resultados. El conjunto tiene ahora 29 frases y conserva 77 de 77 términos.

Un LLM puede reformular lo que se dijo: el control de términos no reemplaza leer las traducciones.

**Criterio de salida:** las traducciones conservan el sentido y los términos técnicos en un conjunto fijo de frases de prueba.

### Fase 4: pipeline por turnos
- [x] Endpoint que recibe audio en español y devuelve audio en inglés
- [x] División de textos largos por oraciones
- [x] Medición del tiempo de cada etapa

Medición del 2026-12-26 con audio sintético y la voz incluida en el modelo:

| Audio de entrada | Transcribir | Traducir | Generar voz | Total |
| --- | --- | --- | --- | --- |
| 4,2 s | 1,20 s | 0,22 s | 3,21 s | 4,62 s |
| 5,3 s | 0,35 s | 0,22 s | 3,31 s | 3,88 s |
| 30,9 s | 0,63 s | 1,18 s | 15,77 s | 17,58 s |

La generación de voz ocupa entre el 70 % y el 90 % del tiempo: es la etapa que hay que optimizar en la fase 6. Con todo cargado, la GPU usaba 9,4 GB, incluido el escritorio de Windows. Con un juego abierto a la vez, los tiempos se duplican o más: cerralo antes de medir.

**Criterio de salida:** un audio en español produce un audio en inglés con una sola llamada, y se conoce qué etapa limita la velocidad.

### Fase 5: frontend
- [x] Aplicación React: grabar, ver transcripción y traducción, reproducir el resultado
- [x] Alta y borrado de muestras de voz, con consentimiento explícito
- [x] Rediseño: secciones Traducir, Historial, Voces y Ajustes, reproductor fijo y aplicación instalable
- [x] Historial de textos y audios en el navegador
- [x] Glosario editable desde Ajustes

**Criterio de salida:** se completa una traducción desde el navegador sin usar la terminal. Cumplido el 2026-12-26 en Chrome, con un micrófono simulado.

### Fase 6: tiempo real
- [x] Generación y reproducción por oraciones (`POST /v1/speech-translate/stream`, un evento JSON por línea)
- [x] Modo conversación: el navegador detecta las pausas y envía cada frase
- [ ] Definir la latencia objetivo después de usarlo en conversaciones reales
- [ ] Bajar la latencia de la primera oración: hoy depende de generar la oración completa

Medición del 2026-12-26 con la voz incluida en el modelo, desde que se envía el audio hasta que la primera oración está lista:

| Audio de entrada | Antes (audio completo) | Ahora (primera oración) |
| --- | --- | --- |
| 5,3 s | 3,9 s | 4,4 s |
| 30,9 s | 17,6 s | 4,6 s |

Con una voz clonada, la primera oración estuvo lista entre 4,0 y 4,9 s, y hasta 6,8 s en el primer uso después de reiniciar. Genera a unos 0,75 s por segundo de audio, así que las oraciones siguientes llegan a tiempo.

La mejora aparece cuando hay más de una oración; con una sola no hay diferencia real. En modo conversación se suman 0,7 s de silencio, que es lo que define el fin de una frase. Se usa HTTP con respuesta progresiva en lugar de WebSocket porque alcanza: el audio sube por frases enteras.

**Criterio de salida:** se puede mantener una conversación con la latencia objetivo.

### Fase 7: reuniones
- [x] Subtítulos en español de una reunión en inglés, desde una pestaña, una ventana o la pantalla
- [x] Identificar a cada persona por su voz, con nombres editables
- [x] Ventana flotante, y reuniones guardadas como texto en el navegador
- [ ] Probar en reuniones reales de Meet y de Teams de escritorio
- [ ] Mejorar la identificación cuando hablan varios a la vez
- [ ] Evaluar una extensión de Chrome que tome los nombres reales de Meet
- [ ] Evaluar el camino inverso: hablar en español y que la reunión escuche la voz en inglés, con un micrófono virtual

Medición del 2026-12-27 con tres reuniones grabadas del corpus AMI, cinco minutos de cada una:

| Qué se midió | Resultado |
| --- | --- |
| Voz atribuida a la persona correcta, sin contar cuando hablan varios a la vez | 94,5 % |
| Cantidad de personas detectadas | Correcta en las tres (4, 4 y 2) |
| Tiempo para procesar 10 s de audio | 1 a 1,4 s |
| Términos conservados en→es | 48 de 48 |

A ese tiempo se suma lo que dura la frase, de hasta 8 s. Solo se probó con una página que simula Meet: falta confirmarlo con reuniones reales.

**Criterio de salida:** se puede seguir una reunión real leyendo los subtítulos, y los nombres coinciden con quien habla.

## Modelos y licencias

El proyecto puede llegar a ser un producto comercial: verificá la licencia de los **pesos**, no solo la del código, antes de incorporar un modelo.

| Modelo | Uso | Licencia | Decisión |
| --- | --- | --- | --- |
| Chatterbox Multilingual V3 | TTS | MIT | En uso |
| OpenVoice V2 | TTS | MIT | Alternativa |
| Coqui XTTS-v2 | TTS | CPML, no comercial | Descartado |
| F5-TTS | TTS | Pesos CC-BY-NC | Descartado |
| Faster-Whisper (`small`, `large-v3-turbo`) | STT | MIT | En uso |
| Qwen3-4B-Instruct-2507 | Traducción | Apache-2.0 | En uso |
| opus-mt-es-en, opus-mt-en-es | Traducción | Apache-2.0 | En uso como respaldo |
| pyannote segmentation-3.0 | Hablantes | MIT | En uso |
| WeSpeaker CAM++ (VoxCeleb) | Hablantes | CC-BY-4.0 según una copia de terceros, sin confirmar en la página oficial | En uso; confirmar antes de vender |

Sobre Whisper:
- Inventa frases como "Gracias por ver el video" cuando una ventana de 30 segundos tiene casi solo silencio. Con la configuración por defecto pasó en 2 de 18 audios de prueba; con la de `engine.py`, en ninguno. No la cambies sin repetir esa prueba con audios de alrededor de 30 segundos.
- Tampoco contesta "nada" si recibe ruido o respiración: inventa. Por eso `engine.py` exige 0,25 s de voz clara antes de llamarlo y descarta las frases típicas de subtítulos.
- El glosario va dentro de una frase en español. Como lista suelta de términos en inglés (`hotwords`), hacía que el español poco claro se transcribiera en inglés: "Soy desarrollador fullstack" → "So it is a roll out of full stack". Con ruido moderado, el cambio bajó los errores de 6 a 2 en 60 palabras. Con ruido fuerte sigue fallando (21 de 60).

Sobre las reuniones:
- `speakers` no guarda nada: devuelve un vector por voz y el navegador reconoce a cada persona entre frases (`lib/speakerBook.ts`). Se olvida al terminar la reunión.
- Los umbrales de `speakerBook.ts` y de `MEETING_SEGMENTER` se ajustaron con las grabaciones de AMI. Repetí la medición si los cambiás.
- El audio de una reunión puede ser bajo: con el umbral de volumen del micrófono se perdía el 36 % de la voz. Por eso usa uno menor y sube el volumen de las frases débiles.
- Al traducir al español, pedir voseo o "tú" hacía que el LLM inventara o invirtiera quién hace qué. El pedido usa español latinoamericano neutro.
- Si `speakers` no responde, los subtítulos siguen sin nombres.

Sobre Chatterbox:
- Se instala desde un commit fijo de GitHub. La versión 0.1.7 de PyPI no admite V3.
- El condicionamiento usa sobre todo los primeros 10 segundos de la muestra, así que el comienzo tiene que estar limpio.
- Un pedido admite 300 caracteres porque el modelo se detiene a los 1000 tokens de voz, unos 40 segundos.
- Con textos muy cortos repite ("Hello. Hello.") o agrega palabras, y depende de la voz: con la del usuario pasaba en cerca de la mitad de los casos. En textos de hasta 40 caracteres, el pipeline le hace escuchar el resultado a Whisper y corta lo que sobra (`services/pipeline/app/trim.py`).
- No funcionaron: regenerar según la duración (las voces pausadas disparaban reintentos en falso y triplicaban la espera) ni subir `repetition_penalty` (con 2 o más, el modelo no termina y genera hasta 40 s de audio).
- Probá los cambios de voz con una muestra real, no solo con la voz incluida: se comportan distinto.
- `generate` guarda la voz activa en el modelo. No quites el lock de `engine.py`.

## Frontend

- Para desarrollar con recarga automática: `docker compose up -d` y, en `frontend/`, `npm install` y `npm run dev`. Vite redirige `/api` a los servicios.
- Si cambiás una ruta, actualizala en `nginx.conf` y en `vite.config.ts`.
- La estructura de `src/` sigue la del proyecto `gent-front`:

| Carpeta | Contenido |
| --- | --- |
| `pages/` | Una pantalla por sección, con carga diferida desde `AppRoutes.tsx` |
| `modules/` | Partes propias de una sección |
| `components/` | Componentes compartidos |
| `context/` | Ajustes y avisos (`index.tsx`), sesión de traducción (`session.tsx`) y reunión en curso (`meeting.tsx`) |
| `hooks/api/`, `hooks/apps/` | Hooks que consultan servicios, y hooks de la aplicación |
| `lib/` | Clases sin React: `Segmenter`, `Player`, `Playback`, `LevelMeter`, `SpeakerBook`, y la captura de frases |
| `services/` | API, historial (IndexedDB), ajustes (`localStorage`) y reproductor compartido |
| `helpers/`, `utils/` | Funciones puras, y funciones que usan el navegador |
| `styles/`, `routes/`, `constants/`, `types/` | Tema, secciones del menú, constantes y tipos |

- Cada componente es una carpeta con `index.tsx` y, si hacen falta, `styled.ts` (Emotion) y `types.ts`. Los imports usan `@/` y los tests van junto a lo que prueban.
- Los colores son variables de `styles/theme/colors.css`. El degradado se reserva para el micrófono, el progreso y la acción principal.
- La sesión de traducción vive por encima de las rutas: cambiar de sección no debe cortar la conversación ni el audio.
- La reunión en curso también vive por encima de las rutas y bloquea Traducir mientras dura.
- Los subtítulos flotantes usan Document Picture-in-Picture, que tiene su propio documento: los estilos de Emotion van en una caché aparte.
- Todo audio se reproduce con `services/playback.ts`, nunca con un `<audio>` suelto: así el micrófono se ignora mientras suena.
- La PWA guarda solo la interfaz, nunca `/api`, y pide permiso para actualizarse.
- El puerto es 3100 porque 3000 es el habitual de otros proyectos, y una PWA instalada ahí interceptaría sus páginas.
- Los servicios responden errores en inglés; `src/services/api.ts` los traduce a mensajes en español.
- `src/lib/segmenter.ts` separa las frases comparando el volumen con el ruido de fondo. Los umbrales están en `SEGMENTER_DEFAULTS` y se ajustaron con audio sintético.
- Sin auriculares, el micrófono se ignora mientras suena cualquier audio de la aplicación; si no, la aplicación se traduciría a sí misma.
- El micrófono solo funciona en `localhost` o con HTTPS.

## Reglas

- **Privacidad:** nunca commitees muestras de voz, audios generados ni archivos `.env`.
- **Consentimiento:** cloná solo voces propias o de personas que lo hayan autorizado.
- **Marca de agua:** Chatterbox marca los audios que genera. No la desactives.
- **Red:** los servicios se publican solo en `127.0.0.1`. No tienen autenticación, así que no los expongas.
- **Código:** identificadores, comentarios y commits en inglés; documentación en español.
- **Tests:** los tests de la API no deben requerir GPU ni descargar modelos.
- **Commits:** pequeños, con un solo propósito y en formato Conventional Commits. No agregues `Co-Authored-By` ni otra atribución a herramientas de IA.
- **Plan:** al completar una tarea, actualizá este archivo en el mismo cambio.
