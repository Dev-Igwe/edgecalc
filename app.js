const STORAGE_KEY = 'edgecalc_trades_v1';
const FX_KEY = 'edgecalc_fx_rate_v1';

let mode = 'forex';
let fxDirection = 'to_ngn'; // 'to_ngn' | 'to_usdt'

const els = {
  modeForex: document.getElementById('modeForex'),
  modeCrypto: document.getElementById('modeCrypto'),
  modeFx: document.getElementById('modeFx'),
  calcPanel: document.getElementById('calcPanel'),
  fxPanel: document.getElementById('fxPanel'),
  forexFields: document.getElementById('forexFields'),
  cryptoFields: document.getElementById('cryptoFields'),
  balance: document.getElementById('balance'),
  riskPercent: document.getElementById('riskPercent'),
  slPips: document.getElementById('slPips'),
  pipValue: document.getElementById('pipValue'),
  entryPrice: document.getElementById('entryPrice'),
  slPrice: document.getElementById('slPrice'),
  dailyDdLimit: document.getElementById('dailyDdLimit'),
  rrRatio: document.getElementById('rrRatio'),
  fxRate: document.getElementById('fxRate'),
  fxAmount: document.getElementById('fxAmount'),
  fxDirectionLabel: document.getElementById('fxDirectionLabel'),
  fxInputLabel: document.getElementById('fxInputLabel'),
  fxSwapBtn: document.getElementById('fxSwapBtn'),
  fxSyncRiskBtn: document.getElementById('fxSyncRiskBtn'),
  fxOutput: document.getElementById('fxOutput'),
  primaryLabel: document.getElementById('primaryLabel'),
  primaryOutput: document.getElementById('primaryOutput'),
  riskAmount: document.getElementById('riskAmount'),
  rewardAmount: document.getElementById('rewardAmount'),
  maxLosses: document.getElementById('maxLosses'),
  riskStatus: document.getElementById('riskStatus'),
  copyBtn: document.getElementById('copyBtn'),
  logBtn: document.getElementById('logBtn'),
  clearLogBtn: document.getElementById('clearLogBtn'),
  logList: document.getElementById('logList'),
  logStats: document.getElementById('logStats'),
};

function styleTabs() {
  const active = 'py-2.5 text-[11px] font-mono uppercase tracking-wider bg-white text-black font-bold transition';
  const idle = 'py-2.5 text-[11px] font-mono uppercase tracking-wider text-neutral-400 hover:text-white transition';
  els.modeForex.className = mode === 'forex' ? active : idle;
  els.modeCrypto.className = mode === 'crypto' ? active : idle;
  els.modeFx.className = mode === 'fx' ? active : idle;
}

function setMode(nextMode) {
  mode = nextMode;
  styleTabs();

  if (mode === 'fx') {
    els.calcPanel.classList.add('hidden');
    els.fxPanel.classList.remove('hidden');
  } else {
    els.calcPanel.classList.remove('hidden');
    els.fxPanel.classList.add('hidden');
    if (mode === 'forex') {
      els.forexFields.classList.remove('hidden');
      els.cryptoFields.classList.add('hidden');
      els.primaryLabel.textContent = 'Recommended Lot Size';
    } else {
      els.forexFields.classList.add('hidden');
      els.cryptoFields.classList.remove('hidden');
      els.primaryLabel.textContent = 'Position Size (Units)';
    }
  }
  calculate();
}

