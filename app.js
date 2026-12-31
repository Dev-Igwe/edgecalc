const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', tier: 'major', rateFromUsd: 1 },
  { code: 'EUR', name: 'Euro', tier: 'major', rateFromUsd: 0.92 },
  { code: 'GBP', name: 'British Pound', tier: 'major', rateFromUsd: 0.79 },
  { code: 'JPY', name: 'Japanese Yen', tier: 'major', rateFromUsd: 155 },
  { code: 'CHF', name: 'Swiss Franc', tier: 'major', rateFromUsd: 0.88 },
  { code: 'CAD', name: 'Canadian Dollar', tier: 'major', rateFromUsd: 1.40 },
  { code: 'AUD', name: 'Australian Dollar', tier: 'major', rateFromUsd: 1.54 },
  { code: 'NGN', name: 'Nigerian Naira', tier: 'minority', rateFromUsd: 1650 },
  { code: 'ZAR', name: 'South African Rand', tier: 'minority', rateFromUsd: 18.2 },
  { code: 'KES', name: 'Kenyan Shilling', tier: 'minority', rateFromUsd: 129 },
  { code: 'GHS', name: 'Ghanaian Cedi', tier: 'minority', rateFromUsd: 15.6 },
  { code: 'INR', name: 'Indian Rupee', tier: 'minority', rateFromUsd: 85.5 },
  { code: 'CNY', name: 'Chinese Yuan', tier: 'minority', rateFromUsd: 7.28 },
  { code: 'AED', name: 'UAE Dirham', tier: 'minority', rateFromUsd: 3.67 },
  { code: 'SAR', name: 'Saudi Riyal', tier: 'minority', rateFromUsd: 3.75 },
  { code: 'TRY', name: 'Turkish Lira', tier: 'exotic', rateFromUsd: 35.2 },
  { code: 'BRL', name: 'Brazilian Real', tier: 'exotic', rateFromUsd: 6.12 },
  { code: 'MXN', name: 'Mexican Peso', tier: 'exotic', rateFromUsd: 20.4 },
  { code: 'THB', name: 'Thai Baht', tier: 'exotic', rateFromUsd: 34.1 },
  { code: 'SGD', name: 'Singapore Dollar', tier: 'exotic', rateFromUsd: 1.35 },
  { code: 'HKD', name: 'Hong Kong Dollar', tier: 'exotic', rateFromUsd: 7.78 },
  { code: 'PLN', name: 'Polish Zloty', tier: 'exotic', rateFromUsd: 4.10 },
  { code: 'SEK', name: 'Swedish Krona', tier: 'exotic', rateFromUsd: 11.0 },
];

const DEFAULT_CRYPTO_USD = { BTC: 90000, ETH: 3200, SOL: 190, BNB: 680, XRP: 2.1 };
const LOG_KEY = 'edgecalc_v14_trades';
const CACHE_KEY = 'edgecalc_v14_rates';
const COOKIE_NAME = 'edgecalc_pref';

let activeTab = 'forex';
let side = 'long';
let activeTier = 'all';
let ratesFromUsd = Object.fromEntries(CURRENCIES.map(c => [c.code, c.rateFromUsd]));
let cryptoUsd = { ...DEFAULT_CRYPTO_USD };

const $ = id => document.getElementById(id);

