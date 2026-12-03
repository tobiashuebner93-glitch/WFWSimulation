// A09's item-by-item editorial mapping. Tiers describe the intended cognitive
// demand; they are not a psychometric or IHK certification.
const coreDifficultySuffixes = {
  'wbq-volks-und-betriebswirtschaft': {
    basic: [3,7,9,14,17,18,20,22,23,24,26,29,34,39,40,43,46,47,49,50],
    applied: [1,2,5,6,8,10,11,12,16,21,27,28,30,32,35],
    transfer: [4,13,15,19,25,31,33,36,37,38,41,42,44,45,48],
  },
  'wbq-rechnungswesen': {
    basic: [1,2,4,5,6,8,10,11,12,13,15,17,18,19,23,27,28,36,38,39],
    applied: [7,9,14,16,20,24,26,29,31,32,33,34,37,41,45],
    transfer: [3,21,22,25,30,35,40,42,43,44,46,47,48,49,50],
  },
  'wbq-recht-und-steuern': {
    basic: [1,2,4,6,11,12,18,19,20,21,22,23,26,27,30,36,39,43,14,15],
    applied: [3,5,7,8,9,10,13,16,17,24,28,29,31,32,33],
    transfer: [25,34,35,37,38,40,41,42,44,45,46,47,48,49,50],
  },
  'wbq-unternehmensfuehrung': {
    basic: [2,5,7,8,10,11,12,15,16,17,19,20,21,22,26,29,32,34,35,36],
    applied: [1,3,4,6,9,13,14,18,23,24,25,27,28,30,31],
    transfer: [33,37,38,39,40,41,42,43,44,45,46,47,48,49,50],
  },
  'hsq-betriebliches-management': {
    basic: [6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,22,23,24,25,40],
    applied: [1,3,4,5,21,26,27,28,29,30,31,32,34,35,36],
    transfer: [2,33,37,38,39,41,42,43,44,45,46,47,48,49,50],
  },
  'hsq-investition-finanzierung-rechnungswesen-controlling': {
    basic: [2,6,8,12,13,14,15,17,18,19,20,28,34,36,37,38,41,42,46,50],
    applied: [1,3,4,5,7,9,10,11,16,21,22,23,24,25,26],
    transfer: [27,29,30,31,32,33,35,39,40,43,44,45,47,48,49],
  },
  'hsq-logistik': {
    basic: [5,6,8,9,10,11,13,16,19,21,23,25,30,31,34,36,37,38,43,48],
    applied: [1,2,4,12,14,22,24,27,32,35,41,42,44,46,49],
    transfer: [3,7,15,17,18,20,26,28,29,33,39,40,45,47,50],
  },
  'hsq-marketing-vertrieb': {
    basic: [3,4,6,8,9,10,11,12,14,15,16,19,20,21,22,25,26,28,29,30],
    applied: [1,2,5,7,13,18,23,27,31,33,34,35,36,38,40],
    transfer: [17,24,32,37,39,41,42,43,44,45,46,47,48,49,50],
  },
  'hsq-fuehrung-zusammenarbeit': {
    basic: [1,6,7,10,12,13,14,16,17,18,20,22,23,26,27,31,32,37,38,39],
    applied: [2,3,4,5,8,9,11,15,19,21,24,25,29,30,33],
    transfer: [28,34,35,36,40,41,42,43,44,45,46,47,48,49,50],
  },
};
export const coreDifficultyById = new Map();
const coreIdPrefixes = {
  'wbq-volks-und-betriebswirtschaft': 'wbq-vw',
  'wbq-rechnungswesen': 'wbq-rw',
  'wbq-recht-und-steuern': 'wbq-rt',
  'wbq-unternehmensfuehrung': 'wbq-uf',
};
for (const [areaId, tiers] of Object.entries(coreDifficultySuffixes)) {
  for (const [difficulty, suffixes] of Object.entries(tiers)) {
    for (const suffix of suffixes) {
      const id = `${coreIdPrefixes[areaId] || areaId}-${String(suffix).padStart(3, '0')}`;
      if (coreDifficultyById.has(id)) throw new Error(`Duplicate difficulty assignment for ${id}`);
      coreDifficultyById.set(id, difficulty);
    }
  }
}