function updateFx() {
  const rate = Math.max(0, parseFloat(els.fxRate.value) || 0);
  const amount = Math.max(0, parseFloat(els.fxAmount.value) || 0);
  localStorage.setItem(FX_KEY, String(rate));

  if (fxDirection === 'to_ngn') {
    els.fxDirectionLabel.textContent = 'USDT -> NGN';
    els.fxInputLabel.textContent = 'Amount (USDT)';
    const ngn = amount * rate;
    els.fxOutput.textContent = `₦${ngn.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  } else {
    els.fxDirectionLabel.textContent = 'NGN -> USDT';
    els.fxInputLabel.textContent = 'Amount (NGN)';
    const usdt = rate > 0 ? amount / rate : 0;
    els.fxOutput.textContent = `${usdt.toFixed(2)} USDT`;
  }
}

function calculate() {
  const balance = parseFloat(els.balance.value) || 0;
  const riskPct = parseFloat(els.riskPercent.value) || 0;
  const dailyDd = parseFloat(els.dailyDdLimit.value) || 0;
  const rr = parseFloat(els.rrRatio.value) || 0;

  const riskDollar = balance * (riskPct / 100);
  const rewardDollar = riskDollar * rr;
  const lossesLeft = riskPct > 0 ? Math.floor(dailyDd / riskPct) : 0;

  let size = 0;
  if (mode === 'forex') {
    const slPips = parseFloat(els.slPips.value) || 0;
    const pipVal = parseFloat(els.pipValue.value) || 10;
    size = slPips > 0 ? riskDollar / (slPips * pipVal) : 0;
    els.primaryOutput.textContent = `${size.toFixed(2)} Lots`;
  } else if (mode === 'crypto') {
    const entry = parseFloat(els.entryPrice.value) || 0;
    const sl = parseFloat(els.slPrice.value) || 0;
    const diff = Math.abs(entry - sl);
    size = diff > 0 ? riskDollar / diff : 0;
    els.primaryOutput.textContent = `${size.toFixed(4)} Units`;
  } else {
    const rate = parseFloat(els.fxRate.value) || 0;
    els.primaryOutput.textContent = `$${riskDollar.toFixed(2)} Risk`;
    if (rate > 0) {
      const ngnRisk = riskDollar * rate;
      els.primaryLabel.textContent = `NGN Risk @ ₦${rate.toLocaleString('en-US')}`;
      els.primaryOutput.textContent = `₦${ngnRisk.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
    }
  }

  if (mode !== 'fx') {
    els.primaryLabel.textContent = mode === 'forex' ? 'Recommended Lot Size' : 'Position Size (Units)';
  }

  els.riskAmount.textContent = `$${riskDollar.toFixed(2)}`;
  els.rewardAmount.textContent = `$${rewardDollar.toFixed(2)}`;
  els.maxLosses.textContent = `${lossesLeft} trades`;

  if (riskPct > 2) {
    els.riskStatus.textContent = 'AGGRESSIVE';
    els.riskStatus.className = 'text-red-500 text-base mt-0.5 uppercase';
  } else if (riskPct > 1) {
    els.riskStatus.textContent = 'ELEVATED';
    els.riskStatus.className = 'text-gold text-base mt-0.5 uppercase';
  } else {
    els.riskStatus.textContent = 'SAFE';
    els.riskStatus.className = 'text-accent text-base mt-0.5 uppercase';
  }

  updateFx();
}

function getTrades() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveTrades(trades) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trades));
}

