import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.HEYGEN_API_KEY;

if (!apiKey) {
  console.error("No HEYGEN_API_KEY found in .env");
  process.exit(1);
}

console.log("Testing original HeyGen API key:", apiKey.substring(0, 15) + "...");
const lowercaseKey = apiKey.replace("sk_V2_", "sk_v2_");
console.log("Testing lowercase prefix HeyGen API key:", lowercaseKey.substring(0, 15) + "...");

async function testStartSession(voiceId) {
  try {
    console.log(`\n--- Step 1: Creating session token with voice: ${voiceId} ---`);
    const tokenResponse = await fetch("https://api.liveavatar.com/v1/sessions/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": apiKey,
      },
      body: JSON.stringify({
        mode: "FULL",
        avatar_id: "65f9e3c9-d48b-4118-b73a-4ae2e3cbb8f0",
        avatar_persona: {
          voice_id: voiceId,
          language: "en"
        }
      }),
    });

    console.log("Token Response Status:", tokenResponse.status);
    const tokenData = await tokenResponse.json();
    if (tokenResponse.status !== 200) {
      console.error("Token creation failed:", tokenData);
      return;
    }

    const sessionToken = tokenData.data.session_token;
    console.log("Token generated successfully.");

    console.log(`\n--- Step 2: Starting session with token ---`);
    const startResponse = await fetch("https://api.liveavatar.com/v1/sessions/start", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${sessionToken}`
      }
    });

    console.log("Start Session Response Status:", startResponse.status);
    const startData = await startResponse.json();
    console.log("Start Session Response:", JSON.stringify(startData, null, 2));
  } catch (error) {
    console.error("Error in start session flow:", error);
  }
}

async function run() {
  await testStartSession("b1200469-775a-415b-bd67-8967797f6fcb");
}

run();
