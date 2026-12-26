# AGENTS.md

Guía para agentes y personas que trabajen en este repositorio.

## Objetivo

VOXERA traduce voz del español al inglés conservando la voz de quien habla. Todo corre localmente, sin APIs pagas ni créditos externos.

```
Micrófono → STT (es) → Traducción es→en → TTS con voz clonada (en) → Audio
```

Equipo de referencia: RTX 3060 de 12 GB, 32 GB de RAM, i7-12700KF, Windows 11 con Docker Desktop (WSL 2). Los modelos de todo el pipeline tienen que convivir en esos 12 GB de VRAM.

## Estado

El pipeline por turnos (fase 4) funciona de punta a punta. Queda pendiente de las fases 1 a 3: evaluar la clonación y el reconocimiento de voz con grabaciones reales, y mejorar los términos técnicos en la traducción.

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
| `services/translate/app/` | API de traducción es→en con OPUS-MT, en CPU |
| `services/translate/scripts/evaluate.py` | Traduce diez frases fijas y controla los términos técnicos |
| `services/translate/tests/` | Tests de la API con un motor falso, sin modelo |
| `services/pipeline/app/` | Coordina los tres servicios: audio en español → audio en inglés |
| `services/pipeline/scripts/translate_file.py` | Traduce una grabación y muestra el tiempo de cada etapa |
| `services/pipeline/tests/` | Tests con servicios simulados |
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
docker compose exec tts python scripts/benchmark.py --voice mi_voz
docker compose exec stt python scripts/compare_models.py
docker compose exec translate python scripts/evaluate.py
docker compose exec pipeline python scripts/translate_file.py /data/voices/mi_voz.wav --voice mi_voz
docker compose down                                              # detener
```

No uses `docker compose down -v` salvo que quieras volver a descargar los modelos.

## Plan

### Fase 1: clonación y API de voz
- [x] Servicio FastAPI con Chatterbox Multilingual V3
- [x] Docker con GPU
- [x] Benchmark con tres frases: presentación, explicación técnica y entrevista
- [ ] Evaluar el parecido y la pronunciación con una muestra propia

**Criterio de salida:** la voz generada se reconoce como la original y el inglés se entiende sin esfuerzo. Si no se cumple, evaluar OpenVoice V2 antes de seguir.

### Fase 2: reconocimiento de voz
- [x] Servicio con Faster-Whisper en Docker con GPU
- [x] Comparar `small` y `large-v3-turbo` con audio sintético
- [ ] Repetir la comparación con grabaciones reales y elegir el modelo

Medición del 2026-12-26 con cuatro frases sintéticas (18,1 s de audio, 56 palabras):

| Modelo | Palabras con error | Tiempo total |
| --- | --- | --- |
| `small` | 1 | 1,78 s |
| `large-v3-turbo` | 2 | 1,29 s |

La diferencia es de una palabra, así que no decide nada. `large-v3-turbo` queda por defecto de forma provisoria. Con los dos servicios cargados, la GPU usaba 5,8 GB en total, incluido el escritorio de Windows.

**Criterio de salida:** transcribe correctamente frases reales, incluidos los términos técnicos en inglés, y convive con el TTS en la GPU.

### Fase 3: traducción
- [x] Traducción local es→en con `Helsinki-NLP/opus-mt-es-en`, en CPU
- [x] Conjunto fijo de diez frases de prueba
- [ ] Comparar con un LLM cuantizado: OPUS-MT falla en algunos términos técnicos

Evaluación del 2026-12-26: conserva 30 de 33 términos, con 0,11 s por frase en CPU. El criterio de salida **no se cumple** por estos errores:

| Español | OPUS-MT | Esperado |
| --- | --- | --- |
| memory leak | memory lead | memory leak |
| lo mergeamos | waltz it in | merge it |
| el token está vencido | the token is defeated | the token is expired |

**Criterio de salida:** las traducciones conservan el sentido y los términos técnicos en un conjunto fijo de frases de prueba.

### Fase 4: pipeline por turnos
- [x] Endpoint que recibe audio en español y devuelve audio en inglés
- [x] División de textos largos por oraciones
- [x] Medición del tiempo de cada etapa

Medición del 2026-12-26 con audio sintético y la voz incluida en el modelo:

| Audio de entrada | Transcribir | Traducir | Generar voz | Total |
| --- | --- | --- | --- | --- |
| 4,1 s | 0,55 s | 0,18 s | 3,25 s | 3,97 s |
| 5,3 s | 0,34 s | 0,17 s | 3,17 s | 3,67 s |
| 30,9 s | 0,87 s | 0,28 s | 17,62 s | 18,77 s |

La generación de voz ocupa entre el 80 % y el 95 % del tiempo: es la etapa que hay que optimizar en la fase 6. Con los cuatro servicios cargados, la GPU usaba 6,2 GB, incluido el escritorio de Windows.

Los errores se arrastran entre etapas: Whisper transcribió "mergeamos" como "mergíamos" y la traducción terminó en "drop it", que cambia el sentido.

**Criterio de salida:** un audio en español produce un audio en inglés con una sola llamada, y se conoce qué etapa limita la velocidad.

### Fase 5: frontend
- [ ] Aplicación React: grabar, ver transcripción y traducción, reproducir el resultado
- [ ] Alta de la muestra de voz con consentimiento explícito

**Criterio de salida:** se completa una traducción desde el navegador sin usar la terminal.

### Fase 6: tiempo real
- [ ] Detección de voz (VAD), WebSocket y generación por oraciones
- [ ] Definir la latencia objetivo con las mediciones de la fase 4

**Criterio de salida:** se puede mantener una conversación con la latencia objetivo.

## Modelos y licencias

El proyecto puede llegar a ser un producto comercial: verificá la licencia de los **pesos**, no solo la del código, antes de incorporar un modelo.

| Modelo | Uso | Licencia | Decisión |
| --- | --- | --- | --- |
| Chatterbox Multilingual V3 | TTS | MIT | En uso |
| OpenVoice V2 | TTS | MIT | Alternativa |
| Coqui XTTS-v2 | TTS | CPML, no comercial | Descartado |
| F5-TTS | TTS | Pesos CC-BY-NC | Descartado |
| Faster-Whisper (`small`, `large-v3-turbo`) | STT | MIT | En uso |
| opus-mt-es-en | Traducción | Apache-2.0 | En uso; comparar con un LLM |

Sobre Whisper:
- Inventa frases como "Gracias por ver el video" cuando una ventana de 30 segundos tiene casi solo silencio. Con la configuración por defecto pasó en 2 de 18 audios de prueba; con la de `engine.py`, en ninguno. No la cambies sin repetir esa prueba con audios de alrededor de 30 segundos.

Sobre Chatterbox:
- Se instala desde un commit fijo de GitHub. La versión 0.1.7 de PyPI no admite V3.
- El condicionamiento usa sobre todo los primeros 10 segundos de la muestra, así que el comienzo tiene que estar limpio.
- Un pedido admite 300 caracteres porque el modelo se detiene a los 1000 tokens de voz, unos 40 segundos.
- `generate` guarda la voz activa en el modelo. No quites el lock de `engine.py`.

## Reglas

- **Privacidad:** nunca commitees muestras de voz, audios generados ni archivos `.env`.
- **Consentimiento:** cloná solo voces propias o de personas que lo hayan autorizado.
- **Marca de agua:** Chatterbox marca los audios que genera. No la desactives.
- **Red:** los servicios se publican solo en `127.0.0.1`. No tienen autenticación, así que no los expongas.
- **Código:** identificadores, comentarios y commits en inglés; documentación en español.
- **Tests:** los tests de la API no deben requerir GPU ni descargar modelos.
- **Commits:** pequeños, con un solo propósito y en formato Conventional Commits. No agregues `Co-Authored-By` ni otra atribución a herramientas de IA.
- **Plan:** al completar una tarea, actualizá este archivo en el mismo cambio.
