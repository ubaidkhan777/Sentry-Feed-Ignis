const axios = require("axios");

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

const client = axios.create({
  baseURL: ML_SERVICE_URL,
  timeout: 5000,
});

/**
 * Runs the full moderation pipeline (toxicity + duplicate + tags) against
 * a piece of content. Called synchronously at post-creation time, per the
 * proposed architecture (6.2).
 */
async function moderateContent({ text, hiveId }) {
  try {
    const { data } = await client.post("/moderate", { text, hive_id: hiveId });
    return data;
    // Expected shape:
    // {
    //   toxicity: { label: "toxic"|"clean", score: 0.0-1.0 },
    //   duplicate: { is_duplicate: bool, duplicate_of: string|null, similarity: 0.0-1.0 },
    //   tags: ["tag1", "tag2", ...]
    // }
  } catch (err) {
    console.error("[mlClient] moderateContent failed:", err.message);
    // Fail open but mark as PENDING so a human/moderator can catch it later
    // rather than silently publishing unreviewed content as APPROVED.
    return {
      toxicity: { label: "unknown", score: 0 },
      duplicate: { is_duplicate: false, duplicate_of: null, similarity: 0 },
      tags: [],
      error: true,
    };
  }
}

module.exports = { moderateContent };
