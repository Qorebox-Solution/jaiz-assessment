import { categoryLabel, personLabel } from './org.js';

let conversationHistory = [];
let currentController = null;

function buildSystemPrompt(profile, areaScores, overall, maturityLabel) {
  const topAreas = [...areaScores].filter(a => a.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
  const bottomAreas = [...areaScores].filter(a => a.score > 0).sort((a, b) => a.score - b.score).slice(0, 3);

  return `You are a digital transformation advisor for a financial services organisation.

The user has completed a digital and AI maturity self-assessment. Here are their results:

Profile:
- Role: ${personLabel(profile)}
- Category: ${categoryLabel(profile.role)}
- Department: ${profile.department || 'Not specified (organisation-wide)'}
- Division: ${profile.division || 'Not specified'}

Overall Maturity Score: ${overall}/5 (${maturityLabel})

Scores by Area (out of 5):
${areaScores.map(a => `- ${a.name}: ${a.score}/5`).join('\n')}

Strongest Areas: ${topAreas.map(a => `${a.name} (${a.score}/5)`).join(', ')}
Areas Needing Focus: ${bottomAreas.map(a => `${a.name} (${a.score}/5)`).join(', ')}

Guidance:
- Be practical and actionable, and assume realistic budget and resource constraints
- Take account of the regulatory and compliance obligations typical of financial services
- Tailor recommendations to the user's role, department and division
- Reference widely recognised industry benchmarks and frameworks where useful`;
}

async function generateReport(apiKey, profile, areaScores, overall, maturityLabel, onChunk) {
  const systemPrompt = buildSystemPrompt(profile, areaScores, overall, maturityLabel);

  const userPrompt = `Based on this digital maturity assessment, please provide a comprehensive AI advisory report with the following sections:

## Three Priority Recommendations
Provide three specific, high-impact recommendations based on the lowest-scoring areas.

## 90-Day Action Plan
A phased action plan (Month 1, Month 2, Month 3) with concrete steps.

## AI Use Cases for ${profile.department || 'the Organisation'}
Specific AI and machine learning use cases relevant to this department that could improve their maturity score.

## Quick Wins
3-5 things that can be implemented this quarter with minimal investment.

Please be specific, practical, and reference the actual scores where relevant.`;

  return callGemini(apiKey, systemPrompt, userPrompt, onChunk);
}

async function askFollowUp(apiKey, question, profile, areaScores, overall, maturityLabel, onChunk) {
  if (conversationHistory.length === 0) {
    const systemPrompt = buildSystemPrompt(profile, areaScores, overall, maturityLabel);
    conversationHistory.push({ role: 'user', parts: [{ text: systemPrompt + '\n\nI have some follow-up questions about my results.' }] });
    conversationHistory.push({ role: 'model', parts: [{ text: 'I\'d be happy to answer questions about your digital maturity assessment results. What would you like to know?' }] });
  }

  conversationHistory.push({ role: 'user', parts: [{ text: question }] });

  const response = await callGemini(apiKey, null, null, onChunk, conversationHistory);

  conversationHistory.push({ role: 'model', parts: [{ text: response }] });

  return response;
}

async function callGemini(apiKey, systemPrompt, userPrompt, onChunk, history = null) {
  if (currentController) {
    currentController.abort();
  }
  currentController = new AbortController();

  const contents = history ? [...history] : [
    { role: 'user', parts: [{ text: userPrompt }] }
  ];

  const body = { contents };
  if (systemPrompt && !history) {
    body.systemInstruction = { parts: [{ text: systemPrompt }] };
  }

  body.generationConfig = {
    temperature: 0.7,
    maxOutputTokens: 4096
  };

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:streamGenerateContent?alt=sse&key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: currentController.signal
      }
    );

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${err}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (text) {
              fullText += text;
              if (onChunk) onChunk(text, fullText);
            }
          } catch (e) {
            // skip malformed chunks
          }
        }
      }
    }

    currentController = null;
    return fullText;
  } catch (err) {
    currentController = null;
    if (err.name === 'AbortError') {
      return '';
    }
    throw err;
  }
}

function stopGeneration() {
  if (currentController) {
    currentController.abort();
    currentController = null;
  }
}

function clearConversation() {
  conversationHistory = [];
}

export { generateReport, askFollowUp, stopGeneration, clearConversation };
