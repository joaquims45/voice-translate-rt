FROM python:3.11-slim AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/cache/huggingface

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg git libsndfile1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /srv

# Separate layer: it is the largest download and rarely changes.
RUN pip install torch==2.6.0 torchaudio==2.6.0 \
    --index-url https://download.pytorch.org/whl/cu124

COPY requirements.txt .
RUN pip install -r requirements.txt

# The cache directory must belong to the user so the named volume inherits it.
RUN useradd --create-home --uid 1000 voxera \
    && mkdir -p /cache/huggingface /data/voices /data/outputs \
    && chown -R voxera:voxera /cache /data

# The tokenizer downloads a dictionary here; keep it in the persistent volume.
ENV PKUSEG_HOME=/cache/huggingface/pkuseg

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
