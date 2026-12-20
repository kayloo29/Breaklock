const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Dimensões do campo gigante
const FIELD = { width: 2400, height: 1400, goalWidth: 260 };

let gameState = {
  running: false,
  paused: false,
  half: 1,
  timeLeft: 120, // 2 minutos por tempo
  scorePlayer: 0,
  scoreBot: 0,
  zoom: 0.65,
  sandevistanActive: false,
  sandevistanTimer: 0,
  saeCurveMode: true,
  afterimages: []
};

let keys = {};
let mouse = { x: 0, y: 0, worldX: 0, worldY: 0 };
let chargeAction = { type: null, value: 0 };

let player = {};
let ball = {};
let gkBot = {};
let gkPlayer = {};
let bots = [];
let cooldowns = { q: 0, s1: 0, s2: 0, s3: 0 };

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);

function startMatch() {
  document.getElementById('lobby-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'block';
  resizeCanvas();

  gameState.running = true;
  gameState.paused = false;
  gameState.half = 1;
  gameState.timeLeft = 120;
  gameState.scorePlayer = 0;
  gameState.scoreBot = 0;
  gameState.zoom = playerConfig.defaultZoom;
  gameState.sandevistanActive = false;
  gameState.afterimages = [];

  document.getElementById('score-player').textContent = '0';
  document.getElementById('score-bot').textContent = '0';
  document.getElementById('match-half').textContent = '1º TEMPO';

  setupEntities();
  renderSkillSlots();
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function setupEntities() {
  const eff = getEffectiveStats();
  const style = STYLES_DATA[playerConfig.styleKey];

  player = {
    x: 650,
    y: FIELD.height / 2,
    radius: 18 + (playerConfig.height - 1.75) * 14,
    color: style.color,
    stamina: 100,
    maxStamina: 100,
    defenseCurrent: eff.defense,
    defenseMax: eff.defense,
    dribblingTimer: 0,
    zigzagTimer: 0,
    hasBall: true
  };

  ball = {
    x: player.x + 24,
    y: player.y,
    vx: 0,
    vy: 0,
    radius: 10,
    owner: player,
    curve: 0,
    shotDamage: 0,
    perfectPass: false
  };

  gkBot = { x: FIELD.width - 70, y: FIELD.height / 2, radius: 24, hp: 250, maxHp: 250, team: 'bot' };
  gkPlayer = { x: 70, y: FIELD.height / 2, radius: 24, hp: 250, maxHp: 250, team: 'player' };

  bots = [
    { x: 950, y: 400, radius: 18, team: 'player', speed: 240, defenseCurrent: 60, maxDef: 60, dribblingTimer: 0 },
    { x: 950, y: 1000, radius: 18, team: 'player', speed: 240, defenseCurrent: 60, maxDef: 60, dribblingTimer: 0 },
    { x: 1450, y: 450, radius: 18, team: 'bot', speed: 255, defenseCurrent: 68, maxDef: 68, dribblingTimer: 0 },
    { x: 1450, y: 950, radius: 18, team: 'bot', speed: 255, defenseCurrent: 68, maxDef: 68, dribblingTimer: 0 },
    { x: 1850, y: 700, radius: 19, team: 'bot', speed: 270, defenseCurrent: 75, maxDef: 75, dribblingTimer: 0 }
  ];
}

function resetPositionsAfterGoal() {
  player.x = 650;
  player.y = FIELD.height / 2;
  player.hasBall = true;
  ball.owner = player;
  ball.vx = 0;
  ball.vy = 0;
  ball.curve = 0;
  gkBot.hp = 250;
  gkPlayer.hp = 250;
}

function renderSkillSlots() {
  const container = document.getElementById('hud-skills-container');
  const styleKey = playerConfig.styleKey;
  let slots = [];

  if (styleKey === 'isagi') {
    slots = [
      { id: 'q', key: 'Q', name: 'Drible / Roubo' },
      { id: 's1', key: '1', name: 'Finta Espacial' }
    ];
  } else if (styleKey === 'sae') {
    slots = [
      { id: 'q', key: 'Q', name: 'Drible / Roubo' },
      { id: 's1', key: '1', name: 'Elástico Sae' },
      { id: 's2', key: '2', name: 'Giro Perfeito' },
      { id: 's3', key: '3', name: 'Modo: COM CURVA' }
    ];
  } else if (styleKey === 'david_martinez') {
    slots = [
      { id: 'q', key: 'Q', name: 'Roubo / Arrancada' },
      { id: 's1', key: '1', name: 'Drible: Arrancada' },
      { id: 's2', key: '2', name: 'Drible: Contorno' },
      { id: 's3', key: '3', name: 'Zig-Zag + SANDEVISTAN' }
    ];
  }

  container.innerHTML = slots.map(s => `
    <div class="skill-slot" id="slot-${s.id}">
      <div class="skill-key">[${s.key}]</div>
      <div class="skill-name" id="name-${s.id}">${s.name}</div>
      <div class="skill-cd" id="cd-${s.id}">Pronto</div>
    </div>
  `).join('');
}

function togglePause() {
  gameState.paused = !gameState.paused;
  document.getElementById('pause-overlay').style.display = gameState.paused ? 'flex' : 'none';
}

function returnToLobby() {
  gameState.running = false;
  document.getElementById('pause-overlay').style.display = 'none';
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('lobby-screen').style.display = 'flex';
}

function changeLiveZoom(delta) {
  gameState.zoom = Math.min(1.25, Math.max(0.32, +(gameState.zoom + delta).toFixed(2)));
}

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;

  if (!gameState.running || gameState.paused) return;

  if (k === 'escape') togglePause();
  if (k === '=' || k === '+') changeLiveZoom(0.06);
  if (k === '-') changeLiveZoom(-0.06);

  if (k === ' ' && ball.owner === player && !chargeAction.type) {
    chargeAction = { type: 'shoot', value: 0 };
  }
  if (k === 'e' && ball.owner === player && !chargeAction.type) {
    chargeAction = { type: 'pass', value: 0 };
  }
  if (k === 'q') {
    if (ball.owner !== player && !chargeAction.type) {
      chargeAction = { type: 'steal', value: 0 };
    } else if (ball.owner === player && cooldowns.q <= 0) {
      triggerDribble('dash');
      cooldowns.q = 4.5;
    }
  }

  if (k === '1') useStyleSkill(1);
  if (k === '2') useStyleSkill(2);
  if (k === '3') useStyleSkill(3);
});

