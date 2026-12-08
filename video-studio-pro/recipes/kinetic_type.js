/* kinetic_type.js — word-level kinetic typography (gap #11)
 * THE sync standard (AGENTS.md §9): TTS word timestamps are the master clock.
 * Text is never a block: every word gets an entrance, stressed words punch.
 *
 * Usage:
 *   import { KineticType } from './kinetic_type.js';
 *   const k = new KineticType(el, { accent: '#4f8cff' });
 *   k.speak(words, wordTimestamps);   // words light up as VO says them
 *   await k.punchWords(['never', 'free'], { scale: 1.6 });  // emphasis pops
 */

class KineticType {
  constructor(el, o = {}) {
    this.el = el; this.o = o; this.words = []; this.timer = null;
    el.style.cssText += `font-family:${o.font ?? 'Inter, Noto Sans SC, sans-serif'};line-height:1.25;`;
  }

  /** split(text) → word spans ready to animate */
  split(text) {
    this.el.innerHTML = '';
    this.words = text.split(/\s+/).filter(Boolean).map(w => {
      const s = document.createElement('span');
      s.textContent = w; s.style.cssText = `display:inline-block;margin:0 .18em;opacity:.22;filter:blur(1px);transition:none`;
      this.el.appendChild(s); this.el.appendChild(document.createTextNode(' '));
      return s;
    });
    return this.words;
  }

  /** speak(words, times) — karaoke reveal driven by word timestamps (seconds).
   * times = array of {word, start, end} from the TTS engine. */
  speak(times, { style = 'highlight' } = {}) {
    const t0 = performance.now();
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      const t = (performance.now() - t0) / 1000;
      times.forEach((wt, i) => {
        if (!this.words[i]) return;
        const active = t >= wt.start && t < wt.end;
        const done = t >= wt.end;
        const s = this.words[i];
        if (active) {
          s.style.opacity = '1'; s.style.filter = 'blur(0)';
          s.style.color = this.o.accent ?? '#4f8cff';
          s.style.textShadow = `0 0 18px ${this.o.accent ?? '#4f8cff'}66`;
          if (!s.dataset.popped) { s.dataset.popped = '1'; s.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'cubic-bezier(.34,1.56,.64,1)' }); }
        } else if (done && style === 'highlight') {
          s.style.opacity = '1'; s.style.filter = 'blur(0)'; s.style.color = this.o.text ?? '#e8eefc'; s.style.textShadow = '';
        }
      });
      const last = times.at(-1);
      if (last && t > last.end + 0.5) clearInterval(this.timer);
    }, 40);
    return this;
  }

  /** punchWords(list, {scale}) — the words that MATTER slam in oversized.
   * Fire on the exact word timestamp via word_events in the storyboard. */
  async punchWords(list, { scale = 1.6, stagger = 90 } = {}) {
    for (const w of list) {
      const el = this.words.find(s => s.textContent.replace(/[.,!?]/g, '').toLowerCase() === w.toLowerCase().replace(/[.,!?]/g, ''));
      if (!el) continue;
      el.style.willChange = 'transform';
      await el.animate([
        { transform: 'scale(1)', filter: 'none' },
        { transform: `scale(${scale}) rotate(${(Math.random() * 6 - 3).toFixed(1)}deg)`, filter: `drop-shadow(0 0 20px ${this.o.accent2 ?? '#ff4f8c'})` },
        { transform: 'scale(1)', filter: 'none' },
      ], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' }).finished;
      el.style.fontSize = `${scale * 100}%`;  // stays emphasized after the pop
      el.style.fontWeight = '800';
      await new Promise(r => setTimeout(r, stagger));
    }
  }

  /** cascade(opts) — words fall into place with stagger (scene entrances) */
  async cascade({ from = 40, stagger = 55 } = {}) {
    const anims = this.words.map((w, i) => w.animate([
      { opacity: 0, transform: `translateY(${from}px) rotate(4deg)`, filter: 'blur(8px)' },
      { opacity: 1, transform: 'none', filter: 'blur(0)' },
    ], { duration: 520, delay: i * stagger, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }));
    await Promise.all(anims.map(a => a.finished));
  }

  stop() { clearInterval(this.timer); }
}

export { KineticType };
