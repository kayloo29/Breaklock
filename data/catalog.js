// Código secreto exclusivo do K (você pode alterar a senha aqui quando quiser)
const SECRET_K_CODE = "K2026";

const GENETICS_DATA = {
  normal: {
    name: "Normal",
    color: "#8a99b5",
    weight: 45,
    freePoints: 10,
    statCap: 75,
    penaltyFactor: 0.25, // Aumentar chute reduz velocidade
    bonusAll: 0,
    desc: "Genética Comum: Limite de 75 nos atributos. Aumentar Chute reduz levemente a Velocidade."
  },
  esforcado: {
    name: "Esforçado",
    color: "#00a8ff",
    weight: 28,
    freePoints: 15,
    statCap: 82,
    penaltyFactor: 0.15,
    bonusAll: 4,
    desc: "Esforçado: +4 em todos os atributos e penalidade física reduzida."
  },
  talento: {
    name: "Talento",
    color: "#9b59b6",
    weight: 16,
    freePoints: 20,
    statCap: 88,
    penaltyFactor: 0.10,
    bonusAll: 8,
    desc: "Talento Nato: +8 em todos os atributos e ótima resposta de velocidade."
  },
  talento_esforco: {
    name: "Talento + Esforço",
    color: "#f1c40f",
    weight: 8,
    freePoints: 25,
    statCap: 94,
    penaltyFactor: 0.05,
    bonusAll: 14,
    desc: "Prodígio Completo: +14 em todos os atributos e quase zero pontos fracos."
  },
  obsessao: {
    name: "Obsessão",
    color: "#ff4757",
    weight: 3,
    freePoints: 35,
    statCap: 100,
    penaltyFactor: 0,
    bonusAll: 22,
    desc: "Obsessão Pura: +22 em todos os atributos, sem penalidades e limite máximo 100."
  },
  k_exclusive: {
    name: "Genética de K (Exclusiva)",
    color: "#00ff9d",
    weight: 0, // Não sai na roleta pública
    freePoints: 50,
    statCap: 120,
    penaltyFactor: 0,
    bonusAll: 35,
    desc: "Despertar Exclusivo de K: Sem pontos fracos, limite 120 e domínio absoluto em campo."
  }
};

const STYLES_DATA = {
  isagi: {
    name: "Isagi Yoichi",
    color: "#00a8ff",
    public: true,
    baseShotDamage: 80,
    passPerfect: false,
    speedBonus: 6,
    passSpeedBonus: 1.15,
    desc: "Aura Azul: Chute Direto (80 dano base, escala com proximidade), passe rápido e 1 Drible."
  },
  sae: {
    name: "Itoshi Sae",
    color: "#d63068",
    public: true,
    baseShotDamage: 95,
    passPerfect: true, // Domínio garantido em qualquer distância
    speedBonus: 8,
    passSpeedBonus: 1.35,
    desc: "Aura Vinho: Passe Perfeito de qualquer distância, 2 Dribles e Chute Alternável (Curva / Sem Curva)."
  },
  david_martinez: {
    name: "David Martinez (Sandevistan)",
    color: "#00ff9d",
    public: false, // Exclusivo via código K
    baseShotDamage: 150,
    passPerfect: true,
    speedBonus: 18,
    passSpeedBonus: 1.40,
    desc: "Exclusivo K: Ativa Sandevistan (câmera lenta nos bots), Chute de 150 de dano e 3 Dribles especiais."
  }
};
