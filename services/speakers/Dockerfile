FROM python:3.11-slim AS model
ADD --checksum=sha256:24615ee884c897d9d2ba09bb4d30da6bb1b15e685065962db5b02e76e4996488 https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-segmentation-models/sherpa-onnx-pyannote-segmentation-3-0.tar.bz2 /tmp/segmentation.tar.bz2
# The misspelled release name is the real one.
ADD --checksum=sha256:00eddc01af58afef93d870df1138e41711619b4b7c1c505b48106ee003daa833 --chmod=644 https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/wespeaker_en_voxceleb_CAM%2B%2B.onnx /models/embedding.onnx
RUN python -c "import tarfile; tarfile.open('/tmp/segmentation.tar.bz2').extractall('/tmp', filter='data')" \
    && mv /tmp/sherpa-onnx-pyannote-segmentation-3-0/model.onnx /models/segmentation.onnx \
    && mv /tmp/sherpa-onnx-pyannote-segmentation-3-0/LICENSE /models/segmentation-LICENSE


FROM python:3.11-slim AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /srv

COPY requirements.txt .
RUN pip install -r requirements.txt

RUN useradd --create-home --uid 1000 app

COPY --from=model /models /models
COPY app ./app

USER app
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]


FROM runtime AS test
USER root
COPY requirements-dev.txt .
RUN pip install -r requirements-dev.txt
COPY tests ./tests
USER app
CMD ["python", "-m", "pytest", "-q", "-p", "no:cacheprovider"]
