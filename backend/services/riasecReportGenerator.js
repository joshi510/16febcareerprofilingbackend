const axios = require('axios');
const config = require('../config');

/**
 * Generate RIASEC career assessment report using Gemini API
 * @param {Object} scores - RIASEC scores
 * @param {number} scores.R - Realistic score
 * @param {number} scores.I - Investigative score
 * @param {number} scores.A - Artistic score
 * @param {number} scores.S - Social score
 * @param {number} scores.E - Enterprising score
 * @param {number} scores.C - Conventional score
 * @returns {Promise<{report: Object, error: string|null}>}
 */
async function generateRIASECReport({ R, I, A, S, E, C }) {
  const apiKey = config.gemini.apiKey;
  
  if (!apiKey || !apiKey.trim()) {
    return { report: null, error: 'GEMINI_API_KEY environment variable is not set' };
  }

  // Validate scores
  if (R === undefined || I === undefined || A === undefined || 
      S === undefined || E === undefined || C === undefined) {
    return { report: null, error: 'All RIASEC scores (R, I, A, S, E, C) are required' };
  }

  // Calculate match levels
  const getMatchLevel = (score) => {
    if (score >= 75) return 'HIGH MATCH';
    if (score >= 50) return 'MODERATE MATCH';
    return 'LOW MATCH';
  };

  // Determine top traits (top 3 scores) with labels
  const scoreMap = [
    { code: 'R', score: R, label: 'Realistic', title: 'Realistic (Doers)' },
    { code: 'I', score: I, label: 'Investigative', title: 'Investigative (Thinkers)' },
    { code: 'A', score: A, label: 'Artistic', title: 'Artistic (Creators)' },
    { code: 'S', score: S, label: 'Social', title: 'Social (Helpers)' },
    { code: 'E', score: E, label: 'Enterprising', title: 'Enterprising (Persuaders)' },
    { code: 'C', score: C, label: 'Conventional', title: 'Conventional (Organizers)' }
  ];
  
  const sortedScores = scoreMap.sort((a, b) => b.score - a.score);
  const topTraits = sortedScores.slice(0, 3).map(item => ({
    code: item.code,
    label: item.label,
    score: Math.round(item.score)
  }));

  // Calculate decision risk based on top 3 scores
  const top3Scores = sortedScores.slice(0, 3).map(s => s.score);
  const topScore = top3Scores[0];
  const secondScore = top3Scores[1];
  const thirdScore = top3Scores[2];
  const diffTopSecond = topScore - secondScore;
  const diffSecondThird = secondScore - thirdScore;
  
  let decisionRiskLevel = 'Moderate Risk';
  let stability = 'Moderately Stable';
  
  if (diffTopSecond < 10 && diffSecondThird < 10) {
    // Top 3 scores are very close
    decisionRiskLevel = 'Moderate Risk';
    stability = 'Developing';
  } else if (diffTopSecond >= 15 && diffSecondThird >= 10) {
    // One clearly dominant trait
    decisionRiskLevel = 'Low Risk';
    stability = 'Highly Stable';
  } else if (topScore < 50 || (topScore - sortedScores[5].score) < 20) {
    // Inconsistent or low profile
    decisionRiskLevel = 'High Risk';
    stability = 'Developing';
  } else {
    decisionRiskLevel = 'Moderate Risk';
    stability = 'Moderately Stable';
  }

  const prompt = `You are a certified Holland Code (RIASEC) psychometric assessment engine.

Generate a structured RIASEC career profile report.

IMPORTANT:
- Do NOT generate career readiness stage analysis.
- Do NOT include exploration phase language.
- Do NOT include action roadmap.
- Do NOT include motivational advice.
- Focus ONLY on RIASEC personality dimensions.
- Output must be valid JSON only.
- No extra text outside JSON.

INPUT SCORES:
R: ${R}
I: ${I}
A: ${A}
S: ${S}
E: ${E}
C: ${C}

MATCH LEVEL RULE:
- 75+ → "HIGH MATCH"
- 50-74 → "MODERATE MATCH"
- Below 50 → "LOW MATCH"

OUTPUT FORMAT:

{
  "riasecProfile": {
    "decisionRisk": {
      "level": "${decisionRiskLevel}",
      "stability": "${stability}",
      "insight": "1 concise professional sentence"
    },
    "topQualities": ["short phrase", "short phrase", "short phrase"],
    "topTraits": [
      { "code": "${topTraits[0].code}", "label": "${topTraits[0].label}", "score": ${topTraits[0].score} },
      { "code": "${topTraits[1].code}", "label": "${topTraits[1].label}", "score": ${topTraits[1].score} },
      { "code": "${topTraits[2].code}", "label": "${topTraits[2].label}", "score": ${topTraits[2].score} }
    ]
  },
  "dimensions": [
    {
      "code": "R",
      "title": "Realistic (Doers)",
      "score": ${Math.round(R)},
      "matchLevel": "${getMatchLevel(R)}",
      "tagline": "Practical, hands-on, and action-oriented tasks.",
      "personalizedAnalysis": "2 concise behavioral sentences aligned with score strength.",
      "coreStrengths": [
        "short bullet",
        "short bullet",
        "short bullet"
      ],
      "potentialChallenges": [
        "short bullet",
        "short bullet"
      ],
      "workStylePreferences": "1 concise sentence."
    },
    {
      "code": "I",
      "title": "Investigative (Thinkers)",
      "score": ${Math.round(I)},
      "matchLevel": "${getMatchLevel(I)}",
      "tagline": "Analytical, research-oriented, and problem-solving tasks.",
      "personalizedAnalysis": "2 concise behavioral sentences aligned with score strength.",
      "coreStrengths": [
        "short bullet",
        "short bullet",
        "short bullet"
      ],
      "potentialChallenges": [
        "short bullet",
        "short bullet"
      ],
      "workStylePreferences": "1 concise sentence."
    },
    {
      "code": "A",
      "title": "Artistic (Creators)",
      "score": ${Math.round(A)},
      "matchLevel": "${getMatchLevel(A)}",
      "tagline": "Creative, expressive, and innovative tasks.",
      "personalizedAnalysis": "2 concise behavioral sentences aligned with score strength.",
      "coreStrengths": [
        "short bullet",
        "short bullet",
        "short bullet"
      ],
      "potentialChallenges": [
        "short bullet",
        "short bullet"
      ],
      "workStylePreferences": "1 concise sentence."
    },
    {
      "code": "S",
      "title": "Social (Helpers)",
      "score": ${Math.round(S)},
      "matchLevel": "${getMatchLevel(S)}",
      "tagline": "People-oriented, supportive, and service-focused tasks.",
      "personalizedAnalysis": "2 concise behavioral sentences aligned with score strength.",
      "coreStrengths": [
        "short bullet",
        "short bullet",
        "short bullet"
      ],
      "potentialChallenges": [
        "short bullet",
        "short bullet"
      ],
      "workStylePreferences": "1 concise sentence."
    },
    {
      "code": "E",
      "title": "Enterprising (Persuaders)",
      "score": ${Math.round(E)},
      "matchLevel": "${getMatchLevel(E)}",
      "tagline": "Leadership, influence, and business-oriented tasks.",
      "personalizedAnalysis": "2 concise behavioral sentences aligned with score strength.",
      "coreStrengths": [
        "short bullet",
        "short bullet",
        "short bullet"
      ],
      "potentialChallenges": [
        "short bullet",
        "short bullet"
      ],
      "workStylePreferences": "1 concise sentence."
    },
    {
      "code": "C",
      "title": "Conventional (Organizers)",
      "score": ${Math.round(C)},
      "matchLevel": "${getMatchLevel(C)}",
      "tagline": "Structured, organized, and detail-oriented tasks.",
      "personalizedAnalysis": "2 concise behavioral sentences aligned with score strength.",
      "coreStrengths": [
        "short bullet",
        "short bullet",
        "short bullet"
      ],
      "potentialChallenges": [
        "short bullet",
        "short bullet"
      ],
      "workStylePreferences": "1 concise sentence."
    }
  ],
  "careerPathways": [
    {
      "courseTitle": "IT Course Name (e.g., Data Science, Software Development, Cybersecurity)",
      "riasecMix": "Example: I-A-R",
      "professionalPersona": "The Insight Architect",
      "coreTasksFocus": "1 concise sentence describing role focus."
    }
  ]
}

RULES:
- Each dimension must reflect score intensity.
- No repeated content across dimensions.
- Keep all descriptions short and professional.
- Maintain psychometric tone.
- Return JSON only.
- Generate 3-5 career pathways based on top traits combination.
- ALL career pathways MUST be IT-related courses only (e.g., Data Science, Software Development, Data Analytics, Networking & Security, Cloud Computing, Cybersecurity, AI/ML, Web Development, etc.).
- Do NOT include non-IT courses or fields.
- Do NOT include readiness, exploration, or action plan language.

Return the JSON now:`;

  // Retry configuration for rate limit errors
  const maxRetries = 3;
  const baseDelay = 2000; // 2 seconds
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const modelName = 'gemini-2.5-flash';
      const apiVersion = 'v1';
      const apiUrl = `https://generativelanguage.googleapis.com/${apiVersion}/models/${modelName}:generateContent?key=${apiKey}`;
      
      if (attempt > 0) {
        const delay = baseDelay * Math.pow(2, attempt - 1); // Exponential backoff: 2s, 4s, 8s
        console.log(`⏳ Retrying RIASEC report generation (attempt ${attempt + 1}/${maxRetries + 1}) after ${delay}ms delay...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        console.log(`🤖 Generating RIASEC report with Gemini API: ${modelName}`);
      }
      
      const response = await axios.post(
        apiUrl,
        {
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        },
        {
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 60000 // 60 seconds
        }
      );

      // Validate response structure
      if (!response.data || !response.data.candidates || !Array.isArray(response.data.candidates) || response.data.candidates.length === 0) {
        console.error('❌ Invalid Gemini API response structure:', JSON.stringify(response.data, null, 2));
        return { report: null, error: 'Invalid response from AI service. Please try again.' };
      }

      const candidate = response.data.candidates[0];
      if (!candidate.content || !candidate.content.parts || !Array.isArray(candidate.content.parts) || candidate.content.parts.length === 0) {
        console.error('❌ Invalid Gemini API response content:', JSON.stringify(candidate, null, 2));
        return { report: null, error: 'AI service returned empty content. Please try again.' };
      }

      // Check for safety ratings
      if (candidate.safetyRatings && candidate.safetyRatings.some(rating => rating.blocked)) {
        console.error('❌ Content blocked by safety filters:', JSON.stringify(candidate.safetyRatings, null, 2));
        return { report: null, error: 'Content was blocked by safety filters. Please try again.' };
      }

      let responseText = candidate.content.parts[0].text;
      if (!responseText || typeof responseText !== 'string') {
        console.error('❌ Invalid response text:', responseText);
        return { report: null, error: 'AI service returned invalid response. Please try again.' };
      }

      responseText = responseText.trim();

      // Remove markdown code blocks if present
      if (responseText.startsWith('```json')) {
        responseText = responseText.substring(7);
      }
      if (responseText.startsWith('```')) {
        responseText = responseText.substring(3);
      }
      if (responseText.endsWith('```')) {
        responseText = responseText.substring(0, responseText.length - 3);
      }
      responseText = responseText.trim();

      if (!responseText || responseText.length === 0) {
        console.error('❌ Empty response text after processing');
        return { report: null, error: 'AI service returned empty response. Please try again.' };
      }

      let report;
      try {
        report = JSON.parse(responseText);
      } catch (parseError) {
        console.error('❌ JSON parse error:', parseError.message);
        console.error('❌ Response text (first 500 chars):', responseText.substring(0, 500));
        return { report: null, error: 'Failed to parse AI response. Please try again.' };
      }

      // Validate structure
      if (!report.riasecProfile || !report.dimensions || !Array.isArray(report.dimensions)) {
        return { report: null, error: 'Invalid report structure from AI service' };
      }

      // Ensure all 6 dimensions are present
      const requiredCodes = ['R', 'I', 'A', 'S', 'E', 'C'];
      const presentCodes = report.dimensions.map(d => d.code);
      const missingCodes = requiredCodes.filter(code => !presentCodes.includes(code));
      
      if (missingCodes.length > 0) {
        console.warn(`⚠️ Missing dimensions in report: ${missingCodes.join(', ')}`);
      }

      return { report, error: null };
    } catch (error) {
      lastError = error;
      console.error(`❌ Error in generateRIASECReport (attempt ${attempt + 1}/${maxRetries + 1}):`, error.message);
      
      // Handle axios errors
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        console.error(`❌ Gemini API error (${status}):`, JSON.stringify(data, null, 2));
        
        // Retry on rate limit (429) or server errors (5xx)
        if (status === 429 && attempt < maxRetries) {
          console.log(`⚠️ Rate limit hit. Will retry after backoff...`);
          continue; // Retry with exponential backoff
        } else if (status >= 500 && status < 600 && attempt < maxRetries) {
          console.log(`⚠️ Server error. Will retry after backoff...`);
          continue; // Retry on server errors
        }
        
        // Don't retry on other errors
        const errorMessage = data?.error?.message || '';
        if (status === 401 || status === 403) {
          return { report: null, error: 'Gemini API authentication failed. Please check your API key.' };
        } else if (status === 429) {
          return { report: null, error: 'Gemini API rate limit exceeded. Please try again in a few minutes.' };
        } else if (status >= 500) {
          return { report: null, error: 'Gemini API server error. Please try again later.' };
        } else {
          return { report: null, error: errorMessage || `API error (${status}). Please try again.` };
        }
      } else if (error.request) {
        // Network error - retry if not last attempt
        if (attempt < maxRetries) {
          console.log(`⚠️ Network error. Will retry after backoff...`);
          continue;
        }
        console.error('❌ No response from Gemini API (timeout or network error)');
        return { report: null, error: 'Network error: Could not reach AI service. Please check your connection and try again.' };
      } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        // Timeout - retry if not last attempt
        if (attempt < maxRetries) {
          console.log(`⚠️ Timeout. Will retry after backoff...`);
          continue;
        }
        return { report: null, error: 'Request timeout: AI service took too long to respond. Please try again.' };
      } else {
        // Other errors - don't retry
        if (error.message.toLowerCase().includes('api key') || error.message.toLowerCase().includes('authentication')) {
          return { report: null, error: 'Gemini API authentication failed. Please check your API key.' };
        } else if (error.message.toLowerCase().includes('quota') || error.message.toLowerCase().includes('rate limit')) {
          return { report: null, error: 'Gemini API rate limit exceeded. Please try again in a few minutes.' };
        } else {
          return { report: null, error: `RIASEC report generation failed: ${error.message}. Please try again.` };
        }
      }
    }
  }
  
  // If we get here, all retries failed
  console.error('❌ All retry attempts failed. Last error:', lastError?.message);
  return { report: null, error: 'Gemini API rate limit exceeded. Please try again in a few minutes.' };
}

module.exports = {
  generateRIASECReport
};