function renderTrades() {
  const trades = getTrades();
  let wins = 0;
  let losses = 0;
  let netR = 0;

  trades.forEach(t => {
    if (t.outcome === 'W') { wins += 1; netR += t.rr; }
    else if (t.outcome === 'L') { losses += 1; netR -= 1; }
  });

  const sign = netR > 0 ? '+' : '';
  els.logStats.textContent = `${trades.length} logged · ${wins}W / ${losses}L · ${sign}${netR.toFixed(1)}R`;

  if (!trades.length) {
    els.logList.innerHTML = '<p class="text-xs font-mono text-neutral-500">No trades logged yet.</p>';
    return;
  }

  els.logList.innerHTML = trades.map(t => {
    const badgeColor =
      t.outcome === 'W' ? 'text-accent border-accent' :
      t.outcome === 'L' ? 'text-red-400 border-red-500' :
      'text-neutral-300 border-border';
    return `
      <div class="border border-border bg-obsidian p-2.5 flex items-center justify-between gap-2 text-xs font-mono">
        <div class="min-w-0">
          <div class="text-white truncate">${t.mode.toUpperCase()} · ${t.size}</div>
          <div class="text-[10px] text-neutral-400">Risk $${t.risk.toFixed(2)} · 1:${t.rr} · ${t.time}</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button data-id="${t.id}" data-outcome="W" class="outcome-btn px-1.5 py-1 border text-[10px] ${t.outcome === 'W' ? 'bg-accent text-black font-bold border-accent' : 'border-border text-neutral-400'}">W</button>
          <button data-id="${t.id}" data-outcome="L" class="outcome-btn px-1.5 py-1 border text-[10px] ${t.outcome === 'L' ? 'bg-red-500 text-black font-bold border-red-500' : 'border-border text-neutral-400'}">L</button>
          <button data-id="${t.id}" data-outcome="OPEN" class="outcome-btn px-1.5 py-1 border text-[10px] ${badgeColor}">·</button>
        </div>
      </div>
    `;
  }).join('');
}

els.modeForex.addEventListener('click', () => setMode('forex'));
els.modeCrypto.addEventListener('click', () => setMode('crypto'));
els.modeFx.addEventListener('click', () => setMode('fx'));

els.fxSwapBtn.addEventListener('click', () => {
  fxDirection = fxDirection === 'to_ngn' ? 'to_usdt' : 'to_ngn';
  updateFx();
});

els.fxSyncRiskBtn.addEventListener('click', () => {
  const balance = parseFloat(els.balance.value) || 0;
  const riskPct = parseFloat(els.riskPercent.value) || 0;
  fxDirection = 'to_ngn';
  els.fxAmount.value = (balance * (riskPct / 100)).toFixed(2);
  updateFx();
});

document.querySelectorAll('input, select').forEach(el => {
  el.addEventListener('input', calculate);
});

els.logBtn.addEventListener('click', () => {
  const balance = parseFloat(els.balance.value) || 0;
  const riskPct = parseFloat(els.riskPercent.value) || 0;
  const rr = parseFloat(els.rrRatio.value) || 0;
  const entry = {
    id: String(Date.now()),
    mode,
    size: els.primaryOutput.textContent,
    risk: balance * (riskPct / 100),
    rr,
    outcome: 'OPEN',
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
  const trades = [entry, ...getTrades()].slice(0, 50);
  saveTrades(trades);
  renderTrades();
});

els.logList.addEventListener('click', e => {
  const btn = e.target.closest('.outcome-btn');
  if (!btn) return;
  const { id, outcome } = btn.dataset;
  const trades = getTrades().map(t => (t.id === id ? { ...t, outcome } : t));
  saveTrades(trades);
  renderTrades();
});

els.clearLogBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  renderTrades();
});

els.copyBtn.addEventListener('click', () => {
  const ticket = [
    `EDGECALC v1.1 [${mode.toUpperCase()}]`,
    `Size: ${els.primaryOutput.textContent}`,
    `Risk: ${els.riskAmount.textContent} (${els.riskPercent.value}%)`,
    `Reward: ${els.rewardAmount.textContent} (1:${els.rrRatio.value})`,
    `FX Rate: ₦${els.fxRate.value}/USDT`,
    `DD Buffer: ${els.maxLosses.textContent}`,
    `Status: ${els.riskStatus.textContent}`
  ].join('\n');

  navigator.clipboard.writeText(ticket).then(() => {
    const oldText = els.copyBtn.textContent;
    els.copyBtn.textContent = 'COPIED';
    setTimeout(() => { els.copyBtn.textContent = oldText; }, 1500);
  });
});

const savedFx = localStorage.getItem(FX_KEY);
if (savedFx) els.fxRate.value = savedFx;

calculate();
renderTrades();
