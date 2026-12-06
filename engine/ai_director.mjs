// engine/ai_director.mjs — FrameFlow Gemini AI Director (@google/genai)
// Generates complete channel identity + fast-paced sentence-by-sentence visual beats for ANY topic/niche.
import { GoogleGenAI, Type } from '@google/genai';
import { THEME_PRESETS, BG_STYLES, CAPTION_STYLES, VOICES } from './themes.mjs';

const MODEL = 'gemini-4-hydrogen';

export async function generateEpisodePlan({
  apiKey,
  channelPrompt,
  topic,
  format = 'reel_30s',
  themePreset = 'auto',
  voiceName = 'auto',
  captionStyle = 'auto',
}) {
  const key = apiKey || process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Gemini API key is required. Add it in Settings or GEMINI_API_KEY.');

  const ai = new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const beatRule = format === 'reel_30s'
    ? 'TARGET: ~28–33 seconds total. Create EXACTLY 12 to 14 rapid beats. Each beat MUST be 1 short punchy sentence or clause (6–12 words max, ~2.0–2.8 seconds spoken).'
    : format === 'reel_60s'
      ? 'TARGET: ~55–62 seconds total. Create 20 to 24 rapid beats. Each beat MUST be 1 short punchy sentence (7–14 words max, ~2.2–3.0 seconds spoken).'
      : 'TARGET: ~3 to 5 minutes documentary (45 to 60 beats across 4 chapters). Start each chapter with a `section` beat, and keep narration beats to 1–2 crisp sentences (10–22 words each) so visuals change constantly.';

  const isReel = format.startsWith('reel');
  const buildersList = isReel
    ? ['reel_beat', 'reeltext', 'reelsplit', 'statcount', 'meter', 'redacted', 'bullets_pop', 'split_screen', 'barchart', 'stock', 'kinetic_quote', 'reelcta']
    : ['section', 'statcount', 'bigtext', 'bullets_pop', 'timeline', 'redacted', 'meter', 'kinetic_quote', 'split_screen', 'compare', 'flow', 'donut', 'barchart', 'curvechart', 'stock', 'endcard'];

  const prompt = `You are an elite motion-design video director for YouTube & vertical Shorts.
Create a complete, ultra-engaging, fast-paced video storyboard for FrameFlow.

CHANNEL BRIEF / NICHE:
${channelPrompt || 'High-impact explanatory visual documentary channel'}

EPISODE TOPIC:
${topic || 'How invisible algorithms quietly shape human choices every single day'}

FORMAT & PACING CONTRACT:
- Orientation: ${isReel ? '9:16 vertical reel' : '16:9 widescreen'}
- ${beatRule}
- CRITICAL PACING RULE: Every single spoken sentence/clause gets its OWN visual scene cut! NEVER repeat the same builder twice in a row. Vary backgrounds, transitions, and motion builders relentlessly.
- CRITICAL STOCK ALIGNMENT RULE: Whenever using "stock", "split_screen", or "reel_beat" with photography, write a concrete, literal 3–5 word "stockQuery" describing the exact physical subject spoken in THAT beat (e.g. "server room glowing racks", "tired worker laptop night", "smartphone screen notifications") so stock photos match the spoken narration word-for-word.
- Available builders: ${buildersList.join(', ')}.
- Available transitions: whipLeft, whipRight, zoomThrough, diagSlice, curtainSplit, irisDiamond, glitchCut, slideUp.
- Available animated backgrounds: ${BG_STYLES.join(', ')}.
- Available theme presets: ${Object.keys(THEME_PRESETS).join(', ')}.
- Available voices: ${VOICES.join(', ')}.

Populating beat.params:
- For "statcount": { kicker, to (number), prefix, suffix, label, sub }
- For "bigtext" / "reeltext": { kicker, lines: [{ text, size, color }], sub }
- For "reel_beat": { kicker, stat (optional short string like "92%" or "$5,000"), title, sub, useStock (boolean) }
- For "reelsplit" / "compare": { a: { v, l }, b: { v, l }, punch, kicker, cols: [{ title, body }] }
- For "bullets_pop": { kicker, title, items: ["Point 1", "Point 2", "Point 3"] }
- For "timeline": { kicker, nodes: [{ date, title, sub }] }
- For "redacted": { kicker, lines: [{ text, highlight, redact }], sub }
- For "meter": { kicker, value (0-100 number), suffix, label }
- For "kinetic_quote": { quote, author }
- For "split_screen" / "stock": { kicker, title, sub, tag, badge }
- For "barchart": { kicker, bars: [{ label, value, sub, h (0.15-1.0) }] }
- For "donut": { kicker, pct (0-100), centerSub, legend: [{ v, t }] }
- For "flow": { kicker, rows: [{ left, right }] }
- For "section": { num (1-4), totalChapters, kicker, title, sub }
- For "reelcta" / "endcard": { pill, title, rows: ["..."], cta, headline }`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          channel: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              handle: { type: Type.STRING },
              tagline: { type: Type.STRING },
              themePreset: { type: Type.STRING },
              bgStyle: { type: Type.STRING },
              captionStyle: { type: Type.STRING },
              bgmStyle: { type: Type.STRING },
              voice: { type: Type.STRING },
            },
            required: ['name', 'handle', 'themePreset', 'bgStyle', 'captionStyle', 'bgmStyle', 'voice'],
          },
          episodeTitle: { type: Type.STRING },
          hookSubtitle: { type: Type.STRING },
          beats: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                chapter: { type: Type.STRING },
                text: { type: Type.STRING },
                builder: { type: Type.STRING },
                trans: { type: Type.STRING },
                bgStyle: { type: Type.STRING },
                stockQuery: { type: Type.STRING },
                paramsJson: { type: Type.STRING, description: 'Valid JSON string of builder-specific visual properties' },
              },
              required: ['id', 'text', 'builder', 'trans', 'bgStyle', 'paramsJson'],
            },
          },
        },
        required: ['channel', 'episodeTitle', 'beats'],
      },
    },
  });

  const plan = JSON.parse(response.text);
  if (themePreset !== 'auto' && THEME_PRESETS[themePreset]) plan.channel.themePreset = themePreset;
  if (voiceName !== 'auto' && VOICES.includes(voiceName)) plan.channel.voice = voiceName;
  if (captionStyle !== 'auto' && CAPTION_STYLES.includes(captionStyle)) plan.channel.captionStyle = captionStyle;

  plan.format = format;
  plan.orientation = isReel ? 'reel' : 'wide';
  plan.beats = (plan.beats || []).map((b, i) => {
    let parsed = {};
    try { parsed = JSON.parse(b.paramsJson || '{}'); } catch {}
    return {
      id: b.id || `b${String(i + 1).padStart(2, '0')}`,
      chapter: b.chapter || 'MAIN',
      text: String(b.text || '').trim(),
      builder: buildersList.includes(b.builder) ? b.builder : (isReel ? 'reel_beat' : 'bigtext'),
      trans: b.trans || 'auto',
      bgStyle: BG_STYLES.includes(b.bgStyle) ? b.bgStyle : BG_STYLES[i % BG_STYLES.length],
      stockQuery: b.stockQuery || '',
      params: parsed,
    };
  });

  return plan;
}
