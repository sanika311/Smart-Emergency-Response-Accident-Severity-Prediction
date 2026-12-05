# 🚑 Smart Emergency Response & Accident Severity Prediction System

An integrated full-stack machine learning web application that combines synthetic road accident data analysis, interactive visualizations, ML-based accident severity prediction (`Slight`, `Serious`, `Fatal`), batch CSV prediction, CSV export, and automated PDF summary reporting.

---

## 🎯 Project Objectives

1. Develop a web-based system for accident data analysis.
2. Generate or load a structured CSV dataset (`25,000` default, configurable up to `120,000` records).
3. Preprocess accident-related features for machine learning (`StandardScaler` + `OneHotEncoder`).
4. Train a Random Forest classifier to predict accident severity (`Slight`, `Serious`, `Fatal`).
5. Display accident statistics using interactive charts (Recharts).
6. Evaluate the trained model using classification metrics (Accuracy, Precision, Recall, F1-Score, ROC-AUC, Confusion Matrix).
7. Support CSV upload and batch severity prediction.
8. Allow users to export filtered data and prediction results as CSV.
9. Generate a concise PDF summary report using ReportLab.
10. Provide a clean, responsive, and understandable user interface.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React, Vite, JavaScript, Tailwind CSS, Recharts, Lucide React, Axios |
| **Backend & ML** | Python, Flask, Flask-CORS, Pandas, NumPy, Scikit-learn, Joblib, ReportLab |
| **Deployment** | GitHub, Vercel (Frontend), Render (Backend) |

---

## 📁 Project Structure

```text
accident_prediction/
├── .vscode/tasks.json           # VS Code one-click launch tasks
├── data/
│   ├── accidents.csv            # Synthetic dataset (25,000 rows default; 120,000 supported)
│   └── sample_batch.csv         # Sample CSV for testing Batch CSV Prediction
├── backend/
│   ├── app.py                   # Flask REST API server
│   ├── generate_dataset.py      # Synthetic accident dataset generator
│   ├── train_model.py           # Preprocessing + Random Forest training & evaluation
│   ├── pdf_report.py            # ReportLab PDF summary generator
│   ├── requirements.txt         # Python dependencies
│   ├── Procfile                 # Render WSGI startup command
│   ├── render.yaml              # Render deployment blueprint
│   └── models/
│       ├── severity_pipeline.joblib
│       └── model_metrics.json
└── frontend/
    ├── package.json
    ├── vite.config.js           # Proxies /api to http://127.0.0.1:5000 in dev
    ├── vercel.json              # Vercel SPA routing config
    ├── .env.example
    └── src/
        ├── api/client.js
        ├── components/
        └── pages/
```

---

## 💻 Running Locally in VS Code

### 1. Backend Setup (Terminal 1)

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Generate dataset (25,000 default, or --rows 120000 for full scale)
backend\.venv\Scripts\python.exe backend\generate_dataset.py --rows 25000

# Train ML pipeline & compute metrics
backend\.venv\Scripts\python.exe backend\train_model.py

# Start Flask API on http://127.0.0.1:5000
backend\.venv\Scripts\python.exe backend\app.py
```

### 2. Frontend Setup (Terminal 2)

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🚀 Deployment (Render + Vercel)

### Backend on Render
1. Go to [Render](https://render.com) → **New +** → **Web Service** and connect `sanika311/Smart-Emergency-Response-Accident-Severity-Prediction`.
2. Set **Root Directory** to `backend`.
3. **Build Command:**
   `pip install -r requirements.txt && python generate_dataset.py --rows 25000 && python train_model.py`
4. **Start Command:**
   `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 120`

### Frontend on Vercel
1. Go to [Vercel](https://vercel.com) → **Add New Project** and import `sanika311/Smart-Emergency-Response-Accident-Severity-Prediction`.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable: `VITE_API_BASE_URL` = your Render service URL.
4. Click **Deploy**.
