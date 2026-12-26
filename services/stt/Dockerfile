FROM python:3.11-slim AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/cache/huggingface \
    LD_LIBRARY_PATH=/usr/local/lib/python3.11/site-packages/nvidia/cublas/lib:/usr/local/lib/python3.11/site-packages/nvidia/cudnn/lib

WORKDIR /srv

COPY requirements.txt .
RUN pip install -r requirements.txt

# Same UID as the TTS image: both services share the model cache volume.
RUN useradd --create-home --uid 1000 voxera \
    && mkdir -p /cache/huggingface /data/outputs \
    && chown -R voxera:voxera /cache /data

COPY app ./app
COPY scripts ./scripts

USER voxera
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]


FROM runtime AS test
USER root
COPY requirements-dev.txt .
RUN pip install -r requirements-dev.txt
COPY tests ./tests
USER voxera
CMD ["python", "-m", "pytest", "-q", "-p", "no:cacheprovider"]
