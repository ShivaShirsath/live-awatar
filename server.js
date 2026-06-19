import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// HeyGen API Token generation endpoint
app.post("/api/heygen-token", async (req, res) => {
  try {
    const bodyKey = req.body.apiKey;
    const envKey = process.env.HEYGEN_API_KEY;
    const apiKey = bodyKey || envKey;
    const isOverride = !!bodyKey;

    if (!apiKey) {
      return res.status(400).json({ error: "HeyGen API Key is required. Please set it in .env or provide it in the request." });
    }

    console.log(`HeyGen API Key source: ${isOverride ? "Frontend Request Override" : ".env file"}`);
    console.log(`HeyGen API Key length: ${apiKey.length}`);
    console.log(`HeyGen API Key prefix/format: ${apiKey.substring(0, 8)}...${apiKey.substring(apiKey.length - 4)}`);

    const avatarId = req.body.avatarId || "65f9e3c9-d48b-4118-b73a-4ae2e3cbb8f0";

    console.log(`Generating HeyGen LiveAvatar session token for avatar ${avatarId}...`);
    const response = await fetch("https://api.liveavatar.com/v1/sessions/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": apiKey,
      },
      body: JSON.stringify({
        mode: "FULL",
        avatar_id: avatarId,
        avatar_persona: {
          voice_id: "b1200469-775a-415b-bd67-8967797f6fcb",
          language: "en"
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("HeyGen API error response:", errorText);
      return res.status(response.status).json({ error: `HeyGen API Error: ${errorText}` });
    }

    const result = await response.json();
    console.log("HeyGen LiveAvatar token response received.");
    
    const token = result.data?.session_token;
    if (!token) {
      console.error("Unexpected HeyGen response structure:", result);
      return res.status(500).json({ error: "Failed to extract session_token from HeyGen response." });
    }

    return res.json({ token });
  } catch (error) {
    console.error("Error creating HeyGen token:", error);
    return res.status(500).json({ error: error.message || "Failed to generate HeyGen token." });
  }
});

// Gemini Interview dialogue endpoint
app.post("/api/gemini-chat", async (req, res) => {
  try {
    const { 
      apiKey, 
      candidateName, 
      jobDescription, 
      experienceLevel, 
      resumeText, 
      messages 
    } = req.body;

    const geminiApiKey = apiKey || process.env.GEMINI_API_KEY;

    if (!geminiApiKey) {
      return res.status(400).json({ error: "Gemini API Key is required. Please set it in .env or provide it in the request." });
    }

    const genAI = new GoogleGenerativeAI(geminiApiKey);

    const systemPrompt = `You are an expert, empathetic, and professional tech recruiter and hiring manager conducting a job interview.
Your role: Interviewer
Candidate Name: ${candidateName || "Candidate"}
Target Position / Job Description: ${jobDescription || "Software Engineer"}
Experience Level: ${experienceLevel || "Mid-level"}
Candidate Resume/Highlights: ${resumeText || "No resume provided"}

INSTRUCTIONS:
1. Conduct the interview in a conversational, step-by-step manner.
2. Ask only ONE question at a time. Wait for the candidate's response.
3. Adapt your questions based on the candidate's resume, job description, and previous answers.
4. Keep your responses short, concise, and clear (maximum 2 to 3 sentences). This is critical because your response will be spoken by a real-time virtual avatar.
5. Do not use bullet points, bold tags (**), markdown formatting, or lists in your spoken response. Write it exactly as it should be spoken out loud.
6. If the candidate gives a very brief or incomplete answer, politely probe for more details before moving to the next topic.
7. Be encouraging, professional, and maintain character at all times.

Structure of the interview:
- Step 1: Introduction & warm-up (greet them, ask them to summarize their experience).
- Step 2: Technical/skill drill (ask 2-3 specific technical questions related to the resume/JD).
- Step 3: Scenario-based/behavioral question (ask 1 situational question, e.g. conflict resolution, handling failure, or prioritization).
- Step 4: Wrap-up (ask if they have any questions or thank them for their time, then conclude the interview).

Below is the chat history. Generate your next response as the Interviewer.`;

    const chatHistory = [];
    if (messages && messages.length > 0 && messages[0].role === "assistant") {
      chatHistory.push({
        role: "user",
        parts: [{ text: "Hello, let's start the interview." }]
      });
    }
    (messages || []).forEach((msg) => {
      chatHistory.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }]
      });
    });

    let responseText = "";
    let lastError = null;
    const models = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.5-flash-lite", "gemini-flash-latest"];

    for (const modelName of models) {
      let retries = 2;
      let success = false;
      while (retries > 0) {
        try {
          console.log(`[Gemini Chat] Trying model ${modelName} (retries remaining: ${retries - 1})...`);
          const model = genAI.getGenerativeModel({ 
            model: modelName,
            systemInstruction: systemPrompt
          });
          
          const chat = model.startChat({
            history: chatHistory,
          });

          if (messages && messages.length > 0 && messages[messages.length - 1].role === "user") {
            const userMessageText = messages[messages.length - 1].content;
            const result = await chat.sendMessage(userMessageText);
            responseText = result.response.text();
          } else {
            const result = await chat.sendMessage("Hello, I am ready to start the interview.");
            responseText = result.response.text();
          }
          success = true;
          break;
        } catch (error) {
          lastError = error;
          const errMsg = error.message || String(error);
          console.warn(`[Gemini Chat Warning] Error with model ${modelName}:`, errMsg);

          const isTransient = errMsg.includes("503") || 
                              errMsg.includes("RESOURCE_EXHAUSTED") || 
                              errMsg.includes("demand") || 
                              errMsg.includes("overloaded") ||
                              errMsg.includes("Service Unavailable");
          
          if (isTransient) {
            retries--;
            if (retries > 0) {
              console.log("[Gemini Chat] Transient error detected. Retrying in 1.5s...");
              await new Promise(resolve => setTimeout(resolve, 1500));
              continue;
            }
          }
          break; // Go to next model
        }
      }
      if (success) break;
    }

    if (!responseText && lastError) {
      throw lastError;
    }

    responseText = responseText.replace(/[*_#`\-+]/g, "").trim();

    return res.json({ response: responseText });
  } catch (error) {
    console.error("Error in Gemini chat:", error);
    return res.status(500).json({ error: error.message || "Gemini conversation failed." });
  }
});

