// gui/app.js — FrameFlow Linux Studio Client
let activeProjectId = 'demo_fast';
let activeScripts = null;
let metaData = { themes: [], voices: [] };

const $ = id => document.getElementById(id);

function showView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  $(`view-${name}`).classList.add('active');
  document.querySelector(`.nav-btn[data-view="${name}"]`).classList.add('active');
}

document.querySelectorAll('.nav-btn').forEach(b => {
  b.addEventListener('click', () => showView(b.dataset.view));
});

async function loadMetaAndSettings() {
  const [meta, settings] = await Promise.all([
    fetch('/api/meta').then(r => r.json()),
    fetch('/api/settings').then(r => r.json()),
  ]);
  metaData = meta;

  $('inTheme').innerHTML = '<option value="auto">Auto (Match Channel Prompt)</option>' +
    meta.themes.map(t => `<option value="${t.id}">${t.name} — ${t.desc}</option>`).join('');
  $('inVoice').innerHTML = '<option value="auto">Auto</option>' +
    meta.voices.map(v => `<option value="${v}">${v}</option>`).join('');

  updateKeyBadge(settings);
}

function updateKeyBadge(s) {
  const el = $('keyIndicator');
  if (s.hasGeminiKey) {
    el.textContent = `Gemini Key: ${s.geminiKeyMasked}`;
    el.className = 'key-status ok';
    $('geminiHint').textContent = `Configured locally (${s.geminiKeyMasked})`;
  } else {
    el.textContent = 'Gemini Key missing';
    el.className = 'key-status missing';
    $('geminiHint').textContent = 'Not set yet. Add your Gemini API key above or via GEMINI_API_KEY.';
  }
}

async function loadProjects(selectId) {
  const list = await fetch('/api/projects').then(r => r.json());
  if (selectId) activeProjectId = selectId;
  else if (!list.some(p => p.id === activeProjectId) && list.length) activeProjectId = list[0].id;

  $('projectList').innerHTML = list.map(p => `
    <button class="proj-item ${p.id === activeProjectId ? 'active' : ''}" data-id="${p.id}">
      <div class="proj-name">${p.title || p.id}</div>
      <div class="proj-meta">${p.beats} beats · ${p.format}</div>
    </button>
  `).join('');

  document.querySelectorAll('.proj-item').forEach(btn => {
    btn.addEventListener('click', () => selectProject(btn.dataset.id));
  });

  if (activeProjectId) await selectProject(activeProjectId);
}

async function selectProject(id) {
  activeProjectId = id;
  $('crumbs').textContent = `Projects / ${id}`;
  document.querySelectorAll('.proj-item').forEach(b => b.classList.toggle('active', b.dataset.id === id));

  const res = await fetch(`/api/projects/${id}`);
  if (!res.ok) return;
  const data = await res.json();
  activeScripts = data.scripts;

  renderStoryboard();
  renderOutputs(data.outputs || []);
}

function renderStoryboard() {
  if (!activeScripts) return;
  const beats = activeScripts.beats || activeScripts.reel1 || activeScripts.full || [];
  $('sbTitle').textContent = `${activeScripts.episodeTitle || activeProjectId} (${beats.length} beats)`;
  $('sbSub').textContent = `Channel: ${activeScripts.channel?.name || 'FRAMEFLOW'} · Theme: ${activeScripts.channel?.themePreset || 'noir_gold'} · Captions: ${activeScripts.channel?.captionStyle || 'popHighlight'}`;

  $('beatsList').innerHTML = beats.map((b, i) => `
    <div class="beat-card" data-idx="${i}">
      <div class="beat-head">
        <span>BEAT ${String(i + 1).padStart(2, '0')} · ${b.id}</span>
        <span>${b.trans || 'auto'}</span>
      </div>
      <textarea class="beat-text" rows="2" data-field="text">${b.text || ''}</textarea>
      <div class="beat-meta-row">
        <input type="text" value="${b.builder || b.type || 'reel_beat'}" data-field="builder" title="Builder">
        <input type="text" value="${b.stockQuery || ''}" placeholder="Stock photo query" data-field="stockQuery">
      </div>
    </div>
  `).join('');
}