function setCookiePref(pref) {
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(JSON.stringify(pref))}; Max-Age=2592000; Path=/; SameSite=Lax`;
}

function getCookiePref() {
  const match = document.cookie.split('; ').find(r => r.startsWith(`${COOKIE_NAME}=`));
  if (!match) return null;
  try { return JSON.parse(decodeURIComponent(match.split('=')[1])); } catch { return null; }
}

function applyCurrencyFilter() {
  const q = ($('ccySearch').value || '').trim().toLowerCase();
  const filtered = CURRENCIES.filter(c => {
    const tierOk = activeTier === 'all' || c.tier === activeTier;
    const textOk = !q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.tier.includes(q);
    return tierOk && textOk;
  });

  const list = filtered.length ? filtered : CURRENCIES;
  const opts = list.map(c => `<option value="${c.code}">${c.code}</option>`).join('');

  ['displayCurrency', 'fxFrom', 'fxTo'].forEach(id => {
    const el = $(id);
    const prev = el.value;
    el.innerHTML = opts;
    if (list.some(c => c.code === prev)) {
      el.value = prev;
    } else if (id === 'displayCurrency') {
      el.value = list[0].code;
    } else if (id === 'fxFrom') {
      el.value = list.some(c => c.code === 'USD') ? 'USD' : list[0].code;
    } else if (id === 'fxTo') {
      el.value = list.some(c => c.code === 'NGN') ? 'NGN' : list[0].code;
    }
  });

  calculate();
}

function setTier(tier) {
  activeTier = tier;
  document.querySelectorAll('.tier-btn').forEach(btn => {
    const on = btn.dataset.tier === tier;
    btn.className = on
      ? 'tier-btn px-1.5 py-1 text-[9px] font-mono uppercase bg-white text-black font-bold'
      : 'tier-btn px-1.5 py-1 text-[9px] font-mono uppercase text-neutral-400';
  });
  applyCurrencyFilter();
}

function setTab(tab) {
  activeTab = tab;
  const active = 'py-1.5 text-[10px] font-mono uppercase bg-white text-black font-bold';
  const idle = 'py-1.5 text-[10px] font-mono uppercase text-neutral-400 hover:text-white';
  $('tabForex').className = tab === 'forex' ? active : idle;
  $('tabCrypto').className = tab === 'crypto' ? active : idle;
  $('tabFx').className = tab === 'fx' ? active : idle;

  $('forexPanel').classList.toggle('hidden', tab !== 'forex');
  $('cryptoPanel').classList.toggle('hidden', tab !== 'crypto');
  $('fxPanel').classList.toggle('hidden', tab !== 'fx');

  setCookiePref({ tab, display: $('displayCurrency').value });
  calculate();
}

function setSide(next) {
  side = next;
  $('sideLong').className = next === 'long'
    ? 'py-1 text-[10px] font-mono uppercase bg-accent text-black font-bold'
    : 'py-1 text-[10px] font-mono uppercase text-neutral-400';
  $('sideShort').className = next === 'short'
    ? 'py-1 text-[10px] font-mono uppercase bg-red-500 text-black font-bold'
    : 'py-1 text-[10px] font-mono uppercase text-neutral-400';
  calculate();
}

function fmtMoney(usd, code) {
  const r = ratesFromUsd[code] ?? 1;
  const val = usd * r;
  const decimals = ['JPY', 'NGN'].includes(code) ? 0 : 2;
  return `${code} ${val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

function calculate() {
  const balance = Math.max(0, parseFloat($('balance').value) || 0);
  const riskPct = Math.max(0, parseFloat($('riskPercent').value) || 0);
  const rr = Math.max(0, parseFloat($('rrRatio').value) || 0);
  const ddCap = Math.max(0, parseFloat($('dailyDdLimit').value) || 0);
  const disp = $('displayCurrency').value || 'USD';

  const riskUsd = balance * (riskPct / 100);
  const rewardUsd = riskUsd * rr;
  const lossesLeft = riskPct > 0 ? Math.floor(ddCap / riskPct) : 0;

  if (activeTab === 'forex') {
    const slPips = Math.max(0, parseFloat($('slPips').value) || 0);
    const pipVal = parseFloat($('pipValue').value) || 10;
    const lots = slPips > 0 ? riskUsd / (slPips * pipVal) : 0;
    $('primaryLabel').textContent = 'Recommended Lot Size';
    $('primaryOutput').textContent = `${lots.toFixed(2)} Lots`;
    $('rewardOut').textContent = `$${rewardUsd.toFixed(2)}`;
  } else if (activeTab === 'crypto') {
    const entry = Math.max(0, parseFloat($('entryPrice').value) || 0);
    const sl = Math.max(0, parseFloat($('slPrice').value) || 0);
    const lev = Math.max(1, Math.min(125, parseFloat($('leverage').value) || 1));
    const dist = Math.abs(entry - sl);
    const units = dist > 0 ? riskUsd / dist : 0;
    const notional = units * entry;
    const margin = notional / lev;
    const liq = entry > 0
      ? (side === 'long' ? entry * (1 - 0.9 / lev) : entry * (1 + 0.9 / lev))
      : 0;
    const roePct = margin > 0 ? (rewardUsd / margin) * 100 : 0;

    $('primaryLabel').textContent = `${$('cryptoCoin').value} ${side === 'long' ? 'LONG' : 'SHORT'} · ${lev}x`;
    $('primaryOutput').textContent = `${units.toFixed(4)} Units`;
    $('notionalOut').textContent = `$${notional.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
    $('marginOut').textContent = `$${margin.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
    $('liqOut').textContent = `$${liq.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
    $('rewardOut').textContent = `$${rewardUsd.toFixed(2)} (${roePct.toFixed(0)}%)`;
  } else {
    const from = $('fxFrom').value;
    const to = $('fxTo').value;
    const amt = Math.max(0, parseFloat($('fxAmount').value) || 0);
    const out = (amt / (ratesFromUsd[from] || 1)) * (ratesFromUsd[to] || 1);
    $('fxConverted').textContent = `${to} ${out.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
    $('primaryLabel').textContent = `Risk in ${disp}`;
    $('primaryOutput').textContent = fmtMoney(riskUsd, disp);
    $('rewardOut').textContent = `$${rewardUsd.toFixed(2)}`;
  }

  $('riskOut').textContent = `$${riskUsd.toFixed(2)} · ${fmtMoney(riskUsd, disp)}`;
  $('ddOut').textContent = `${lossesLeft} trades`;

  if (riskPct > 2) {
    $('statusOut').textContent = 'AGGRESSIVE';
    $('statusOut').className = 'text-red-400 uppercase font-semibold';
  } else if (riskPct > 1) {
    $('statusOut').textContent = 'ELEVATED';
    $('statusOut').className = 'text-gold uppercase font-semibold';
  } else {
    $('statusOut').textContent = 'SAFE';
    $('statusOut').className = 'text-accent uppercase font-semibold';
  }

  $('majorSnapshot').innerHTML = ['USD', 'EUR', 'GBP', 'NGN']
    .map(c => `<div class="border border-line bg-obsidian px-1 py-0.5 truncate">${fmtMoney(riskUsd, c)}</div>`)
    .join('');

  setCookiePref({ tab: activeTab, display: disp });
}

async function syncLiveFeeds() {
  $('feedStatus').textContent = 'SYNCING';
  $('feedDot').className = 'h-2 w-2 bg-gold shrink-0';
  let updated = false;

  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    if (res.ok) {
      const data = await res.json();
      if (data?.rates) {
        CURRENCIES.forEach(c => {
          if (typeof data.rates[c.code] === 'number') ratesFromUsd[c.code] = data.rates[c.code];
        });
        updated = true;
      }
    }
  } catch {}

  try {
    const symbols = Object.keys(cryptoUsd).join(',');
    const res = await fetch(`https://api.freecryptoapi.com/v1/getData?symbol=${symbols}`);
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data?.symbols) ? data.symbols : [];
      list.forEach(item => {
        if (item?.symbol && Number(item?.price) > 0) cryptoUsd[item.symbol] = Number(item.price);
      });
      if (activeTab === 'crypto') {
        const coin = $('cryptoCoin').value;
        if (cryptoUsd[coin]) $('entryPrice').value = cryptoUsd[coin];
      }
      updated = true;
    }
  } catch {}

  const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (updated) {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ratesFromUsd, cryptoUsd, stamp }));
    $('feedStatus').textContent = `LIVE ${stamp}`;
    $('feedDot').className = 'h-2 w-2 bg-accent shrink-0';
  } else {
    $('feedStatus').textContent = `FALLBACK ${stamp}`;
    $('feedDot').className = 'h-2 w-2 bg-neutral-500 shrink-0';
  }
  calculate();
}

