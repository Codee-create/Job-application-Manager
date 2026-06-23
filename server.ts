import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini SDK with User-Agent as instructed in gemini-api skill
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API endpoint for AI Insights and Recommendations
app.post("/api/ai-insights", async (req, res) => {
  try {
    const { applications = [], interviews = [], notes = [] } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ 
        error: "GEMINI_API_KEY is not configured on the server. Please add it to your secrets." 
      });
    }

    const appsSummary = applications.map((app: any) => ({
      companyName: app.companyName,
      jobTitle: app.jobTitle,
      status: app.status,
      workMode: app.workMode,
      employmentType: app.employmentType,
      dateApplied: app.dateApplied,
      salary: app.salary,
      source: app.applicationSource
    }));

    const interviewsSummary = interviews.map((intv: any) => ({
      companyName: intv.companyName,
      jobTitle: intv.jobTitle,
      interviewDate: intv.interviewDate,
      interviewMode: intv.interviewMode,
      interviewerName: intv.interviewerName
    }));

    const prompt = `
You are a brilliant, world-class career coach, recruiter, and career planner. Your role is to analyze a user's job search portfolio and provide highly specific, actionable, and personalized career insights, strategies, and interview preparation advice.

Here is the user's current job application state:
${JSON.stringify(appsSummary, null, 2)}

Here are their scheduled interviews:
${JSON.stringify(interviewsSummary, null, 2)}

Please provide a structured, inspiring, and professional assessment in Markdown format. Address the user directly.
Your response MUST contain the following sections:
1. **🔍 Job Search Analytics & Strategy**: Analyze their application status distribution, success rate trends, and source platforms. Point out what's working and what is not (e.g. are they getting stuck at the wishlist/applied state? Is a specific workMode or source platform working better?).
2. **🎯 Personalized Target Recommendations**: Recommend 3 specific actions they can take to optimize their search (e.g. cold emailing, skill upgrading, tweaking their resume versioning, or changing platforms).
3. **⚡ Instant Interview Prep Guide**: If they have upcoming interviews, provide highly focused prep tips specifically tailored for those roles/companies. If they don't, give general interview prep frameworks (like STAR technique) for their most applied-to job titles.
4. **💡 AI Resume & Portfolio Strategy**: Provide specific recommendations on how they can tailor their resumes, portfolios, or certificates for these types of roles.
5. **✨ Daily Motivation**: A warm, high-energy, and professional message of encouragement to fuel their persistence.

Format everything in elegant, professional Markdown. Be incredibly specific, detailed, and realistic (no generic fluff). Keep a modern, encouraging, and supportive tone.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ insights: response.text });
  } catch (error: any) {
    console.error("Gemini API Error in backend:", error);
    res.status(500).json({ error: error.message || "Failed to generate AI insights." });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
