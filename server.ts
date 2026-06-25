import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini AI client
let aiInstance: GoogleGenAI | null = null;

function getGoogleGenAI(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not set. Please configure it in the Secrets panel.");
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
}

// Highly resilient local regex-based parser in case Gemini API key is missing
function localFallBackParser(text: string) {
  const cleanText = text.trim();
  let type: "income" | "expense" | "unknown" = "unknown";
  let amount: number | null = null;
  let category = "অন্যান্য";
  let purpose = cleanText;
  let sourceOrPerson = "";

  // Extract amount
  const numberMatch = cleanText.match(/\d+/);
  if (numberMatch) {
    amount = parseInt(numberMatch[0], 10);
  }

  // Detect type based on common Bangla financial keywords
  const expenseKeywords = [
    "দিলাম", "খেলাম", "কিনলাম", "খরচ", "ভাড়া", "ব্যান্ড", "বিল", "পেমেন্ট", "দেওয়া", "পাঠালাম", "যাতায়াত", "বাজার"
  ];
  const incomeKeywords = [
    "পেলাম", "পেলুম", "আয়", "আসল", "ইনকাম", "বেতন", "উপহার", "লাভ", "পাঠালো", "দিল", "উপার্জন"
  ];

  const hasExpense = expenseKeywords.some(keyword => cleanText.includes(keyword));
  const hasIncome = incomeKeywords.some(keyword => cleanText.includes(keyword));

  if (hasExpense && !hasIncome) {
    type = "expense";
  } else if (hasIncome && !hasExpense) {
    type = "income";
  } else if (cleanText.includes("খরচ")) {
    type = "expense";
  } else if (cleanText.includes("বেতন") || cleanText.includes("আয়")) {
    type = "income";
  }

  // Extract common categories
  if (cleanText.includes("বাজার") || cleanText.includes("খাবার") || cleanText.includes("রেস্টুরেন্ট") || cleanText.includes("খেলাম") || cleanText.includes("চা")) {
    category = "খাবার ও বাজার";
  } else if (cleanText.includes("ভাড়া") || cleanText.includes("রিকশা") || cleanText.includes("বাস") || cleanText.includes("উবার") || cleanText.includes("সিএনজি") || cleanText.includes("যাতায়াত")) {
    category = "যাতায়াত";
  } else if (cleanText.includes("বেতন") || cleanText.includes("স্যালারি") || cleanText.includes("কাজ") || cleanText.includes("ফ্রিল্যান্সিং")) {
    category = "বেতন/আয়";
  } else if (cleanText.includes("বিল") || cleanText.includes("কারেন্ট") || cleanText.includes("মোবাইল") || cleanText.includes("ইন্টারনেট") || cleanText.includes("ওয়াইফাই")) {
    category = "ইউটিলিটি বিল";
  } else if (cleanText.includes("উপহার") || cleanText.includes("গিফট")) {
    category = "উপহার";
  } else if (cleanText.includes("ঔষধ") || cleanText.includes("ডাক্তার") || cleanText.includes("মেডিসিন") || cleanText.includes("হাসপাতাল")) {
    category = "চিকিৎসা";
  }

  // Extract simple person/source guess (e.g. করিমের কাছ থেকে -> করিম)
  const sourceMatch = cleanText.match(/([ক-য়]+)(এর|র)\s+(কাছ থেকে|মাধ্যমে|থেকে)/);
  if (sourceMatch) {
    sourceOrPerson = sourceMatch[1];
  } else {
    const giveMatch = cleanText.match(/([ক-য়]+)কে\s+(\d+|টাকা)/);
    if (giveMatch) {
      sourceOrPerson = giveMatch[1];
    }
  }

  return {
    type,
    amount,
    category,
    purpose,
    sourceOrPerson: sourceOrPerson || null,
    confidence: 0.6,
    explanation: "লোকাল এক্সপ্রেস এনালাইসিস (Gemini API কী নিষ্ক্রিয় বা অনুপস্থিত)"
  };
}

// API endpoint to parse the Bengali transaction text using Gemini AI
app.post("/api/parse-transaction", async (req, res) => {
  const { text } = req.body;

  if (!text || typeof text !== "string" || text.trim() === "") {
    return res.status(400).json({ error: "অনুগ্রহ করে কিছু টেক্সট লিখুন বা বলুন।" });
  }

  const apiKeyExists = !!process.env.GEMINI_API_KEY;

  if (!apiKeyExists) {
    // If Gemini API Key is missing, fall back to our local regex parser gracefully
    const fallbackResult = localFallBackParser(text);
    return res.json({
      ...fallbackResult,
      explanation: "Gemini API Key সেট করা নেই। ব্যাকআপ লোকাল পার্সার ব্যবহার করা হয়েছে। পূর্ণাঙ্গ সুবিধার জন্য অনুগ্রহ করে Secrets এ GEMINI_API_KEY যুক্ত করুন।"
    });
  }

  try {
    const ai = getGoogleGenAI();

    const prompt = `
    You are an expert bilingual financial intelligence assistant specializing in the Bengali language.
    Your task is to analyze raw Bengali text or transcribed voice messages and extract structured transaction records.
    The text will represent either an 'income' (আয়/টাকা প্রাপ্তি) or an 'expense' (ব্যয়/টাকা খরচ/পেমেন্ট).

    Extract the following details:
    1. type: "income" or "expense" or "unknown"
    2. amount: The transaction amount as a pure number.
    3. category: The best category in Bengali. Use typical intuitive categories like: 'খাবার ও বাজার', 'যাতায়াত ও ভ্রমণ', 'বেতন ও আয়', 'উপহার ও সাহায্য', 'ইউটিলিটি ও বিল', 'চিকিৎসা ও ঔষধ', 'ব্যবসা', 'অন্যান্য'.
    4. purpose: A concise summary of the transaction purpose in Bengali (e.g., 'রিকশা ভাড়া', 'কাঁচাবাজার', 'করিমের কাছ থেকে ধার শোধ'). Keep it natural and simple.
    5. sourceOrPerson: The name of the person or source/medium mentioned in Bengali (e.g., 'করিম', 'বিকাশ', 'অফিস', 'রহিম', 'ব্যাংক'). If none is mentioned, output null or an empty string.
    6. confidence: A number between 0.0 and 1.0 representing your confidence.

    Respond ONLY with a valid JSON object matching the schema below. Do not include markdown formatting or extra text outside of the JSON object.

    JSON Schema:
    {
      "type": "income" | "expense" | "unknown",
      "amount": number | null,
      "category": string,
      "purpose": string,
      "sourceOrPerson": string | null,
      "confidence": number
    }

    User Input: "${text}"
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("Gemini returned an empty response.");
    }

    const result = JSON.parse(responseText.trim());
    return res.json({
      ...result,
      explanation: "Gemini AI দ্বারা নির্ভুলভাবে বিশ্লেষণ করা হয়েছে।"
    });
  } catch (error: any) {
    console.error("Gemini Parsing Error:", error);
    // Fallback on error
    const fallbackResult = localFallBackParser(text);
    return res.json({
      ...fallbackResult,
      explanation: "Gemini AI বিশ্লেষণে সমস্যা হয়েছিল। ব্যাকআপ লোকাল পার্সার ব্যবহার করা হয়েছে।"
    });
  }
});

// Vite middleware configuration for development/production
async function startServer() {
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
