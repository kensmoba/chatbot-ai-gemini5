// Load environment variables from .env
import "dotenv/config";
import express from "express";
import multer from "multer";
import cors from "cors"; // Import cors
import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize Express app and multer
const app = express();
const upload = multer();

// Enable CORS for all routes
app.use(cors({
  origin: "http://127.0.0.1:5500", // Allow requests from your frontend origin
  methods: ["GET", "POST"], // Allow specific methods
  allowedHeaders: ["Content-Type"], // Allow specific headers
}));

// Set up Gemini API
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_STUDIO_API_KEY);
const GEMINI_MODEL = "gemini-2.5-flash";

// Middleware
app.use(express.json());

// Root route: health check
app.get("/", (req, res) => {
  res.send("Gemini API Server is running");
});

// 1. Generate response from text prompt
app.post("/generate", async (req, res) => {
  try {
    const prompt = req.body.prompt || "Explain how AI works in a few words";
    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

    const result = await model.generateContent({
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    });

    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    console.error("Text Generation Error:", error);
    res.status(500).json({ error: "Failed to generate content" });
  }
});

// 2. Generate from Image + Prompt
app.post("/generate-from-image", upload.single("image"), async (req, res) => {
  try {
    const { prompt } = req.body;

    const imageBase64 = req.file.buffer.toString("base64");
    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

    const result = await model.generateContent({
      contents: [
        {
          parts: [
            { text: prompt || "Describe the image" },
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: imageBase64,
              },
            },
          ],
        },
      ],
    });

    const response = await result.response;
    res.json({ output: response.text() });
  } catch (err) {
    console.error("Image Generation Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server ready at http://localhost:${PORT}`);
});