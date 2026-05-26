const env = require('../config/env');
const logger = require('../utils/logger');

let openai = null;

function getOpenAI() {
  if (!openai && env.openai.apiKey) {
    const OpenAI = require('openai');
    openai = new OpenAI({ apiKey: env.openai.apiKey });
  }
  return openai;
}

async function transcribeAudio(audioBuffer, mimeType = 'audio/webm') {
  const client = getOpenAI();
  if (!client) {
    logger.warn('OpenAI not configured – skipping transcription');
    return null;
  }

  const file = new File([audioBuffer], 'audio.webm', { type: mimeType });
  const response = await client.audio.transcriptions.create({
    model: 'whisper-1',
    file,
    response_format: 'verbose_json',
    timestamp_granularities: ['segment'],
  });

  return {
    text: response.text,
    segments: response.segments || [],
    language: response.language,
    duration: response.duration,
  };
}

async function generateMeetingSummary(transcript, participantNames = []) {
  const client = getOpenAI();
  if (!client) {
    logger.warn('OpenAI not configured – returning placeholder summary');
    return createPlaceholderSummary(transcript);
  }

  const systemPrompt = `You are an enterprise meeting assistant. Analyze the meeting transcript and produce a structured JSON output with these fields:
- "summary": A concise 2-4 paragraph summary of the meeting covering key discussion points
- "actionItems": Array of objects with {text, assignee, deadline, priority} where assignee is a participant name or "Unassigned", deadline is a date string or "TBD", priority is "low"/"medium"/"high"
- "keyTopics": Array of 3-8 main topics discussed
- "decisions": Array of key decisions made during the meeting
- "sentiment": Overall meeting sentiment ("positive", "neutral", "negative", or "mixed")

Participants in this meeting: ${participantNames.join(', ') || 'Unknown'}
Be specific and actionable. Extract real action items with real assignees when mentioned.`;

  const response = await client.chat.completions.create({
    model: 'gpt-4',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Meeting transcript:\n\n${transcript}` },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
    max_tokens: 2000,
  });

  try {
    return JSON.parse(response.choices[0].message.content);
  } catch (parseErr) {
    logger.error('Failed to parse AI response:', parseErr);
    return createPlaceholderSummary(transcript);
  }
}

function createPlaceholderSummary(transcript) {
  const wordCount = transcript ? transcript.split(/\s+/).length : 0;
  return {
    summary: `Meeting transcript contains ${wordCount} words. Configure OpenAI API key to generate AI summaries.`,
    actionItems: [],
    keyTopics: [],
    decisions: [],
    sentiment: 'neutral',
  };
}

async function extractActionItems(transcript) {
  const client = getOpenAI();
  if (!client) return [];

  const response = await client.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: `Extract action items from the meeting transcript. Return JSON array of objects with: {text, assignee, deadline, priority}. Be precise and only include clearly stated action items.`,
      },
      { role: 'user', content: transcript },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.2,
    max_tokens: 1000,
  });

  try {
    const parsed = JSON.parse(response.choices[0].message.content);
    return parsed.actionItems || parsed.items || [];
  } catch {
    return [];
  }
}

module.exports = {
  transcribeAudio,
  generateMeetingSummary,
  extractActionItems,
  get isConfigured() { return !!env.openai.apiKey; },
};