function getTrades() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch { return []; }
}

function renderTrades() {
  const trades = getTrades();
  let w = 0, l = 0, netR = 0;
  trades.forEach(t => {
    if (t.outcome === 'W') { w++; netR += t.rr; }
    else if (t.outcome === 'L') { l++; netR -= 1; }
  });
  $('logStats').textContent = `${trades.length} trades · ${w}W/${l}L · ${netR >= 0 ? '+' : ''}${netR.toFixed(1)}R`;

  if (!trades.length) {
    $('logList').innerHTML = '<p class="text-[11px] font-mono text-neutral-500">No trades stored on device.</p>';
    return;
  }

  $('logList').innerHTML = trades.map(t => `
    <div class="border border-line bg-obsidian px-2 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono">
      <div class="min-w-0">
        <div class="text-white truncate">${t.label}</div>
        <div class="text-[9px] text-neutral-500">$${t.risk.toFixed(2)} · 1:${t.rr} · ${t.time}</div>
      </div>
      <div class="flex gap-1 shrink-0">
        <button data-id="${t.id}" data-o="W" class="o-btn px-1.5 py-0.5 border text-[10px] ${t.outcome === 'W' ? 'bg-accent text-black border-accent font-bold' : 'border-line text-neutral-400'}">W</button>
        <button data-id="${t.id}" data-o="L" class="o-btn px-1.5 py-0.5 border text-[10px] ${t.outcome === 'L' ? 'bg-red-500 text-black border-red-500 font-bold' : 'border-line text-neutral-400'}">L</button>
        <button data-id="${t.id}" data-o="OPEN" class="o-btn px-1.5 py-0.5 border text-[10px] ${t.outcome === 'OPEN' ? 'border-gold text-gold' : 'border-line text-neutral-400'}">·</button>
      </div>
    </div>
  `).join('');
}

