FROM python:3.11-slim
WORKDIR /srv
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app app
COPY data/products.json data/products.json
ENV SAMPLES=/srv/data/products.json PYTHONUNBUFFERED=1
RUN useradd --system app && mkdir /srv/local-s3 && chown app /srv/local-s3
USER app
CMD ["uvicorn", "app.main:create_app", "--factory", "--host", "0.0.0.0", "--port", "8000"]
