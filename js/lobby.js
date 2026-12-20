const playerConfig = {
  geneticKey: "normal",
  styleKey: "isagi",
  height: 1.75,
  freePoints: 10,
  stats: { speed: 50, stamina: 50, defense: 50, shoot: 50 },
  defaultZoom: 0.65
};

function switchTab(tabId, btnElement) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  btnElement.classList.add('active');
}

function getEffectiveStats() {
  const gen = GENETICS_DATA[playerConfig.geneticKey];
  const style = STYLES_DATA[playerConfig.styleKey];

  // Penalidade de altura e força reduzida pela genética
  const heightDiff = playerConfig.height - 1.75; // Mais alto = mais alcance, um pouco menos ágil
  const shootExcess = Math.max(0, playerConfig.stats.shoot - 50);
  const speedPenalty = (shootExcess * gen.penaltyFactor) + (heightDiff * 25 * (1 - gen.bonusAll / 40));

  return {
    speed: Math.max(30, Math.round(playerConfig.stats.speed + gen.bonusAll + style.speedBonus - speedPenalty)),
    stamina: Math.round(playerConfig.stats.stamina + gen.bonusAll),
    defense: Math.round(playerConfig.stats.defense + gen.bonusAll + (heightDiff * 30)),
    shoot: Math.round(playerConfig.stats.shoot + gen.bonusAll),
    stealReach: 32 + (heightDiff * 40),
    baseShotDamage: style.baseShotDamage
  };
}

function updateLobbyUI() {
  const gen = GENETICS_DATA[playerConfig.geneticKey];
  const style = STYLES_DATA[playerConfig.styleKey];
  const eff = getEffectiveStats();

  document.getElementById('ui-gen-name').textContent = gen.name;
  document.getElementById('ui-gen-name').style.color = gen.color;
  document.getElementById('gacha-gen-display').textContent = gen.name;
  document.getElementById('gacha-gen-display').style.color = gen.color;

  document.getElementById('ui-style-name').textContent = style.name;
  document.getElementById('ui-style-name').style.color = style.color;
  document.getElementById('gacha-style-display').textContent = style.name;
  document.getElementById('gacha-style-display').style.color = style.color;

  document.getElementById('ui-style-desc').textContent = style.desc;
  document.getElementById('ui-gen-penalty-info').textContent = gen.desc;
  document.getElementById('ui-height-val').textContent = playerConfig.height.toFixed(2) + "m";
  document.getElementById('val-height').textContent = playerConfig.height.toFixed(2) + "m";
  document.getElementById('bar-height').style.width = ((playerConfig.height - 1.55) / 0.45 * 100) + "%";

  document.getElementById('ui-free-points').textContent = playerConfig.freePoints;

  ['speed', 'stamina', 'defense', 'shoot'].forEach(key => {
    document.getElementById('val-' + key).textContent = `${playerConfig.stats[key]} (Total: ${eff[key]})`;
    document.getElementById('bar-' + key).style.width = Math.min(100, (eff[key] / 120) * 100) + "%";
  });

  document.getElementById('val-zoom').textContent = playerConfig.defaultZoom.toFixed(2) + "x";
  document.getElementById('bar-zoom').style.width = ((playerConfig.defaultZoom - 0.35) / 0.85 * 100) + "%";
}

function changeHeight(delta) {
  playerConfig.height = Math.min(2.00, Math.max(1.55, +(playerConfig.height + delta).toFixed(2)));
  updateLobbyUI();
}

function changeStat(statKey, delta) {
  const gen = GENETICS_DATA[playerConfig.geneticKey];
  const current = playerConfig.stats[statKey];
  if (delta > 0 && playerConfig.freePoints >= 1 && current + delta <= gen.statCap) {
    playerConfig.stats[statKey] += delta;
    playerConfig.freePoints -= 1;
  } else if (delta < 0 && current + delta >= 30) {
    playerConfig.stats[statKey] += delta;
    playerConfig.freePoints += 1;
  }
  updateLobbyUI();
}

function adjustDefaultZoom(delta) {
  playerConfig.defaultZoom = Math.min(1.20, Math.max(0.35, +(playerConfig.defaultZoom + delta).toFixed(2)));
  updateLobbyUI();
}

function spinGenetics() {
  const publicKeys = Object.keys(GENETICS_DATA).filter(k => GENETICS_DATA[k].weight > 0);
  const totalWeight = publicKeys.reduce((sum, k) => sum + GENETICS_DATA[k].weight, 0);
  let roll = Math.random() * totalWeight;
  for (const key of publicKeys) {
    if (roll < GENETICS_DATA[key].weight) {
      playerConfig.geneticKey = key;
      playerConfig.stats = { speed: 50, stamina: 50, defense: 50, shoot: 50 };
      playerConfig.freePoints = GENETICS_DATA[key].freePoints;
      break;
    }
    roll -= GENETICS_DATA[key].weight;
  }
  updateLobbyUI();
}

function spinStyle() {
  const publicStyles = Object.keys(STYLES_DATA).filter(k => STYLES_DATA[k].public);
  const chosen = publicStyles[Math.floor(Math.random() * publicStyles.length)];
  playerConfig.styleKey = chosen;
  updateLobbyUI();
}

function redeemSecretCode() {
  const input = document.getElementById('secret-code-input').value.trim();
  const msg = document.getElementById('secret-msg');
  if (input === SECRET_K_CODE) {
    playerConfig.geneticKey = "k_exclusive";
    playerConfig.styleKey = "david_martinez";
    playerConfig.stats = { speed: 70, stamina: 70, defense: 70, shoot: 70 };
    playerConfig.freePoints = GENETICS_DATA.k_exclusive.freePoints;
    msg.textContent = "ACESSO K CONCEDIDO: Genética de K e David Martinez (Sandevistan) ativados!";
    updateLobbyUI();
  } else {
    msg.style.color = "#ff4757";
    msg.textContent = "Código inválido.";
  }
}

updateLobbyUI();
