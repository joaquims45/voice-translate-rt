# VOXERA (voice-translate-rt)

Traducción de voz del español al inglés conservando la voz de quien habla, con modelos locales.

Por ahora incluye la primera etapa: un servicio que genera voz en inglés o español a partir de un texto y una muestra de voz, con [Chatterbox Multilingual V3](https://github.com/resemble-ai/chatterbox). El plan completo está en [AGENTS.md](AGENTS.md).

## Requisitos

- Docker Desktop con WSL 2
- GPU NVIDIA con el driver actualizado
- Unos 15 GB libres para la imagen y los modelos, más el espacio que use la caché de construcción de Docker

## Inicio

```powershell
docker compose up -d --build
docker compose logs -f tts
```

El primer inicio descarga unos 3,2 GB de modelos, que quedan guardados en un volumen de Docker. El servicio está listo cuando `http://localhost:8000/health` responde `"status": "ready"`.

Para cambiar el puerto o el modelo, copiá `.env.example` como `.env` y editalo.

## Clonar tu voz

1. Grabá entre 15 y 30 segundos, sin música ni ruido. Los primeros 10 segundos son los que más influyen.
2. Guardá el archivo como `voices/mi_voz.wav`. También se admiten `.flac`, `.mp3` y `.m4a`.
3. Generá las tres frases de prueba:

```powershell
docker compose exec tts python scripts/benchmark.py --voice mi_voz
```

Si el inglés sale con mucho acento, repetí la prueba con `--cfg-weight 0` y compará.

Los audios quedan en `outputs/`. Las carpetas `voices/` y `outputs/` están excluidas de git. Usá solo tu voz o la de personas que lo hayan autorizado.

## API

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

El servicio no tiene autenticación y solo acepta conexiones desde esta PC.

## Tests

No necesitan GPU ni descargan modelos:

```powershell
docker compose run --rm --build tts-test
```
