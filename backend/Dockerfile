# 1. Use official Python image
FROM python:3.14-slim

# 2. Set working directory
WORKDIR /app

# 3. Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 4. Copy all source code
COPY . .

# 5. Run as a non-root user that can write the trained model
RUN useradd --uid 1000 app && mkdir -p models && chown app models
USER app

# 6. Expose FastAPI port
EXPOSE 8000

# 7. Command to run the FastAPI app (trains a model on first start if there is none)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
