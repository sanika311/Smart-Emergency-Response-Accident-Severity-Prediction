# Smart Emergency Response & Accident Severity Prediction System

An integrated full-stack web application combining synthetic road accident data generation, interactive statistical visualizations, machine learning-based severity prediction (`Slight`, `Serious`, `Fatal`), batch CSV inference, CSV data export, and automated PDF summary reporting.

---

## Technology Stack

- **Frontend:** React, Vite, JavaScript, Tailwind CSS, Recharts, Lucide React, Axios
- **Backend & ML:** Python, Flask, Flask-CORS, Pandas, NumPy, Scikit-learn, Joblib, ReportLab
- **Deployment Targets:** GitHub, Vercel (Frontend), Render (Backend)

---

## Project Structure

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

## Running Locally in VS Code

### 1. Backend Setup (Terminal 1)

```powershell
# From the project root:
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Generate dataset (25,000 default, or pass --rows 120000 for full scale)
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

> **Tip:** In VS Code, you can also press `Ctrl+Shift+P` -> **Tasks: Run Task** -> **Start Full Stack (Backend + Frontend)** to launch both servers together.

---

## Pushing to GitHub

1. Install [Git for Windows](https://git-scm.com/download/win) (or run `winget install --id Git.Git -e --source winget` in PowerShell), then restart VS Code.
2. Configure your Git identity (first-time setup):
   ```powershell
   git config --global user.name "Your Name"
   git config --global user.email "your-email@example.com"
   ```
3. Run these commands from the project root (`d:\OneDrive\Desktop\accident_prediction`):
   ```powershell
   git init
   git status
   git add .
   git commit -m "Initial commit: Smart Emergency Response & Accident Severity Prediction System"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
   git push -u origin main
   ```

---

## Deploying to Render (Backend) & Vercel (Frontend)

### Backend on Render
1. Go to [Render](https://render.com) -> **New +** -> **Web Service** and connect your GitHub repository.
2. Set **Root Directory** to `backend`.
3. **Build Command:**
   `pip install -r requirements.txt && python generate_dataset.py --rows 25000 && python train_model.py`
4. **Start Command:**
   `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 120`
5. Deploy and copy your Render URL (e.g., `https://accident-prediction-api.onrender.com`).

### Frontend on Vercel
1. Go to [Vercel](https://vercel.com) -> **Add New Project** and import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com`
4. Click **Deploy**.
