
const $ = id => document.getElementById(id);

let candles = [];
let source = 'None';
let journal = [];

const STORAGE_KEY = 'novatrade_ai_journal_v1';

// Restore saved signal history
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) journal = JSON.parse(saved);
  if (!Array.isArray(journal)) journal = [];
} catch (error) {
  journal = [];
}

function saveJournal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(journal));
  } catch (error) {
    console.warn('Could not save journal:', error);
  }
}

function setData(data, from) {
  candles = data;
  source = from;

  $('count').textContent = data.length;
  $('source').textContent = from;
  $('signalText').textContent =
    'Data loaded. Select Analyse Market to calculate a setup.';
  $('direction').textContent = 'READY';
  $('direction').className = 'direction neutral';
}

function syntheticCandles() {
  let p = 100;
  const arr = [];
  const t = Date.now() - 60 * 60000;

  for (let i = 0; i < 100; i++) {
    const drift =
      Math.sin(i / 8) * 0.018 +
      (Math.random() - 0.51) * 0.075;

    const o = p;
    const c = Math.max(0.1, o + drift);
    const h = Math.max(o, c) + Math.random() * 0.035;
    const l = Math.min(o, c) - Math.random() * 0.035;

    arr.push({
      time: new Date(t + i * 60000).toISOString(),
      open: o,
      high: h,
      low: l,
      close: c
    });

    p = c;
  }

  return arr;
}

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines.shift().split(',').map(x =>
    x.trim().toLowerCase()
  );

  const ix = k => headers.indexOf(k);

  for (const k of ['open', 'high', 'low', 'close']) {
    if (ix(k) < 0) {
      throw Error(
        'CSV must contain open, high, low, close columns.'
      );
    }
  }

  return lines.map(line => {
    const v = line.split(',');

    return {
      time: v[ix('time')] || v[ix('timestamp')] || '',
      open: +v[ix('open')],
      high: +v[ix('high')],
      low: +v[ix('low')],
      close: +v[ix('close')]
    };
  }).filter(c =>
    [c.open, c.high, c.low, c.close].every(Number.isFinite)
  );
}

// Load demo data
$('demoBtn').onclick = () => {
  setData(syntheticCandles(), 'Synthetic demo');
};

// Import CSV data
$('csvFile').onchange = async e => {
  try {
    const f = e.target.files[0];

    if (f) {
      setData(parseCSV(await f.text()), 'Imported CSV');
    }
  } catch (err) {
    alert(err.message);
  }
};

// OTC pair selection
$('pair').onchange = e => {
  $('pairLabel').textContent = e.target.value;
};

// Analyse market
$('signalBtn').onclick = () => {
  try {
    if (!candles.length) {
      throw Error(
        'Load demo candles or import an OHLC CSV first.'
      );
    }

    if (!window.NovaEngine ||
        typeof NovaEngine.analyse !== 'function') {
      throw Error('NovaEngine could not load. Refresh the page.');
    }

    const r = NovaEngine.analyse(candles);

    $('direction').textContent = r.direction;
    $('direction').className =
      'direction ' +
      (r.direction === 'UP'
        ? 'up'
        : r.direction === 'DOWN'
        ? 'down'
        : 'neutral');

    $('signalText').textContent =
      r.direction === 'WAIT'
        ? 'Conditions are mixed. No trade signal.'
        : (r.reasons || []).join(' · ');

    $('score').textContent = r.score + ' / 100';
    $('meterFill').style.width =
      Math.max(0, Math.min(100, r.score)) + '%';

    $('rsi').textContent =
      Number.isFinite(r.rsi) ? r.rsi.toFixed(1) : '—';

    $('ema').textContent =
      Number.isFinite(r.ema9) && Number.isFinite(r.ema21)
        ? r.ema9.toFixed(5) + ' / ' + r.ema21.toFixed(5)
        : '—';

    $('macd').textContent =
      Number.isFinite(r.macd) ? r.macd.toFixed(6) : '—';

    // Save signal in journal
    journal.unshift({
      pair: $('pair').value,
      direction: r.direction,
      score: r.score,
      up: r.up,
      down: r.down,
      adx: r.adx,
      timestamp: r.timestamp || new Date().toISOString()
    });

    journal = journal.slice(0, 100);
    saveJournal();
    renderJournal();

  } catch (err) {
    alert(err.message);
  }
};

// Render saved signal history
function renderJournal() {
  const root = $('historyList');

  if (!journal.length) {
    root.className = 'empty';
    root.textContent = 'No analyses yet.';
    return;
  }

  root.className = '';

  root.innerHTML = journal.slice(0, 12).map(x => {
    const direction = ['UP', 'DOWN', 'WAIT'].includes(x.direction)
      ? x.direction
      : 'WAIT';

    const score = Number.isFinite(x.score) ? x.score : 0;
    const up = Number.isFinite(x.up) ? x.up : 0;
    const down = Number.isFinite(x.down) ? x.down : 0;

    return `
      <div class="history-item">
        <div>
          <b>
            ${escapeHTML(x.pair || 'Unknown pair')} ·
            <span class="tag-${direction.toLowerCase()}">
              ${direction}
            </span>
          </b>
          <small>
            ${new Date(x.timestamp).toLocaleString()}
            · Score ${score}/100
          </small>
        </div>
        <small>${up} up / ${down} down</small>
      </div>
    `;
  }).join('');
}

// Protect journal text
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

// Clear saved history
$('clearBtn').onclick = () => {
  if (confirm('Delete all saved signal history?')) {
    journal = [];
    saveJournal();
    renderJournal();
  }
};

// Initialise dashboard
$('pairLabel').textContent = $('pair').value;
renderJournal();
