// engine/ai_director.mjs — FrameFlow 3D + React AI Director
// v2: the director may now go BEYOND the fixed builders — beats can be "custom" and carry
// bespoke scene code (params.code), declarative components (params.components) and camera
// choreography (params.camera). See ~/SKILLS.md for the full recipe book.
import { GoogleGenAI, Type } from '@google/genai';
import { THEME_PRESETS, BG_STYLES, CAPTION_STYLES, SCENE3D_STYLES, BGM_STYLES, VOICES } from './themes.mjs';
import { COMPONENTS as SCENE_COMPONENTS, CAMERA_MOVES } from './scene_components.mjs';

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
  const ai = new GoogleGenAI({ apiKey: key, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
  const isReel = format.startsWith('reel');
  const beatRule = format === 'reel_30s'
    ? 'TARGET: 28-32 seconds total. Create 11 to 13 rapid beats (2.1-2.7s each, 7-13 crisp words per beat).'
    : format === 'reel_60s'
      ? 'TARGET: 55-62 seconds total. Create 20 to 23 rapid beats (2.3-2.9s each).'
      : 'TARGET: 3-4 minutes documentary (42-55 beats).';

  const builders = ['hero_3d', 'statcount', 'formula_breakdown', 'dossier_reveal', 'split_verdict', 'playbook_steps', 'reelcta', 'custom'];
  const prompt = `You are an elite 3D Motion-Design & Finance Explainer Director.
Create a deeply explanatory, ultra-creative storyboard with real 3D scenes & mathematical/mechanism breakdowns.
CHANNEL: ${channelPrompt || 'Modern Visual Finance & Mechanism Explainers'}
TOPIC: ${topic || 'The Credit Card Minimum Payment Trap'}
FORMAT: ${isReel ? '9:16 vertical reel' : '16:9 widescreen'} — ${beatRule}
BUILDERS: ${builders.join(', ')}
3D SCENES (scene3d): ${SCENE3D_STYLES.filter(x => x !== 'none').join(', ')}
SCENE COMPONENT LIBRARY (components): ${Object.keys(SCENE_COMPONENTS).join(', ')}
CAMERA MOVES (camera.move): ${Object.keys(CAMERA_MOVES).join(', ')}
BGM: ${BGM_STYLES.join(', ')}
THEMES: ${Object.keys(THEME_PRESETS).join(', ')}
VOICES: ${VOICES.join(', ')}

CREATIVE RULES (non-negotiable):
- Never leave a static screen for more than 3 seconds — every beat has a camera move + motion.
- At least 40% of beats must use builder "custom" with bespoke scene code in paramsJson.code
  (JS that builds its own DOM/timeline via the FF scope — see the CUSTOM SCENE CODE contract below)
  or declarative components + camera for high-level staging.
- Vary camera moves — never the same move twice in a row.
- Every beat needs a clear visual metaphor for its sentence.

Include rich paramsJson for every beat:
- hero_3d: { kicker, lines: [{text, size, color}], callout, calloutValue }
- statcount: { kicker, prefix, to, suffix, label, sub }
- formula_breakdown: { kicker, title, formula, steps: [{label, value, color}] }
- dossier_reveal: { kicker, docId, title, rows: [{label, value, color}], stamp }
- split_verdict: { kicker, a: {v, l, sub, color}, b: {v, l, sub, color}, punch }
- playbook_steps: { kicker, title, items: [{title, sub}] }
- reelcta: { pill, title, rows: ["..."], cta }
- custom: { code: "FF.mountHTML('...'); const tl = FF.timeline(); tl.fromTo(...); FF.stage3d({components:[...], camera:{...}}); FF.mark(0.3,'impact'); FF.finish();" }
- any builder may add: { components: [{name, params}], camera: {move, distance, height, ...} }

CUSTOM SCENE CODE contract (paramsJson.code):
- Available on FF: { spec, theme, React, h, gsap, THREE, components, cameraRigs, el, els,
  mount(reactEl), mountHTML(html), stage3d(opts), timeline() (paused GSAP tl — animate with it),
  mark(t, sfxName), camImpact(at, power), finish() }.
- Animate ONLY through the paused timeline returned by FF.timeline() — never wall-clock or rAF loops:
  the renderer seeks frames, so all motion must be scrubbed by GSAP time.
- Build 3D via FF.stage3d({ components: [{name, params}], camera: {move, ...} }).
- Call FF.finish() when the scene is built.`;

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
              themePreset: { type: Type.STRING },
              bgStyle: { type: Type.STRING },
              captionStyle: { type: Type.STRING },
              bgmStyle: { type: Type.STRING },
              voice: { type: Type.STRING },
            },
            required: ['name', 'themePreset', 'bgmStyle', 'voice'],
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
                scene3d: { type: Type.STRING },
                bgStyle: { type: Type.STRING },
                paramsJson: { type: Type.STRING },
              },
              required: ['id', 'text', 'builder', 'paramsJson'],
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
      builder: builders.includes(b.builder) ? b.builder : 'hero_3d',
      scene3d: SCENE3D_STYLES.includes(b.scene3d) ? b.scene3d : (parsed.scene3d || undefined),
      bgStyle: BG_STYLES.includes(b.bgStyle) ? b.bgStyle : BG_STYLES[i % BG_STYLES.length],
      params: parsed,
    };
  });
  return plan;
}