function renderOutputs(outputs) {
  if (!outputs.length) {
    $('outputsGrid').innerHTML = '<div class="panel-desc">No rendered MP4 yet for this project. Click Render Video to export.</div>';
    return;
  }
  $('outputsGrid').innerHTML = outputs.map(o => `
    <div class="out-card">
      ${o.type === 'video'
        ? `<video controls preload="metadata" src="${o.url}?t=${Date.now()}"></video>`
        : `<img src="${o.url}?t=${Date.now()}" alt="${o.name}">`}
      <div class="out-meta">
        <span>${o.name}</span>
        <span>${o.sizeMB} MB</span>
      </div>
    </div>
  `).join('');
}

$('btnSaveBeats').addEventListener('click', async () => {
  if (!activeScripts) return;
  const beats = activeScripts.beats || activeScripts.reel1 || activeScripts.full || [];
  document.querySelectorAll('.beat-card').forEach(card => {
    const i = +card.dataset.idx;
    if (!beats[i]) return;
    beats[i].text = card.querySelector('[data-field="text"]').value;
    beats[i].builder = card.querySelector('[data-field="builder"]').value;
    beats[i].stockQuery = card.querySelector('[data-field="stockQuery"]').value;
  });
  await fetch(`/api/projects/${activeProjectId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scripts: activeScripts }),
  });
  $('renderLog').textContent += `\nSaved storyboard edits for ${activeProjectId}.`;
});

$('btnLoadEditor').addEventListener('click', () => showView('storyboard'));

$('btnGenerate').addEventListener('click', async () => {
  const btn = $('btnGenerate');
  btn.disabled = true;
  btn.textContent = 'Generating AI Beat Plan...';
  $('renderLog').textContent = 'Calling Gemini AI Director for channel identity & fast-paced storyboard...';
  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channelPrompt: $('inChannelPrompt').value,
        topic: $('inTopic').value,
        format: $('inFormat').value,
        themePreset: $('inTheme').value,
        captionStyle: $('inCaption').value,
        voiceName: $('inVoice').value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Generation failed');
    $('renderLog').textContent = `Generated "${data.scripts.episodeTitle}" (${data.scripts.beats.length} fast beats)!`;
    await loadProjects(data.id);
    showView('storyboard');
  } catch (e) {
    $('renderLog').textContent = `Error: ${e.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Generate AI Beat Plan';
  }
});

async function startRender() {
  const btn = $('btnRenderTop');
  btn.disabled = true;
  btn.textContent = 'Rendering...';
  $('renderLog').textContent = `Starting render for project: ${activeProjectId}...\n`;
  showView('director');

  try {
    const res = await fetch(`/api/render/${activeProjectId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        localTts: $('chkLocalTts').checked,
        forceRender: $('chkForce').checked,
      }),
    });
    const { jobId, error } = await res.json();
    if (!res.ok) throw new Error(error || 'Render failed to start');

    const es = new EventSource(`/api/jobs/${jobId}/stream`);
    es.addEventListener('log', ev => {
      $('renderLog').textContent += JSON.parse(ev.data) + '\n';
      $('renderLog').scrollTop = $('renderLog').scrollHeight;
    });
    es.addEventListener('done', async () => {
      es.close();
      btn.disabled = false;
      btn.textContent = 'Render Video';
      await selectProject(activeProjectId);
      showView('outputs');
    });
    es.addEventListener('fail', () => {
      es.close();
      btn.disabled = false;
      btn.textContent = 'Render Video';
    });
  } catch (e) {
    $('renderLog').textContent += `Error: ${e.message}\n`;
    btn.disabled = false;
    btn.textContent = 'Render Video';
  }
}

$('btnRenderTop').addEventListener('click', startRender);

$('btnSaveKeys').addEventListener('click', async () => {
  const res = await fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      geminiApiKey: $('inGeminiKey').value,
      pexelsApiKey: $('inPexelsKey').value,
    }),
  });
  const data = await res.json();
  $('inGeminiKey').value = '';
  $('inPexelsKey').value = '';
  updateKeyBadge(data);
  $('geminiHint').textContent += ' — Saved!';
});

loadMetaAndSettings().then(() => loadProjects());