window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  keys[k] = false;

  if (!gameState.running || gameState.paused) return;

  if (k === ' ' && chargeAction.type === 'shoot') executeShoot();
  if (k === 'e' && chargeAction.type === 'pass') executePass();
  if (k === 'q' && chargeAction.type === 'steal') executeStealAttempt();
});

canvas.addEventListener('mousedown', e => {
  if (!gameState.running || gameState.paused || ball.owner !== player || chargeAction.type) return;
  if (e.button === 0) chargeAction = { type: 'shoot', value: 0 };
  if (e.button === 2) chargeAction = { type: 'pass', value: 0 };
});

canvas.addEventListener('mouseup', e => {
  if (!gameState.running || gameState.paused) return;
  if (e.button === 0 && chargeAction.type === 'shoot') executeShoot();
  if (e.button === 2 && chargeAction.type === 'pass') executePass();
});

canvas.addEventListener('contextmenu', e => e.preventDefault());

canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;
});
function useStyleSkill(num) {
  const styleKey = playerConfig.styleKey;

  if (styleKey === 'isagi' && num === 1 && cooldowns.s1 <= 0 && ball.owner === player) {
    triggerDribble('dash');
    cooldowns.s1 = 5.0;
  }

  if (styleKey === 'sae') {
    if (num === 1 && cooldowns.s1 <= 0 && ball.owner === player) {
      triggerDribble('dash');
      cooldowns.s1 = 4.5;
    }
    if (num === 2 && cooldowns.s2 <= 0 && ball.owner === player) {
      triggerDribble('around');
      cooldowns.s2 = 5.5;
    }
    if (num === 3) {
      gameState.saeCurveMode = !gameState.saeCurveMode;
      const lbl = document.getElementById('name-s3');
      if (lbl) lbl.textContent = gameState.saeCurveMode ? 'Modo: COM CURVA' : 'Modo: SEM CURVA';
    }
  }

  if (styleKey === 'david_martinez') {
    if (num === 1 && cooldowns.s1 <= 0 && ball.owner === player) {
      triggerDribble('dash');
      cooldowns.s1 = 3.5;
    }
    if (num === 2 && cooldowns.s2 <= 0 && ball.owner === player) {
      triggerDribble('around');
      cooldowns.s2 = 4.5;
    }
    if (num === 3 && cooldowns.s3 <= 0) {
      gameState.sandevistanActive = true;
      gameState.sandevistanTimer = 5.0;
      player.zigzagTimer = 3.0;
      player.dribblingTimer = 3.0;
      cooldowns.s3 = 12.0;
    }
  }
}

