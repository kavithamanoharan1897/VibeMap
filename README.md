# VibeMap - Universal Daily Tracker

VibeMap is a high-performance daily activity tracker built with **Spring Boot** and **React**. It leverages **Generative AI (Google Gemini)** to automatically categorize and map your daily "vibe" based on natural language input.

## 🚀 Features

- **AI-Powered Synthesis**: Describe your day in natural language, and Gemini will extract activities and vibes automatically.
- **Visual Bubble Map**: Interactive visualization of your activities using D3-like bubble physics.
- **Cloud Native**: Fully containerized and ready for deployment on **Google Cloud Run**.
- **Virtual Threads**: Optimized for high concurrency using Java 21 Virtual Threads.

## 🛠 Tech Stack

- **Backend**: Java 21, Spring Boot 3.4, Spring AI
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons
- **Database**: H2 (In-memory)
- **AI Model**: Google Gemini (via OpenAI-compatible endpoint)

## 💻 Local Development

### Prerequisites
- JDK 21+
- Node.js 22+
- Maven 3.9+
- A Google Gemini API Key

### Running the Backend
1. Set your Gemini API key as an environment variable:
   ```bash
   export GEMINI_API_KEY='your-api-key-here'
   ```
2. Run the Spring Boot application:
   ```bash
   mvn -f backend/pom.xml spring-boot:run
   ```

### Running the Frontend (Optional)
The Maven build automatically builds and bundles the frontend. If you want to run it separately for development:
```bash
cd frontend
npm install
npm run dev
```

## ☁️ Deployment

### Google Cloud Run
You can deploy VibeMap to Cloud Run using the following command:

```bash
gcloud run deploy vibemap \
  --source . \
  --region us-central1 \
  --set-env-vars="GEMINI_API_KEY=your-key" \
  --allow-unauthenticated
```

## 📜 License
This project is for educational purposes as part of the Google x GeeksforGeeks workshop.
