// Informações das boxes (aba Boxes). Chave = nome exato da box no catálogo.
// Campos (todos opcionais; o que faltar aparece como "—"):
//   pacotes: pacotes por box · cartas: cartas por pacote
//   pull: { RARIDADE: 'taxa' }  ex.: '1:4.5' (1 a cada 4,5 pacotes) ou '3 por pacote'
//   pullSets: [{ pacotes, total, composicao }] para composições por tipo de pacote,
//     ex.: { pacotes: 13, total: 18, composicao: '2R + 1SR + 1HR + 1SSR/UR/ZR' }
//   nota: texto livre exibido abaixo dos números
const TCA = 'Pull rate: checklist da comunidade Trading Card Archives (v4.4, ago/2025).';
const MOON = ' Cartas por pacote calculado a partir do pull rate (3 R + 1 HR/PTR + 1 SR + 1 carta rara).';

window.BOX_INFO = {
  'Twilight Sparkle Starter Deck': { pacotes: 3, cartas: 5, pullMode: 'ambos', nota: 'Deck fixo com 70 cartas físicas (50 do deck principal, 15 cópias da cena, 4 histórias e 1 personagem principal). São 21 tipos de carta, com cópias repetidas. Os pull rates abaixo se aplicam aos 3 boosters aleatórios de 5 cartas do pool Friendships Begin Bonus Pack; não às cartas fixas do deck. Fonte da composição: KAYOU (kayouofficial.com); taxas por raridade estimadas a partir dos slots e da contagem de tipos por raridade (PonyRec / CottierTCG).',
    pull: { C: '2 por pacote (6 por box de 3 pacotes)', U: '~0,41 por pacote (~1,2 por box; não garantida; estimativa)', SPR: '~0,59 por pacote (~1,8 por box; não garantida; estimativa)', ER: '~0,33 por pacote (1 por box; não garantida; estimativa)', '※ER': '~0,67 por pacote (~2 por box; não garantida; estimativa)', SR: '~0,75 por pacote (~2,25 por box; não garantida; estimativa)', GR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', CR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', '※RR': '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)' },
    pullSets: [
      { pacotes: 2, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR' },
      { pacotes: 1, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR/GR/CR/※RR' }
    ] },
  'Fluttershy Starter Deck': { pacotes: 3, cartas: 5, pullMode: 'ambos', nota: 'Deck fixo com 70 cartas físicas (50 do deck principal, 15 cópias da cena, 4 histórias e 1 personagem principal). São 21 tipos de carta, com cópias repetidas. Os pull rates abaixo se aplicam aos 3 boosters aleatórios de 5 cartas do pool Friendships Begin Bonus Pack; não às cartas fixas do deck. Fonte da composição: KAYOU (kayouofficial.com); taxas por raridade estimadas a partir dos slots e da contagem de tipos por raridade (PonyRec / CottierTCG).',
    pull: { C: '2 por pacote (6 por box de 3 pacotes)', U: '~0,41 por pacote (~1,2 por box; não garantida; estimativa)', SPR: '~0,59 por pacote (~1,8 por box; não garantida; estimativa)', ER: '~0,33 por pacote (1 por box; não garantida; estimativa)', '※ER': '~0,67 por pacote (~2 por box; não garantida; estimativa)', SR: '~0,75 por pacote (~2,25 por box; não garantida; estimativa)', GR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', CR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', '※RR': '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)' },
    pullSets: [
      { pacotes: 2, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR' },
      { pacotes: 1, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR/GR/CR/※RR' }
    ] },
  'Pinkie Pie Starter Deck': { pacotes: 3, cartas: 5, pullMode: 'ambos', nota: 'Deck fixo com 70 cartas físicas (50 do deck principal, 15 cópias da cena, 4 histórias e 1 personagem principal). São 21 tipos de carta, com cópias repetidas. Os pull rates abaixo se aplicam aos 3 boosters aleatórios de 5 cartas do pool Friendships Begin Bonus Pack; não às cartas fixas do deck. Fonte da composição: KAYOU (kayouofficial.com); taxas por raridade estimadas a partir dos slots e da contagem de tipos por raridade (PonyRec / CottierTCG).',
    pull: { C: '2 por pacote (6 por box de 3 pacotes)', U: '~0,41 por pacote (~1,2 por box; não garantida; estimativa)', SPR: '~0,59 por pacote (~1,8 por box; não garantida; estimativa)', ER: '~0,33 por pacote (1 por box; não garantida; estimativa)', '※ER': '~0,67 por pacote (~2 por box; não garantida; estimativa)', SR: '~0,75 por pacote (~2,25 por box; não garantida; estimativa)', GR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', CR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', '※RR': '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)' },
    pullSets: [
      { pacotes: 2, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR' },
      { pacotes: 1, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR/GR/CR/※RR' }
    ] },
  'Apple Jack Starter Deck': { pacotes: 3, cartas: 5, pullMode: 'ambos', nota: 'Deck fixo com 70 cartas físicas (50 do deck principal, 15 cópias da cena, 4 histórias e 1 personagem principal). São 21 tipos de carta, com cópias repetidas. Os pull rates abaixo se aplicam aos 3 boosters aleatórios de 5 cartas do pool Friendships Begin Bonus Pack; não às cartas fixas do deck. Fonte da composição: KAYOU (kayouofficial.com); taxas por raridade estimadas a partir dos slots e da contagem de tipos por raridade (PonyRec / CottierTCG).',
    pull: { C: '2 por pacote (6 por box de 3 pacotes)', U: '~0,41 por pacote (~1,2 por box; não garantida; estimativa)', SPR: '~0,59 por pacote (~1,8 por box; não garantida; estimativa)', ER: '~0,33 por pacote (1 por box; não garantida; estimativa)', '※ER': '~0,67 por pacote (~2 por box; não garantida; estimativa)', SR: '~0,75 por pacote (~2,25 por box; não garantida; estimativa)', GR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', CR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', '※RR': '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)' },
    pullSets: [
      { pacotes: 2, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR' },
      { pacotes: 1, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR/GR/CR/※RR' }
    ] },
  'Rainbow Dash Starter Deck': { pacotes: 3, cartas: 5, pullMode: 'ambos', nota: 'Deck fixo com 70 cartas físicas (50 do deck principal, 15 cópias da cena, 4 histórias e 1 personagem principal). São 21 tipos de carta, com cópias repetidas. Os pull rates abaixo se aplicam aos 3 boosters aleatórios de 5 cartas do pool Friendships Begin Bonus Pack; não às cartas fixas do deck. Fonte da composição: KAYOU (kayouofficial.com); taxas por raridade estimadas a partir dos slots e da contagem de tipos por raridade (PonyRec / CottierTCG).',
    pull: { C: '2 por pacote (6 por box de 3 pacotes)', U: '~0,41 por pacote (~1,2 por box; não garantida; estimativa)', SPR: '~0,59 por pacote (~1,8 por box; não garantida; estimativa)', ER: '~0,33 por pacote (1 por box; não garantida; estimativa)', '※ER': '~0,67 por pacote (~2 por box; não garantida; estimativa)', SR: '~0,75 por pacote (~2,25 por box; não garantida; estimativa)', GR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', CR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', '※RR': '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)' },
    pullSets: [
      { pacotes: 2, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR' },
      { pacotes: 1, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR/GR/CR/※RR' }
    ] },
  'Rarity Starter Deck': { pacotes: 3, cartas: 5, pullMode: 'ambos', nota: 'Deck fixo com 70 cartas físicas (50 do deck principal, 15 cópias da cena, 4 histórias e 1 personagem principal). São 21 tipos de carta, com cópias repetidas. Os pull rates abaixo se aplicam aos 3 boosters aleatórios de 5 cartas do pool Friendships Begin Bonus Pack; não às cartas fixas do deck. Fonte da composição: KAYOU (kayouofficial.com); taxas por raridade estimadas a partir dos slots e da contagem de tipos por raridade (PonyRec / CottierTCG).',
    pull: { C: '2 por pacote (6 por box de 3 pacotes)', U: '~0,41 por pacote (~1,2 por box; não garantida; estimativa)', SPR: '~0,59 por pacote (~1,8 por box; não garantida; estimativa)', ER: '~0,33 por pacote (1 por box; não garantida; estimativa)', '※ER': '~0,67 por pacote (~2 por box; não garantida; estimativa)', SR: '~0,75 por pacote (~2,25 por box; não garantida; estimativa)', GR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', CR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', '※RR': '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)' },
    pullSets: [
      { pacotes: 2, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR' },
      { pacotes: 1, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR/GR/CR/※RR' }
    ] },
  'Moon Edition Box 1': { cartas: 6, nota: TCA + MOON,
    pull: { R: '3 por pacote', HR: '1 por pacote', SR: '1 por pacote', SSR: '1:2', UR: '1:4', LSR: '1:5', SGR: '1:20' } },
  'Moon Edition Box 2': { cartas: 6, nota: TCA + MOON + ' Taxas atribuídas pela ordem das raridades (a fonte veio embaralhada).',
    pull: { R: '3 por pacote', HR: '1 por pacote', SR: '1 por pacote', SSR: '1:2', UR: '1:4', LSR: '1:5', SGR: '1:18', SC: '1:324' } },
  'Moon Edition Box 3': { cartas: 6, nota: TCA + MOON,
    pull: { R: '3 por pacote', HR: '1 por pacote', SR: '1 por pacote', SSR: '1:2', UR: '1:4', LSR: '1:5', SGR: '1:18', SC: '1:324' } },
  'Moon Edition Box 4': { cartas: 6, nota: TCA + MOON,
    pull: { R: '3 por pacote', HR: '1 por pacote', SR: '1 por pacote', SSR: '1:2.25', UR: '1:3.6', LSR: '1:4.58', SGR: '1:18.31', SC: '1:216' } },
  'Moon Edition Box 5': { cartas: 6, nota: TCA + MOON,
    pull: { R: '3 por pacote', HR: '1 por pacote', SR: '1 por pacote', SSR: '1:2.25', UR: '1:3.6', LSR: '1:4.58', SGR: '1:18.31', SC: '1:216' } },
  'Moon Edition Box 6': { cartas: 6, nota: TCA + MOON,
    pull: { R: '3 por pacote', SR: '1 por pacote', PTR: '1 por pacote', SSR: '1:2.25', UR: '1:3.6', LSR: '1:4.58', SGR: '1:18.31', SC: '1:216' } },
  'Moon Edition Box 7': { cartas: 6, nota: TCA + MOON,
    pull: { R: '3 por pacote', HR: '1 por pacote', SR: '1 por pacote', SSR: '1:2.25', UR: '1:3.6', LSR: '1:4.5', SGR: '1:19.3', SC: '1:216' } },
  'Moon Edition Box 8': { pacotes: 18, cartas: 6, nota: TCA + MOON + ' Pacotes por box: segundo anúncio de venda da Vol. 8 (18 pacotes de 6 cartas).',
    pull: { R: '3 por pacote', HR: '1 por pacote', SR: '1 por pacote', SSR: '1:2.3', UR: '1:3.6', LSR: '1:4.52', SGR: '1:19.29', ZR: '1:102.86', SC: '1:216', '◇ZR': '1:6480' } },
  'Moon Edition Box 11': { pacotes: 18, cartas: 5, pullMode: 'ambos',
    nota: 'Caixa com 18 pacotes de 5 cartas. A configuração de 5/18 pacotes inclui uma vaga LSR/SGR/SC/◇ZR; a chance individual da ◇ZR não foi divulgada.',
    pull: { '◇ZR': 'Possível na vaga de 5/18 pacotes (pool LSR/SGR/SC/◇ZR)' },
    pullSets: [
      { pacotes: 13, total: 18, composicao: '2R + 1SR + 1HR + 1SSR/UR/ZR' },
      { pacotes: 5, total: 18, composicao: '2R + 1SR + 1HR + 1LSR/SGR/SC/◇ZR' }
    ] },
  'Starter Booster Pack': { pacotes: 3, cartas: 5, pullMode: 'ambos',
    nota: 'Pool oficial Friendships Begin (Bonus Pack): 68 tipos em 9 raridades (C, U, SR, SPR, ER, GR, CR, ※ER, ※RR). Proporções de pacote: KAYOU. Taxas por raridade estimadas por pacote, com divisão uniforme entre os tipos listados nos slots compartilhados; médias aproximadas, não garantia. Não possui ※GR, ※CR nem ※SPR. Fontes: KAYOU (kayouofficial.com), PonyRec e CottierTCG.',
    pull: { C: '2 por pacote (6 por box de 3 pacotes)', U: '1 a cada 2,43 pacotes (~1,2 por box; não garantida; estimativa)', SPR: '1 a cada 1,70 pacotes (~1,8 por box; não garantida; estimativa)', ER: '1 a cada 3 pacotes (1 por box; não garantida; estimativa)', '※ER': '1 a cada 1,50 pacotes (~2 por box; não garantida; estimativa)', SR: '1 a cada 1,33 pacotes (~2,25 por box; não garantida; estimativa)', GR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', CR: '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)', '※RR': '1 a cada 12 pacotes (~0,25 por box; não garantida; estimativa)' },
    pullSets: [
      { pacotes: 2, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR' },
      { pacotes: 1, total: 3, composicao: '2C + 1U/SPR + 1ER/※ER + 1SR/GR/CR/※RR' }
    ] },
  'Fantasy Wonderland Box': { pacotes: 20, cartas: 5, pullMode: 'divisao',
    nota: 'Proporções do fabricante: 6/20 pacotes com 2C + 2U/SPR + 1ER; 14/20 com 2C + 1U/SPR + 1SR/RR/GR/CR/GR※/SPR※/CR※/RR※ + 1ER/ER※.',
    pullSets: [
      { pacotes: 6, total: 20, composicao: '2C + 2U/SPR + 1ER' },
      { pacotes: 14, total: 20, composicao: '2C + 1U/SPR + 1SR/RR/GR/CR/GR※/SPR※/CR※/RR※ + 1ER/ER※' }
    ] },
  'Princess Coronation Box': { pacotes: 20, cartas: 5, pullMode: 'ambos',
    nota: 'Composição oficial KAYOU: 6/20 pacotes com 3C + 2U/SPR; 14/20 com 2C + 1U/SPR + 1 slot U/SPR/SR/RR/GR/CR/※GR/※SPR/※CR/※RR + 1 slot C/ER/※ER. Taxas por raridade estimadas pela divisão uniforme entre os tipos elegíveis de cada slot (card pool BP05, PonyRec/Kura Kira); KAYOU não publica odds individuais por raridade. Fontes: KAYOU (kayouofficial.com), PonyRec e Kura Kira.',
    pull: { C: '~2,75 por pacote (~55 por box; média estimada)', U: '1 a cada 1,64 pacotes (~12,2 por box; não garantida; estimativa)', SPR: '~0,95 por pacote (~19 por box; não garantida; estimativa)', SR: '1 a cada 12,76 pacotes (~1,6 por box; não garantida; estimativa)', RR: '1 a cada 29,76 pacotes (~0,7 por box; não garantida; estimativa)', GR: '1 a cada 14,88 pacotes (~1,3 por box; não garantida; estimativa)', CR: '1 a cada 14,88 pacotes (~1,3 por box; não garantida; estimativa)', '※GR': '1 a cada 29,76 pacotes (~0,7 por box; não garantida; estimativa)', '※SPR': '1 a cada 16,23 pacotes (~1,2 por box; não garantida; estimativa)', '※CR': '1 a cada 14,88 pacotes (~1,3 por box; não garantida; estimativa)', '※RR': '1 a cada 29,76 pacotes (~0,7 por box; não garantida; estimativa)', ER: '1 a cada 11,90 pacotes (~1,7 por box; não garantida; estimativa)', '※ER': '1 a cada 5,95 pacotes (~3,4 por box; não garantida; estimativa)' },
    pullSets: [
      { pacotes: 6, total: 20, composicao: '3C + 2U/SPR' },
      { pacotes: 14, total: 20, composicao: '2C + 1U/SPR + 1U/SPR/SR/RR/GR/CR/※GR/※SPR/※CR/※RR + 1C/ER/※ER' }
    ] },

  'Dispel Cold Box': { pacotes: 20, cartas: 5, pullMode: 'ambos',
    nota: 'Composição oficial KAYOU: 6/20 pacotes com 1C + 1C/TK + 2U/SPR + 1ER; 14/20 com 2C + 1U/SPR + 1 slot U/SPR/SR/GR/CR/※SPR/※GR/RR/※RR/※CR + 1 slot ER/※ER. Taxas por raridade estimadas pela divisão uniforme entre os tipos elegíveis de cada slot (card pool BP04); KAYOU publica o padrão de pacote, mas não odds individuais por raridade. Fontes: KAYOU (kayouofficial.com), PonyRec e CottierTCG.',
    pull: { C: '~1,97 por pacote (~39,3 por box; média estimada)', TK: '1 a cada 30 pacotes (~0,7 por box; não garantida; estimativa)', U: '1 a cada 1,64 pacotes (~12,2 por box; não garantida; estimativa)', SPR: '~0,95 por pacote (~19 por box; não garantida; estimativa)', SR: '1 a cada 12,76 pacotes (~1,6 por box; não garantida; estimativa)', GR: '1 a cada 14,88 pacotes (~1,3 por box; não garantida; estimativa)', CR: '1 a cada 14,88 pacotes (~1,3 por box; não garantida; estimativa)', '※SPR': '1 a cada 16,23 pacotes (~1,2 por box; não garantida; estimativa)', '※GR': '1 a cada 29,76 pacotes (~0,7 por box; não garantida; estimativa)', RR: '1 a cada 29,76 pacotes (~0,7 por box; não garantida; estimativa)', '※RR': '1 a cada 29,76 pacotes (~0,7 por box; não garantida; estimativa)', '※CR': '1 a cada 14,88 pacotes (~1,3 por box; não garantida; estimativa)', ER: '~0,53 por pacote (~10,7 por box; não garantida; estimativa)', '※ER': '~0,47 por pacote (~9,3 por box; não garantida; estimativa)' },
    pullSets: [
      { pacotes: 6, total: 20, composicao: '1C + 1C/TK + 2U/SPR + 1ER' },
      { pacotes: 14, total: 20, composicao: '2C + 1U/SPR + 1U/SPR/SR/GR/CR/※SPR/※GR/RR/※RR/※CR + 1ER/※ER' }
    ] },

  'Rainbow Box 1': { nota: TCA,
    pull: { R: '4 por pacote', TR: '3:4', TGR: '1:4', SR: '1:2', SSR: '1:3', UR: '1:6' } },
  'Rainbow Box 2': { nota: TCA,
    pull: { R: '4 por pacote', TR: '3:4', TGR: '1:4', SR: '1:2', SSR: '1:3', UR: '1:5' } },
  'Rainbow Box 3': { nota: TCA,
    pull: { R: '1:1.14', SR: '1:1.28', SSR: '1:3.53', FR: '1:1', TR: '1:1.74', UR: '1:6.67', USR: '1:20', TGR: '1:6.98', MTR: '1:3.53', XR: '1:60' } },
  'Rainbow Box 4': { nota: TCA,
    pull: { R: '1:4.62', SR: '1:1.28', SSR: '1:3.53', FR: '1:2', TR: '1:1.25', UR: '1:6.67', USR: '1:20', TGR: '1:5', MTR: '1:1', XR: '1:60' } },

  // A fonte chama estas boxes de "Fun Memories"; no site são as Fun Moments.
  'Fun Moments Box 1': { nota: TCA,
    pull: { N: '1:1', '◇N': '1:4', R: '1:1', SR: '1:1', SSR: '1:4', UR: '1:5', CR: '1:120' } },
  'Fun Moments Box 2': { nota: TCA,
    pull: { N: '1:1', '◇N': '1:4', R: '1:1', SR: '1:1', SSR: '1:4', UR: '1:6', CR: '1:90' } },
  'Fun Moments Box 3': { nota: TCA,
    pull: { N: '4:5', '◇N': '1:5', R: '1:1.76', SR: '1:1', SSR: '1:3.75', UR: '1:6.43', CR: '1:90' } },
  'Fun Moments Box 4': { nota: TCA,
    pull: { N: '4:5', '◇N': '1:5', R: '1:1.76', SR: '1:1', SSR: '1:3.75', UR: '1:6.43', CR: '1:90' } },

  'Fun Moments Box 10': { pacotes: 30, pullMode: 'ambos',
    nota: 'QY10: caixa chinesa com 30 pacotes de 4 ou 5 cartas. A lista tem 150 tipos; inclui 35 cartas R e 15 SR já catalogadas nas Moon Boxes 12 e 13.',
    pull: { '◇CR': '1:180', CR: '1:90', UGR: '1:60', UR: '1:7.5', SSR: '1:3.7', SR: '1 por pacote', R: '1–2 por pacote', N: '2 por pacote (junto com ◇N)', '◇N': '2 por pacote (proporção aproximada 3 N : 2 ◇N)' },
    pullSets: [
      { pacotes: 17, total: 30, composicao: '2 N/◇N + 2 R + 1 SR, ou 2 N/◇N + 1 R + 1 ◇CR' },
      { pacotes: 13, total: 30, composicao: '2 N/◇N + 1 R + 1 SR + 1 SSR/UR/UGR/CR' }
    ] },

  'Adventure Trip Suitcase 3': { nota: 'FX03 · Star Edition Vol. 3, lançada em agosto de 2026. Pull rate ainda não confirmado.' },
  'Adventure Trip Suitcase 1': { nota: TCA + ' 1 pacote por box de raridade; 16 boxes na mala completa.',
    pull: { SSR: '1:2.74', SCR: '1:1.23', UR: '1:2.22', USR: '1:5.33', AR: '1:8', OR: '1:20.21', BP: '1:96', '◇AR': '1:384' } },
  'Pony Life 1 Box': { pacotes: 5, nota: TCA + ' 4 pacotes roxos + 1 pacote branco, que traz a SP.',
    pull: { SR: '3 por pacote', SSR: '1 por pacote', UR: '1:4', LSR: '1:4', SGR: '1:4', '◇UR': '1:8', '◇LSR': '1:8' } },
  'Equestria Girls 1 Box': { pacotes: 4, nota: TCA + ' Valores por box, não por pacote.',
    pull: { SF: '9 por box', ZP: '6 por box', YD: '3 por box', DA: '2 por box', SP: '1 por box' } },
  "Fortune's Departure Gift Box 1": { pacotes: 2, cartas: 5,
    nota: 'Cada box traz 2 pacotes de cartas, 2 pins, 1 suporte, 6 envelopes vermelhos e 1 pacote de presente. Cada pacote: 1 L4A, 1 L4B, 2 L3 e 1 aleatória L3/L4A (fonte: Trading Card Archives).' },
};