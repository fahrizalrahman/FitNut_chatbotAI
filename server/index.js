import 'dotenv/config';
import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

const app = express();
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const GEMINI_MODEL = "gemini-2.0-flash";
const port = 3000;

app.use(cors());
app.use(express.json());

// Fungsi sleep untuk delay
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Fungsi generate dengan retry otomatis
async function generateWithRetry(contents, config, maxRetries = 3) {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const response = await ai.models.generateContent({
                model: GEMINI_MODEL,
                contents,
                config,
            });
            return response;
        } catch (error) {
            lastError = error;
            console.error(`⚠️ Attempt ${attempt} failed:`, error.status, error.message);
            
            // Kalau 429 (Too Many Requests), tunggu dulu lalu coba lagi
            if (error.status === 429) {
                const delay = Math.min(2000 * Math.pow(2, attempt - 1), 10000); // 2s, 4s, 8s
                console.log(`⏳ Rate limit. Retrying in ${delay/1000}s...`);
                await sleep(delay);
                continue;
            }
            
            // Kalau error lain (500, 503, dll), coba juga tapi lebih cepat
            if (attempt < maxRetries) {
                await sleep(1000 * attempt);
            }
        }
    }
    
    throw lastError;
}

app.get('/', (req, res) => {
    res.json({ 
        status: 'OK',
        message: 'FitNut AI Server is running!',
        endpoints: ['/api/chat', '/generate-text']
    });
});

app.post('/generate-text', async (req, res) => {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: 'Prompt is required!' });
    }

    try {
        const response = await generateWithRetry(
            [{ role: 'user', parts: [{ text: prompt }] }],
            { temperature: 0.9 }
        );

        res.status(200).json({ result: response.text });
    } catch (error) {
        console.error('Final error:', error);
        
        if (error.status === 429) {
            return res.status(429).json({ 
                error: "Server AI sedang sibuk. Terlalu banyak permintaan. Coba lagi dalam 10-20 detik.",
                retryAfter: 15 
            });
        }
        
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;

    try {
        if (!Array.isArray(conversation)) {
            throw new Error('Messages must be an array!');
        }

        for (const item of conversation) {
            if (!item.role || typeof item.text !== 'string') {
                throw new Error('Each message must have "role" and "text"!');
            }
        }

        const contents = conversation.map(({ role, text }) => ({
            role: role === 'model' ? 'model' : 'user',
            parts: [{ text: text }]
        }));

        const systemInstruction = `you are an agent for my company's landing page, our company is called fitness and nutrition. we revolutionary nutrition and fitness consultation with ai based agent. make the ai to be expert in indonesian nutrition and fitness, and only answer everytime user ask, answer with great energy but still profesional, always give clear, fun and profesional advice. do not answer any question outside of our company's scope. we are located at Jl. Margonda, Depok, Jawa Barat. phone number: +628239384324, email: fahri@fitnes.io`;

        const response = await generateWithRetry(contents, {
            temperature: 0.9,
            systemInstruction,
        });

        res.status(200).json({ result: response.text });
        
    } catch (e) {
        console.error('Chat error:', e);
        
        if (e.status === 429) {
            return res.status(429).json({ 
                error: "Server AI sedang sibuk. Mohon tunggu 10-20 detik sebelum mengirim pesan lagi.",
                retryAfter: 15 
            });
        }
        
        res.status(500).json({ error: e.message });
    }
});

app.listen(port, () => {
    console.log(`🚀 FitNut AI Server running at http://localhost:${port}`);
});