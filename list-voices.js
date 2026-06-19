import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.HEYGEN_API_KEY;

if (!apiKey) {
  console.error("No HEYGEN_API_KEY found in .env");
  process.exit(1);
}

async function run() {
  try {
    const response = await fetch("https://api.liveavatar.com/v1/voices", {
      method: "GET",
      headers: {
        "X-API-KEY": apiKey,
      },
    });

    if (!response.ok) {
      console.error("Failed to fetch voices:", response.status, await response.text());
      return;
    }

    const result = await response.json();
    console.log("Full Result:", JSON.stringify(result, null, 2));
  } catch (error) {
    console.error("Error fetching voices:", error);
  }
}

run();