applyCurrencyFilter();
try {
  const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
  if (cached?.ratesFromUsd) ratesFromUsd = { ...ratesFromUsd, ...cached.ratesFromUsd };
  if (cached?.cryptoUsd) cryptoUsd = { ...cryptoUsd, ...cached.cryptoUsd };
  if (cached?.stamp) $('feedStatus').textContent = `CACHED ${cached.stamp}`;
} catch {}

const pref = getCookiePref();
if (pref?.display && ratesFromUsd[pref.display]) $('displayCurrency').value = pref.display;

$('tabForex').addEventListener('click', () => setTab('forex'));
$('tabCrypto').addEventListener('click', () => setTab('crypto'));
$('tabFx').addEventListener('click', () => setTab('fx'));
$('sideLong').addEventListener('click', () => setSide('long'));
$('sideShort').addEventListener('click', () => setSide('short'));
$('refreshFeedsBtn').addEventListener('click', syncLiveFeeds);
$('ccySearch').addEventListener('input', applyCurrencyFilter);

$('tierFilter').addEventListener('click', e => {
  const btn = e.target.closest('.tier-btn');
  if (btn) setTier(btn.dataset.tier);
});

$('cryptoCoin').addEventListener('change', () => {
  const p = cryptoUsd[$('cryptoCoin').value];
  if (p) $('entryPrice').value = p;
  calculate();
});

document.querySelectorAll('input, select').forEach(el => {
  if (el.id !== 'ccySearch') el.addEventListener('input', calculate);
});

$('logBtn').addEventListener('click', () => {
  const bal = parseFloat($('balance').value) || 0;
  const rPct = parseFloat($('riskPercent').value) || 0;
  const rr = parseFloat($('rrRatio').value) || 0;
  const entry = {
    id: String(Date.now()),
    label: `${activeTab.toUpperCase()} · ${$('primaryOutput').textContent}`,
    risk: bal * (rPct / 100),
    rr,
    outcome: 'OPEN',
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
  localStorage.setItem(LOG_KEY, JSON.stringify([entry, ...getTrades()].slice(0, 60)));
  renderTrades();
});

$('logList').addEventListener('click', e => {
  const btn = e.target.closest('.o-btn');
  if (!btn) return;
  const next = getTrades().map(t => (t.id === btn.dataset.id ? { ...t, outcome: btn.dataset.o } : t));
  localStorage.setItem(LOG_KEY, JSON.stringify(next));
  renderTrades();
});

$('clearLogBtn').addEventListener('click', () => {
  localStorage.removeItem(LOG_KEY);
  renderTrades();
});

$('copyBtn').addEventListener('click', () => {
  const txt = [
    `EDGECALC v1.4 [${activeTab.toUpperCase()}]`,
    `Output: ${$('primaryOutput').textContent}`,
    `Risk: ${$('riskOut').textContent}`,
    `Reward: ${$('rewardOut').textContent}`,
    `DD Buffer: ${$('ddOut').textContent}`,
    `Status: ${$('statusOut').textContent}`,
  ].join('\n');
  navigator.clipboard?.writeText(txt);
  const prev = $('copyBtn').textContent;
  $('copyBtn').textContent = 'COPIED';
  setTimeout(() => { $('copyBtn').textContent = prev; }, 1400);
});

setTab(pref?.tab || 'forex');
renderTrades();
syncLiveFeeds();