function triggerDribble(type) {
  const angle = Math.atan2(mouse.worldY - player.y, mouse.worldX - player.x);
  player.dribblingTimer = 1.1; // Imune a roubo de bola enquanto dribla

  if (type === 'dash') {
    player.x += Math.cos(angle) * 140;
    player.y += Math.sin(angle) * 140;
  } else if (type === 'around') {
    player.x += Math.cos(angle + 0.8) * 90 + Math.cos(angle) * 120;
    player.y += Math.sin(angle + 0.8) * 90 + Math.sin(angle) * 120;
  }
}

function executeShoot() {
  const eff = getEffectiveStats();
  const style = STYLES_DATA[playerConfig.styleKey];
  const powerRatio = Math.max(0.35, chargeAction.value / 100);
  const angle = Math.atan2(mouse.worldY - player.y, mouse.worldX - player.x);

  ball.owner = null;
  player.hasBall = false;

  const speed = (650 + eff.shoot * 5.5) * powerRatio;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;

  const distToGk = Math.hypot(gkBot.x - player.x, gkBot.y - player.y);
  let dmg = style.baseShotDamage * powerRatio * (eff.shoot / 65);

  if (playerConfig.styleKey === 'isagi') {
    const proximityBonus = Math.max(0.75, 1.45 - (distToGk / 1200));
    dmg *= proximityBonus;
  } else if (playerConfig.styleKey === 'sae') {
    ball.curve = gameState.saeCurveMode ? 320 : 0;
    if (distToGk >= 380 && distToGk <= 680 && powerRatio > 0.75) {
      dmg = 260;
    }
  }

  ball.shotDamage = Math.round(dmg);
  chargeAction = { type: null, value: 0 };
}

function executePass() {
  const eff = getEffectiveStats();
  const style = STYLES_DATA[playerConfig.styleKey];
  const powerRatio = Math.max(0.4, chargeAction.value / 100);
  const angle = Math.atan2(mouse.worldY - player.y, mouse.worldX - player.x);

  ball.owner = null;
  player.hasBall = false;
  ball.shotDamage = 15;
  ball.curve = 0;

  const speed = (580 + eff.shoot * 4) * powerRatio * style.passSpeedBonus;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.perfectPass = style.passPerfect;
  chargeAction = { type: null, value: 0 };
}