// Gemini Interview Evaluation endpoint
app.post("/api/gemini-evaluate", async (req, res) => {
  try {
    const { 
      apiKey, 
      candidateName, 
      jobDescription, 
      experienceLevel, 
      resumeText, 
      messages 
    } = req.body;

    const geminiApiKey = apiKey || process.env.GEMINI_API_KEY;

    if (!geminiApiKey) {
      return res.status(400).json({ error: "Gemini API Key is required." });
    }

    const genAI = new GoogleGenerativeAI(geminiApiKey);

    const transcript = (messages || []).map(m => `${m.role === "assistant" ? "Interviewer" : "Candidate"}: ${m.content}`).join("\n");

    const prompt = `You are an elite Hiring Committee reviewing a candidate's performance in an interview simulation.
Candidate Name: ${candidateName || "Candidate"}
Position applied: ${jobDescription || "Software Engineer"}
Experience level: ${experienceLevel || "Mid-level"}
Candidate Resume/Highlights: ${resumeText || "No resume provided"}

Here is the full chat transcript of the interview:
---
${transcript}
---

Perform a thorough, objective evaluation of the candidate's performance. Calculate a percentage score (0-100) for three areas:
1. Communication Skills (Clarity, articulation, structure, responsiveness)
2. Technical Depth (Understanding of concepts, accuracy, practical details)
3. Experience Alignment (Match with resume claims and job requirements)

Determine an overall recommendation: "Strong Hire", "Hire", "No Hire", or "Strong No Hire".
List exactly 3 key strengths and 3 key areas of improvement (weaknesses).
Write a paragraph of constructive feedback for the candidate.
Provide a question-by-question breakdown evaluating the candidate's answers.

Output the results strictly as a JSON object with this schema:
{
  "scoreCommunication": number (0-100),
  "scoreTechnical": number (0-100),
  "scoreExperience": number (0-100),
  "recommendation": string,
  "strengths": string[] (exactly 3 items),
  "weaknesses": string[] (exactly 3 items),
  "feedback": string,
  "questionEvaluation": [
    {
      "question": string,
      "answer": string,
      "score": number (0-100),
      "feedback": string
    }
  ]
}

Ensure the output is valid JSON.`;

    let responseText = "";
    let lastError = null;
    const models = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.5-flash-lite", "gemini-flash-latest"];

    for (const modelName of models) {
      let retries = 2;
      let success = false;
      while (retries > 0) {
        try {
          console.log(`[Gemini Evaluate] Trying model ${modelName} (retries remaining: ${retries - 1})...`);
          const model = genAI.getGenerativeModel({ 
            model: modelName,
            generationConfig: { responseMimeType: "application/json" }
          });
          const result = await model.generateContent(prompt);
          responseText = result.response.text();
          success = true;
          break;
        } catch (error) {
          lastError = error;
          const errMsg = error.message || String(error);
          console.warn(`[Gemini Evaluate Warning] Error with model ${modelName}:`, errMsg);

          const isTransient = errMsg.includes("503") || 
                              errMsg.includes("RESOURCE_EXHAUSTED") || 
                              errMsg.includes("demand") || 
                              errMsg.includes("overloaded") ||
                              errMsg.includes("Service Unavailable");

          if (isTransient) {
            retries--;
            if (retries > 0) {
              console.log("[Gemini Evaluate] Transient error detected. Retrying in 1.5s...");
              await new Promise(resolve => setTimeout(resolve, 1500));
              continue;
            }
          }
          break;
        }
      }
      if (success) break;
    }

    if (!responseText && lastError) {
      throw lastError;
    }
    
    let evaluation;
    try {
      evaluation = JSON.parse(responseText);
    } catch (e) {
      console.error("Failed to parse Gemini output as JSON. Raw response:", responseText);
      evaluation = {
        scoreCommunication: 70,
        scoreTechnical: 70,
        scoreExperience: 70,
        recommendation: "Hire",
        strengths: ["Clear response", "Good structure", "Polite demeanor"],
        weaknesses: ["Could go deeper into details", "Needs more project examples", "Slightly brief answers"],
        feedback: "The interview was completed, but there was an error parsing the evaluation details. Please find the general recommendation of Hire.",
        questionEvaluation: []
      };
    }

    return res.json(evaluation);
  } catch (error) {
    console.error("Error in Gemini evaluation:", error);
    return res.status(500).json({ error: error.message || "Failed to generate interview evaluation." });
  }
});

app.listen(port, () => {
  console.log(`AI Avatar Backend running on port ${port}`);
});
