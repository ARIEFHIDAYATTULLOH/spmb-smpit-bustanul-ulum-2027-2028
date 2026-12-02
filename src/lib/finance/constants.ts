export const OCCUPATION_LEVELS = [
  { code: 'GURU_STAFF_BU', name: 'Anak Guru/Staff BU', groupName: 'Khusus', sortOrder: 1 },
  ...['A', 'B', 'C'].map((level, index) => ({ code: `PELAKSANA_${level}`, name: `Pelaksana ${level}`, groupName: 'Pelaksana', sortOrder: 2 + index })),
  ...['A', 'B', 'C'].map((level, index) => ({ code: `STAFF_KASIE_${level}`, name: `Staff/Kasie ${level}`, groupName: 'Staff/Kasie', sortOrder: 5 + index })),
  ...['A', 'B', 'C'].map((level, index) => ({ code: `KABAG_OFFICER_${level}`, name: `Kabag/Officer ${level}`, groupName: 'Kabag/Officer', sortOrder: 8 + index })),
  ...['A', 'B', 'C'].map((level, index) => ({ code: `ASSISTANT_MANAGER_${level}`, name: `Assistant Manager ${level}`, groupName: 'Assistant Manager', sortOrder: 11 + index })),
  ...['A', 'B', 'C'].map((level, index) => ({ code: `MANAGER_${level}`, name: `Manager ${level}`, groupName: 'Manager', sortOrder: 14 + index })),
  ...['A', 'B', 'C'].map((level, index) => ({ code: `SENIOR_MANAGER_${level}`, name: `Senior Manager ${level}`, groupName: 'Senior Manager', sortOrder: 17 + index })),
  ...['A', 'B', 'C'].map((level, index) => ({ code: `UMUM_${level}`, name: `Umum ${level}`, groupName: 'Umum', sortOrder: 20 + index })),
] as const;

export const DEFAULT_FINANCE_UNIT = 'SMP_IT_BU';