function executeStealAttempt() {
  const eff = getEffectiveStats();
  const chargeBonus = chargeAction.value / 100;
  chargeAction = { type: null, value: 0 };

  if (cooldowns.q > 0) return;
  cooldowns.q = 1.4;

  const carrier = ball.owner;
  if (!carrier || carrier === player || carrier.team === 'player') return;

  const dist = Math.hypot(carrier.x - player.x, carrier.y - player.y);
  if (dist <= eff.stealReach + 24) {
    if (carrier.dribblingTimer > 0) return;

    const defenseBreak = (eff.defense * 0.45) * (0.6 + chargeBonus);
    carrier.defenseCurrent -= defenseBreak;

    if (carrier.defenseCurrent <= 0) {
      carrier.defenseCurrent = carrier.maxDef;
      ball.owner = player;
      player.hasBall = true;
    }
  }
}
let lastTime = 0;
function gameLoop(timestamp) {
  if (!gameState.running) return;
  const rawDt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  if (!gameState.paused) {
    update(rawDt);
  }
  draw();
  requestAnimationFrame(gameLoop);
}

function update(dt) {
  // Cronômetro da partida (2 tempos de 2 minutos)
  gameState.timeLeft -= dt;
  if (gameState.timeLeft <= 0) {
    if (gameState.half === 1) {
      gameState.half = 2;
      gameState.timeLeft = 120;
      document.getElementById('match-half').textContent = '2º TEMPO';
      resetPositionsAfterGoal();
    } else {
      gameState.paused = true;
      alert(`Fim de Jogo! Placar: Você ${gameState.scorePlayer} x ${gameState.scoreBot} Bots`);
      returnToLobby();
      return;
    }
  }

  const mins = String(Math.floor(gameState.timeLeft / 60)).padStart(2, '0');
  const secs = String(Math.floor(gameState.timeLeft % 60)).padStart(2, '0');
  document.getElementById('match-timer').textContent = `${mins}:${secs}`;

  // Cooldowns
  Object.keys(cooldowns).forEach(k => {
    if (cooldowns[k] > 0) cooldowns[k] = Math.max(0, cooldowns[k] - dt);
    const cdEl = document.getElementById('cd-' + k);
    if (cdEl) cdEl.textContent = cooldowns[k] > 0 ? cooldowns[k].toFixed(1) + 's' : 'Pronto';
  });

  // Sandevistan & Rastros
  if (gameState.sandevistanActive) {
    gameState.sandevistanTimer -= dt;
    gameState.afterimages.push({ x: player.x, y: player.y, alpha: 0.65 });
    if (gameState.sandevistanTimer <= 0) gameState.sandevistanActive = false;
  }
  gameState.afterimages.forEach(a => a.alpha -= dt * 1.8);
  gameState.afterimages = gameState.afterimages.filter(a => a.alpha > 0);

  // Carregamento das barras (Chute, Passe, Roubo)
  const eff = getEffectiveStats();
  if (chargeAction.type) {
    const chargeSpeed = 110 + (eff.shoot * 0.8);
    chargeAction.value = Math.min(100, chargeAction.value + chargeSpeed * dt);
  }
  updateHudBars();

  // Movimento do Jogador
  if (player.dribblingTimer > 0) player.dribblingTimer -= dt;
  let moveX = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
  let moveY = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);

  if (moveX !== 0 || moveY !== 0) {
    const len = Math.hypot(moveX, moveY);
    moveX /= len;
    moveY /= len;
  }

  // Zig-zag automático de 3s do David Martinez
  if (player.zigzagTimer > 0) {
    player.zigzagTimer -= dt;
    const wave = Math.sin(player.zigzagTimer * 16) * 0.85;
    const perpX = -moveY * wave;
    const perpY = moveX * wave;
    moveX += perpX;
    moveY += perpY;
  }

  let sprinting = keys['shift'] && player.stamina > 2 && (moveX !== 0 || moveY !== 0);
  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - (28 - eff.stamina * 0.14) * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + (14 + eff.stamina * 0.1) * dt);
  }

  const sandevistanMult = gameState.sandevistanActive ? 1.55 : 1.0;
  const speedPx = (210 + eff.speed * 2.2) * (sprinting ? 1.42 : 1.0) * sandevistanMult;

  player.x = Math.max(30, Math.min(FIELD.width - 30, player.x + moveX * speedPx * dt));
  player.y = Math.max(30, Math.min(FIELD.height - 30, player.y + moveY * speedPx * dt));

  mouse.worldX = player.x + (mouse.x - canvas.width / 2) / gameState.zoom;
  mouse.worldY = player.y + (mouse.y - canvas.height / 2) / gameState.zoom;

  // Câmera lenta nos bots durante Sandevistan
  const botTimeScale = gameState.sandevistanActive ? 0.25 : 1.0;

  // IA dos Bots
  bots.forEach(bot => {
    let targetX = ball.x;
    let targetY = ball.y;

    if (ball.owner === bot) {
      targetX = gkPlayer.x + 180;
      targetY = FIELD.height / 2;
      if (Math.hypot(bot.x - gkPlayer.x, bot.y - gkPlayer.y) < 380) {
        ball.owner = null;
        const ang = Math.atan2(gkPlayer.y - bot.y, gkPlayer.x - bot.x);
        ball.vx = Math.cos(ang) * 760;
        ball.vy = Math.sin(ang) * 760;
        ball.shotDamage = 65;
      }
    } else if (bot.team === 'player' && ball.owner === player) {
      targetX = Math.min(FIELD.width - 250, player.x + 260);
      targetY = bot.y;
    }

    const ang = Math.atan2(targetY - bot.y, targetX - bot.x);
    bot.x += Math.cos(ang) * bot.speed * botTimeScale * dt;
    bot.y += Math.sin(ang) * bot.speed * botTimeScale * dt;

    if (!ball.owner && Math.hypot(bot.x - ball.x, bot.y - ball.y) < bot.radius + ball.radius + 6) {
      const ballSpeed = Math.hypot(ball.vx, ball.vy);
      if (ballSpeed > 520 && bot.defenseCurrent < 65 && !ball.perfectPass) {
        ball.vx *= -0.4;
        ball.vy *= -0.4;
      } else {
        ball.owner = bot;
      }
    }
  });

  // Física da Bola
  if (ball.owner) {
    ball.x = ball.owner.x + (ball.owner === player ? 22 : -22);
    ball.y = ball.owner.y;
  } else {
    if (ball.curve !== 0) {
      ball.vy += ball.curve * dt;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vx *= 0.985;
    ball.vy *= 0.985;

    if (ball.y < 20 || ball.y > FIELD.height - 20) ball.vy *= -0.8;

    // Domínio do jogador (exige defesa boa para passes rápidos, exceto passe perfeito do Sae)
    if (Math.hypot(player.x - ball.x, player.y - ball.y) < player.radius + ball.radius + 8) {
      const spd = Math.hypot(ball.vx, ball.vy);
      if (spd < 180 || ball.perfectPass || eff.defense >= 65) {
        ball.owner = player;
        player.hasBall = true;
        ball.curve = 0;
      } else {
        ball.vx *= 0.45;
        ball.vy *= 0.45;
      }
    }

    // Colisão com Goleiro Adversário (250 HP)
    if (Math.hypot(gkBot.x - ball.x, gkBot.y - ball.y) < gkBot.radius + ball.radius + 10) {
      gkBot.hp -= (ball.shotDamage || 40);
      if (gkBot.hp <= 0) {
        gameState.scorePlayer++;
        document.getElementById('score-player').textContent = gameState.scorePlayer;
        resetPositionsAfterGoal();
      } else {
        ball.vx = -Math.abs(ball.vx) * 0.5;
        ball.vy = (Math.random() - 0.5) * 400;
        ball.shotDamage = 0;
      }
    }

    // Colisão com Goleiro Aliado (250 HP)
    if (Math.hypot(gkPlayer.x - ball.x, gkPlayer.y - ball.y) < gkPlayer.radius + ball.radius + 10) {
      gkPlayer.hp -= (ball.shotDamage || 40);
      if (gkPlayer.hp <= 0) {
        gameState.scoreBot++;
        document.getElementById('score-bot').textContent = gameState.scoreBot;
        resetPositionsAfterGoal();
      } else {
        ball.vx = Math.abs(ball.vx) * 0.5;
        ball.shotDamage = 0;
      }
    }

    // Gol direto nas traves
    const inGoalY = Math.abs(ball.y - FIELD.height / 2) < FIELD.goalWidth / 2;
    if (ball.x > FIELD.width - 15 && inGoalY) {
      gameState.scorePlayer++;
      document.getElementById('score-player').textContent = gameState.scorePlayer;
      resetPositionsAfterGoal();
    } else if (ball.x < 15 && inGoalY) {
      gameState.scoreBot++;
      document.getElementById('score-bot').textContent = gameState.scoreBot;
      resetPositionsAfterGoal();
    }
  }
}

