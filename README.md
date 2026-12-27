# Voice Translate in Real Time

Traducción de voz del español al inglés conservando la voz de quien habla, con modelos locales.

Recibe una grabación en español y devuelve el audio en inglés, por turnos. También muestra subtítulos en español de reuniones en inglés, con quién dijo cada cosa. Se usa desde el navegador, en `http://localhost:3100`, y por detrás hay cinco APIs:

- **Pipeline** (puerto 8003): coordina a los demás. Es el que usa la aplicación web.
- **TTS** (puerto 8000): genera voz en inglés o español a partir de un texto y una muestra de voz, con [Chatterbox Multilingual V3](https://github.com/resemble-ai/chatterbox).
- **STT** (puerto 8001): transcribe audio en español o inglés, con [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper).
- **Traducción** (puerto 8002): traduce texto del español al inglés, y del inglés al español, con el LLM local [Qwen3-4B](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507), que corre en un contenedor aparte (`llm`). Si falla, usa [OPUS-MT](https://huggingface.co/Helsinki-NLP/opus-mt-es-en) en CPU.
- **Hablantes** (puerto 8004): separa las voces de una reunión, en CPU, con [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx).

El plan completo está en [AGENTS.md](AGENTS.md).

## Requisitos

- Docker Desktop con WSL 2
- GPU NVIDIA con 12 GB de memoria y el driver actualizado. Con menos, dejá `LLM_URL` vacío en `.env` y ejecutá `docker compose stop llm`
- Unos 35 GB libres para las imágenes y los modelos, más el espacio que use la caché de construcción de Docker

## Inicio

```powershell
docker compose up -d --build
docker compose logs -f
```

El primer inicio descarga unos 7,5 GB de modelos, que quedan guardados en volúmenes de Docker. Después abrí `http://localhost:3100`: la página avisa mientras se cargan los modelos. Para ver el estado de cada servicio, entrá a `http://localhost:8003/health`.

## Uso

1. En **Voces**, tocá **Agregar voz**, grabá entre 15 y 30 segundos en español y guardala.
2. En **Traducir**, tocá el micrófono o la barra espaciadora, hablá hasta un minuto y volvé a tocarlo.
3. El audio en inglés se reproduce solo, oración por oración, a medida que se genera.

Con el **modo conversación** no hace falta tocar el botón en cada frase: la aplicación traduce cada vez que hacés una pausa. Activá **Uso auriculares** solo si los tenés puestos; así podés seguir hablando mientras suena la traducción. Sin auriculares, el micrófono se ignora en ese momento para no traducir su propio audio.

### Reuniones en inglés

1. En **Reuniones**, tocá **Empezar subtítulos** y elegí qué escuchar:
   - **Meet o Slack en el navegador:** la pestaña de la reunión, con la opción de compartir su audio activada.
   - **Teams o Slack de escritorio:** la ventana, con su audio. Si el navegador no lo ofrece, elegí la pantalla completa y activá el audio del sistema; en ese caso también se traduce cualquier otro sonido de la PC.
2. Tocá **Subtítulos flotantes** para verlos en una ventana chica encima de la reunión.
3. Tocá **Persona 1**, **Persona 2**... para ponerles nombre. Si alguien aparece dos veces, usá el mismo nombre y se unen.

Funciona en Chrome y Edge. Usá auriculares si activás **Incluir lo que digo yo en inglés**; si no, el micrófono también escucha a los demás. Las frases muy cortas pueden quedar **Sin identificar** y, cuando varias personas hablan a la vez, puede equivocarse de persona.

El audio no sale de tu PC ni se guarda; el texto queda en el navegador hasta que lo borres. Avisá a los participantes antes de transcribir: en algunos lugares es obligatorio.

### Otras secciones

- **Historial:** los textos y audios de tus traducciones. Se guardan solo en ese navegador; si borrás sus datos, se pierden. Se puede desactivar en Ajustes.
- **Voces:** escuchar, elegir y borrar voces. Las muestras se guardan en `voices/`.
- **Ajustes:** micrófono, pausa que separa las frases y glosario. Guardar el glosario modifica `config/glossary.txt`.

Se puede instalar como aplicación desde la barra de direcciones de Chrome o Edge. Los servicios de Docker tienen que estar corriendo igual.

El resto de esta guía es para usar los servicios desde la terminal.

Para cambiar los puertos o los modelos, copiá `.env.example` como `.env` y editalo.

## Traducir una grabación

Guardá el audio en español en `voices/` (por ejemplo, `voices/mi_voz.wav`) y ejecutá:

```powershell
docker compose exec pipeline python scripts/translate_file.py /data/voices/mi_voz.wav --voice mi_voz
```

`--voice` indica qué muestra de `voices/` se usa para clonar; puede ser la misma grabación. El resultado queda en `outputs/mi_voz_en.wav`.

La API está en `http://localhost:8003/docs`: `POST /v1/speech-translate` recibe `file` y, opcionalmente, `voice` y `cfg_weight`. Devuelve un JSON con los dos textos, los tiempos de cada etapa y el audio WAV en base64. `POST /v1/speech-translate/stream` recibe lo mismo y responde de a poco, con un JSON por línea: transcripción, traducción y un audio por oración.

## Clonar tu voz

1. Grabá entre 15 y 30 segundos, sin música ni ruido. Los primeros 10 segundos son los que más influyen.
2. Guardá el archivo como `voices/mi_voz.wav`. También se admiten `.flac`, `.mp3` y `.m4a`.
3. Generá las tres frases de prueba:

```powershell
docker compose exec tts python scripts/benchmark.py --voice mi_voz
```

Si el inglés sale con mucho acento, repetí la prueba con `--cfg-weight 0` y compará.

Los audios quedan en `outputs/`. Las carpetas `voices/` y `outputs/` están excluidas de git. Usá solo tu voz o la de personas que lo hayan autorizado.

## API de voz (TTS)

La documentación interactiva está en `http://localhost:8000/docs`. Ejemplo en PowerShell:

```powershell
$body = @{ text = "Hello, this is my cloned voice."; voice = "mi_voz"; language = "en" } | ConvertTo-Json
Invoke-WebRequest http://localhost:8000/v1/synthesize -Method Post -UseBasicParsing -ContentType "application/json; charset=utf-8" -Body $body -OutFile outputs/prueba.wav
```

| Campo | Descripción |
| --- | --- |
| `text` | Texto a generar, hasta 300 caracteres |
| `voice` | Nombre del archivo en `voices/`, sin extensión. Si se omite, usa la voz incluida en el modelo |
| `language` | Idioma del texto: `en` (por defecto) o `es` |
| `exaggeration` | Expresividad, de 0 a 2 (por defecto 0.5) |
| `cfg_weight` | De 0 a 1 (por defecto 0.5). Si se filtra el acento de la muestra, probá con 0 |

Para administrar las muestras: `GET /v1/voices` las lista, `POST /v1/voices` agrega una (`name`, `file` y `consent=true`) y `DELETE /v1/voices/{name}` la borra. Al agregarla se convierte a WAV, se quita el silencio inicial y se exigen al menos 5 segundos de audio.

## API de transcripción (STT)

La documentación interactiva está en `http://localhost:8001/docs`. Recibe un archivo de audio de hasta 25 MB y, opcionalmente, `language` (`es` por defecto, o `en`):

```powershell
curl.exe -F "file=@voices/mi_voz.wav" http://localhost:8001/v1/transcribe
```

Devuelve el texto completo, los segmentos con sus tiempos y la duración del proceso.

Los términos técnicos que Whisper debe reconocer están en `config/glossary.txt`, uno por línea. Agregá los que uses seguido; los cambios se aplican en la siguiente transcripción.

Para comparar modelos con tus grabaciones, creá `outputs/mis_muestras/` con cada audio y un `.txt` del mismo nombre que tenga las palabras exactas:

```powershell
docker compose exec stt python scripts/compare_models.py --samples /data/outputs/mis_muestras
```

Sin `--samples`, usa frases sintéticas generadas por el servicio TTS.

## API de traducción

La documentación interactiva está en `http://localhost:8002/docs`. Recibe hasta 5000 caracteres. Traduce del español al inglés; con `source = "en"`, al revés:

```powershell
$body = @{ text = "Hola, mañana revisamos el pull request." } | ConvertTo-Json
Invoke-RestMethod http://localhost:8002/v1/translate -Method Post -ContentType "application/json; charset=utf-8" -Body $body
```

El campo `engine` indica quién tradujo: `llm` u `opus` (el respaldo, menos preciso con términos técnicos). Para evaluar la calidad:

```powershell
docker compose exec translate python scripts/evaluate.py
docker compose exec translate python scripts/evaluate.py --source en
```

Los servicios no tienen autenticación y solo aceptan conexiones desde esta PC.

## Tests

No necesitan GPU ni descargan modelos:

```powershell
docker compose run --rm --build tts-test
docker compose run --rm --build stt-test
docker compose run --rm --build translate-test
docker compose run --rm --build pipeline-test
docker compose run --rm --build speakers-test
docker compose build web
```
