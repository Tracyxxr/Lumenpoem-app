import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

console.log("SERVER STARTING...");
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  console.log("NODE_ENV:", process.env.NODE_ENV);

  app.use(express.json({ limit: '10mb' }));
  
  // Server-side Gemini API Proxy
  app.post("/api/ai/generate", async (req, res) => {
    try {
      const { model: requestedModel, contents, config } = req.body;
      const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)
        ?.trim().replace(/^['\"]|['\"]$/g, "");

      if (!apiKey) {
        console.error("[Server AI] No API Key found.");
        return res.status(500).json({
          error: "API Key not configured. Please set GEMINI_API_KEY in your .env file."
        });
      }

      const masked = `${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}`;
      console.log(`[Server AI] Gemini key detected: ${masked}`);

      const genAI = new GoogleGenAI({ apiKey });

      const response = await genAI.models.generateContent({
        model: requestedModel,
        contents: typeof contents === 'string' ? [{ role: 'user', parts: [{ text: contents }] }] : contents,
        config: {
          systemInstruction: config?.systemInstruction,
          temperature: config?.temperature ?? 0.7,
          responseMimeType: config?.responseMimeType,
          responseSchema: config?.responseSchema,
        }
      });

      res.json({
        text: response.text,
        candidates: response.candidates,
        usageMetadata: response.usageMetadata
      });
    } catch (error: any) {
      console.error("Server AI Error Details:", error);
      res.status(500).json({
        error: error.message || "Internal Server Error",
        details: error.stack
      });
    }
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