function updateHudBars() {
  document.getElementById('hud-stamina-txt').textContent = Math.round(player.stamina) + '%';
  document.getElementById('hud-stamina-bar').style.width = player.stamina + '%';

  const labelMap = { shoot: 'POTÊNCIA DO CHUTE', pass: 'FORÇA DO PASSE', steal: 'ROUBO DE BOLA (Q)' };
  document.getElementById('hud-charge-name').textContent = chargeAction.type ? labelMap[chargeAction.type] : 'CARGA DE AÇÃO';
  document.getElementById('hud-charge-txt').textContent = Math.round(chargeAction.value) + '%';
  document.getElementById('hud-charge-bar').style.width = chargeAction.value + '%';
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(gameState.zoom, gameState.zoom);
  ctx.translate(-player.x, -player.y);

  // Gramado
  ctx.fillStyle = '#0b131e';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Linhas do campo
  ctx.strokeStyle = 'rgba(0, 168, 255, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, FIELD.width - 40, FIELD.height - 40);

  ctx.beginPath();
  ctx.moveTo(FIELD.width / 2, 20);
  ctx.lineTo(FIELD.width / 2, FIELD.height - 20);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(FIELD.width / 2, FIELD.height / 2, 160, 0, Math.PI * 2);
  ctx.stroke();

  // Traves
  ctx.fillStyle = 'rgba(0, 168, 255, 0.2)';
  ctx.fillRect(0, FIELD.height / 2 - FIELD.goalWidth / 2, 30, FIELD.goalWidth);
  ctx.fillStyle = 'rgba(255, 71, 87, 0.2)';
  ctx.fillRect(FIELD.width - 30, FIELD.height / 2 - FIELD.goalWidth / 2, 30, FIELD.goalWidth);

  // Rastros do Sandevistan
  gameState.afterimages.forEach(img => {
    ctx.beginPath();
    ctx.arc(img.x, img.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 255, 157, ${img.alpha * 0.45})`;
    ctx.fill();
  });

  // Bots
  bots.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = b.team === 'player' ? '#1e90ff' : '#ff4757';
    ctx.fill();
  });

  // Goleiros
  drawGoalkeeper(gkPlayer, '#00a8ff');
  drawGoalkeeper(gkBot, '#ff4757');

  // Aura e Jogador
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = player.color + '33';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = player.color;
  ctx.fill();

  // Mira direcional
  const aimAng = Math.atan2(mouse.worldY - player.y, mouse.worldX - player.x);
  ctx.beginPath();
  ctx.moveTo(player.x + Math.cos(aimAng) * 28, player.y + Math.sin(aimAng) * 28);
  ctx.lineTo(player.x + Math.cos(aimAng) * 44, player.y + Math.sin(aimAng) * 44);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Bola
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

function drawGoalkeeper(gk, color) {
  ctx.beginPath();
  ctx.arc(gk.x, gk.y, gk.radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  const barW = 70;
  const hpRatio = Math.max(0, gk.hp / gk.maxHp);
  ctx.fillStyle = '#000';
  ctx.fillRect(gk.x - barW / 2, gk.y - 42, barW, 8);
  ctx.fillStyle = '#00ff9d';
  ctx.fillRect(gk.x - barW / 2, gk.y - 42, barW * hpRatio, 8);
}
