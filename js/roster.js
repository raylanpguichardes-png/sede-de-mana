// Dados dos quatro vampiros de mana. Mexa aqui para balancear.
export const ROSTER = [
  {
    id: 'vhezkar', name: 'Vhezkar', type: 'Mana Negra', weapon: 'Katana do vazio',
    line: 'Dança com o vento. Você só escuta a lâmina quando ela já passou.',
    accent: '#d5d1e2',
    look: { base: '#2a2830', deep: '#08080b', rim: '#dcd9e8', vein: '#8d899c', hot: '#ffffff', claw: '#f3f1f7', edgeC: '#e9e6f2', glow: .9 },
    fx: { core: '#0b0a10', edge: '#d5d1e4', dark: true },
    body: { h: 1.0, thick: .98, armW: .95, quad: .98, sw: .205, chest: 1.18, waist: .98, leg: 1.04, hipW: .84, head: 1.0, neckW: 1, ear: .4, earUp: .16, earW: .03, beast: { arm: 1, leg: 1, len: 1.04, w: 1.05, mass: 1, armW: 1, legW: 1, paw: 1.34, hpaw: 1.15, claw: 1.6, neck: 1, nk: 1, wrist: 1 } },
    hp: 980, speed: 8.6, power: 1.06, atkSpeed: 1.12, style: 'katana',
    stats: { Força: 3, Agilidade: 5, Alcance: 3, Controle: 2 },
    skills: {
      q: { name: 'Vendaval Cortante', cost: 25, cd: 5, desc: 'Gira a lâmina como um furacão e avança cortando.' },
      e: { name: 'Espinhos da Noite', cost: 20, cd: 4, desc: 'Lança um leque de adagas que curvam até o alvo.' },
      r: { name: 'Eclipse das Mil Lâminas', cost: 100, cd: 1, desc: 'Atravessa o inimigo. Os cortes chegam depois.' },
    },
  },
  {
    id: 'ilzhae', name: 'Ilzhaë', type: 'Mana Amarela', weapon: 'Arco de luz laminado',
    line: 'Pequena, precisa e impaciente. A distância é a primeira armadilha.',
    accent: '#ffc531',
    look: { base: '#f2a90c', deep: '#8a4602', rim: '#fff0a2', vein: '#ffc338', hot: '#fffbd6', claw: '#ffe790', glow: .95 },
    fx: { core: '#fff6c4', edge: '#ffb300' },
    body: { h: .9, thick: .84, armW: .82, quad: 1.02, sw: .15, chest: .88, waist: .84, leg: 1.04, hipW: 1.08, fem: 1, head: 1.06, neckW: .86, ear: .52, earUp: .24, earW: .028, beast: { arm: 1.02, leg: 1.04, len: 1, w: .92, mass: .84, armW: .84, legW: .9, paw: 1.2, hpaw: 1.05, claw: 1.5, neck: 1.12, nk: .82, wrist: 1 } },
    hp: 972, speed: 8.1, power: .95, atkSpeed: 1.1, style: 'bow',
    stats: { Força: 2, Agilidade: 4, Alcance: 5, Controle: 3 },
    skills: {
      q: { name: 'Coluna da Aurora', cost: 25, cd: 6, desc: 'Um raio de luz cai sobre ela e atinge quem estiver perto.' },
      e: { name: 'Flecha Solar', cost: 30, cd: 6, desc: 'Flecha pesada que incendeia o alvo por 3 segundos.' },
      r: { name: 'Zênite', cost: 100, cd: 1, desc: 'Sobe aos céus, vira o próprio sol e dispara um feixe contínuo.' },
    },
  },
  {
    id: 'bhorgram', name: 'Bhorgram', type: 'Mana Rubra', weapon: 'Manoplas de cristal',
    line: 'Não desvia. Não precisa. Cada passo dele é um aviso.',
    accent: '#ff4a3d',
    look: { style: 'magma', base: '#6e0d1b', deep: '#1f0309', rim: '#ff5546', vein: '#ff2413', hot: '#ffb13d', claw: '#ff7a5e', glow: 1 },
    fx: { core: '#ffc48a', edge: '#ff2a1c' },
    body: { h: 1.17, thick: 1.42, armW: 1.42, quad: 1.3, sw: .315, chest: 1.82, waist: 1.2, leg: .95, hipW: .96, foot: 1.5, head: .9, neckW: 1.5, ear: .33, earUp: .2, earW: .028, beast: { arm: 1.12, leg: .84, len: 1.02, w: 1.5, mass: 1.42, armW: 1.75, legW: 1.2, paw: 1.95, hpaw: 1.5, claw: 1.9, neck: .95, nk: 1.4, wrist: 1.5, mane: 8, row: [0, 1, -1], spike: .3 } },
    hp: 1160, speed: 7.4, power: 1.2, atkSpeed: .9, style: 'fists',
    stats: { Força: 5, Agilidade: 2, Alcance: 3, Controle: 4 },
    skills: {
      q: { name: 'Fenda Rubra', cost: 25, cd: 6, desc: 'Salta e esmaga o chão, abrindo uma trilha de cristais.' },
      e: { name: 'Grilhão de Sangue', cost: 25, cd: 6, desc: 'Corrente que fisga o inimigo e o puxa até os punhos.' },
      r: { name: 'Queda do Coração Rubro', cost: 100, cd: 1, desc: 'Some no céu e volta como um meteoro. Quebra tudo.' },
    },
  },
  {
    id: 'syvhael', name: 'Syvhael', type: 'Mana Azul', weapon: 'Foices gêmeas na corrente',
    line: 'Fala pouco e gela o resto. Você ataca o reflexo, ela ataca você.',
    accent: '#2fdcd2',
    look: { base: '#11a3a5', deep: '#033c46', rim: '#b4fff6', vein: '#27d8d0', hot: '#ecfffc', claw: '#e6fffb', glow: .95 },
    fx: { core: '#e6fffb', edge: '#17cfc8' },
    body: { h: 1.03, thick: .88, armW: .84, quad: 1.04, sw: .16, chest: .9, waist: .82, leg: 1.07, hipW: 1.08, fem: 1, head: 1.0, neckW: .88, ear: .4, earUp: .18, earW: .027, beast: { arm: 1, leg: 1.02, len: 1.06, w: .96, mass: .92, armW: .92, legW: .95, paw: 1.3, hpaw: 1.12, claw: 1.6, neck: 1, nk: .92, wrist: 1, mane: 5, row: [0], spike: .16 } },
    hp: 1000, speed: 8.2, power: 1.16, atkSpeed: 1.08, style: 'sickle',
    stats: { Força: 3, Agilidade: 3, Alcance: 4, Controle: 5 },
    skills: {
      q: { name: 'Marcha Glacial', cost: 25, cd: 6.5, desc: 'Estacas de gelo correm pelo chão e congelam o alvo.' },
      e: { name: 'Reflexo Partido', cost: 25, cd: 6, desc: 'Deixa um reflexo que explode e surge atrás do inimigo.' },
      r: { name: 'Zero Abissal', cost: 100, cd: 1, desc: 'Congela a arena. Quem estiver no chão vira estátua.' },
    },
  },
];
export const BEAST_SKILLS = {
  q: { name: 'Bote', cost: 15, cd: 2.5 }, e: { name: 'Dilacerar', cost: 20, cd: 3.5 }, r: { name: 'Banquete', cost: 60, cd: 6 },
};
export const byId = (id) => ROSTER.find((c) => c.id === id);
