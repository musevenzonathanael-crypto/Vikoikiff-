import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "1mb" }));

interface ChatHistoryTurn {
  role: "user" | "assistant";
  text: string;
}

interface AssistantChatBody {
  message?: string;
  history?: ChatHistoryTurn[];
  destination?: {
    city?: string;
    country?: string;
    currencyCode?: string;
    currencySymbol?: string;
    usdToLocalRate?: number;
    legalResidencyDays?: number;
    ceremonyStyle?: string;
  };
  guestCount?: number;
  budgetUsd?: number;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post("/api/assistant/chat", async (req: Request, res: Response) => {
  const body = (req.body || {}) as AssistantChatBody;
  const userMessage = typeof body.message === "string" ? body.message.trim() : "";

  if (!userMessage) {
    res.status(400).json({ error: "Please enter a question for your wedding planner." });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        "Gemini API key is not configured. Open Settings > Secrets in AI Studio and add GEMINI_API_KEY to enable live AI guidance.",
    });
    return;
  }

  const dest = body.destination ?? {};
  const city = dest.city || "your chosen destination";
  const country = dest.country || "";
  const currencyCode = dest.currencyCode || "USD";
  const currencySymbol = dest.currencySymbol || "$";
  const rate = typeof dest.usdToLocalRate === "number" ? dest.usdToLocalRate : 1;
  const guestCount = typeof body.guestCount === "number" ? body.guestCount : 80;
  const budgetUsd = typeof body.budgetUsd === "number" ? body.budgetUsd : 35000;
  const localBudget = Math.round(budgetUsd * rate).toLocaleString();

  const systemInstruction = `You are Atelier Vow's expert international wedding concierge.
The couple is currently planning a wedding in: ${city}${country ? `, ${country}` : ""}.
Context:
- Guest count: ${guestCount} guests
- Target budget: ${currencySymbol}${localBudget} ${currencyCode} (~$${Math.round(budgetUsd).toLocaleString()} USD)
- Local currency: ${currencyCode} (${currencySymbol})
- Legal residency estimate: ${typeof dest.legalResidencyDays === "number" ? `${dest.legalResidencyDays} days` : "varies by municipality"}
- Typical ceremony aesthetic: ${dest.ceremonyStyle || "Regional celebration"}

Instructions:
1. Give specific, practical, warm, stress-free wedding planning advice tailored directly to ${city}${country ? `, ${country}` : ""}.
2. When discussing budgets or costs, quote realistic figures in ${currencyCode} (${currencySymbol}) alongside USD approximations, scaled to ${guestCount} guests.
3. When discussing legal requirements, outline concrete documents (apostilles, certificates of no impediment, residency rules, witness rules, sworn translations) and note that municipal clerks should be confirmed ahead of travel.
4. When discussing cultural traditions, explain their meaning, timing during the wedding weekend, and etiquette tips for international guests.
5. Keep responses crisp, structured with short clear headings or bullet points, and under 320 words unless detailed legal steps are requested.`;

  const priorTurns = Array.isArray(body.history) ? body.history.slice(-8) : [];
  const inputSteps = [
    ...priorTurns.map((turn) => ({
      type: (turn.role === "user" ? "user_input" : "model_output") as "user_input" | "model_output",
      content: [{ type: "text" as const, text: String(turn.text || "") }],
    })),
    {
      type: "user_input" as const,
      content: [{ type: "text" as const, text: userMessage }],
    },
  ];

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      input: priorTurns.length > 0 ? inputSteps : userMessage,
      system_instruction: systemInstruction,
      stream: true,
      store: false,
    });

    for await (const event of stream) {
      if (event.event_type === "step.delta" && event.delta?.type === "text" && event.delta.text) {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to reach Gemini assistant.";
    console.error("Gemini assistant error:", err);
    res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    res.end();
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Atelier Vow server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
