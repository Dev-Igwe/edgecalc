let mode = 'forex';

const els = {
  modeForex: document.getElementById('modeForex'),
  modeCrypto: document.getElementById('modeCrypto'),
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
  primaryLabel: document.getElementById('primaryLabel'),
  primaryOutput: document.getElementById('primaryOutput'),
  riskAmount: document.getElementById('riskAmount'),
  rewardAmount: document.getElementById('rewardAmount'),
  maxLosses: document.getElementById('maxLosses'),
  riskStatus: document.getElementById('riskStatus'),
  copyBtn: document.getElementById('copyBtn'),
};

function setMode(nextMode) {
  mode = nextMode;
  if (mode === 'forex') {
    els.modeForex.className = 'py-2.5 text-xs font-mono uppercase tracking-wider bg-white text-black font-bold transition';
    els.modeCrypto.className = 'py-2.5 text-xs font-mono uppercase tracking-wider text-neutral-400 hover:text-white transition';
    els.forexFields.classList.remove('hidden');
    els.cryptoFields.classList.add('hidden');
    els.primaryLabel.textContent = 'Recommended Lot Size';
  } else {
    els.modeCrypto.className = 'py-2.5 text-xs font-mono uppercase tracking-wider bg-white text-black font-bold transition';
    els.modeForex.className = 'py-2.5 text-xs font-mono uppercase tracking-wider text-neutral-400 hover:text-white transition';
    els.cryptoFields.classList.remove('hidden');
    els.forexFields.classList.add('hidden');
    els.primaryLabel.textContent = 'Position Size (Units)';
  }
  calculate();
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
  } else {
    const entry = parseFloat(els.entryPrice.value) || 0;
    const sl = parseFloat(els.slPrice.value) || 0;
    const diff = Math.abs(entry - sl);
    size = diff > 0 ? riskDollar / diff : 0;
    els.primaryOutput.textContent = `${size.toFixed(4)} Units`;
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
}

els.modeForex.addEventListener('click', () => setMode('forex'));
els.modeCrypto.addEventListener('click', () => setMode('crypto'));

document.querySelectorAll('input, select').forEach(el => {
  el.addEventListener('input', calculate);
});

els.copyBtn.addEventListener('click', () => {
  const ticket = [
    `EDGECALC TICKET [${mode.toUpperCase()}]`,
    `Size: ${els.primaryOutput.textContent}`,
    `Risk: ${els.riskAmount.textContent} (${els.riskPercent.value}%)`,
    `Reward: ${els.rewardAmount.textContent} (1:${els.rrRatio.value})`,
    `DD Buffer: ${els.maxLosses.textContent}`,
    `Status: ${els.riskStatus.textContent}`
  ].join('\n');

  navigator.clipboard.writeText(ticket).then(() => {
    const oldText = els.copyBtn.textContent;
    els.copyBtn.textContent = 'COPIED TO CLIPBOARD';
    setTimeout(() => { els.copyBtn.textContent = oldText; }, 1500);
  });
});

calculate();
