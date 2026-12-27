# Converts the original weights to CTranslate2. PyTorch stays in this stage.
FROM python:3.11-slim AS model
ENV PIP_NO_CACHE_DIR=1
RUN pip install torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu
RUN pip install ctranslate2==4.9.5 "transformers==4.57.*" sentencepiece sacremoses
RUN ct2-transformers-converter --model Helsinki-NLP/opus-mt-es-en \
    --revision c96e2c5399ebfae4fc43d9669556b9afa74bb69d \
    --quantization int8 --copy_files source.spm target.spm \
    --output_dir /models/es-en
RUN ct2-transformers-converter --model Helsinki-NLP/opus-mt-en-es \
    --revision 5bc4493d463cf000c1f0b50f8d56886a392ed4ab \
    --quantization int8 --copy_files source.spm target.spm \
    --output_dir /models/en-es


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
COPY scripts ./scripts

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
