export const weekLabel = (number: number) => `Week ${number}`;
// Authoritative laboratory metadata. UI labels and project titles derive from it.
const laboratoryDefinitions = [
  { week: 1, firstDay: 1, lastDay: 5 },
  { week: 2, firstDay: 6, lastDay: 10 },
  { week: 3, firstDay: 11, lastDay: 15 },
  { week: 4, firstDay: 16, lastDay: 20 },
  { week: 5, firstDay: 21, lastDay: 25 },
] as const;
export type LabsWeek = `week${(typeof laboratoryDefinitions)[number]["week"]}`;
export const laboratoryWeeks = Object.freeze(
  laboratoryDefinitions.map((definition) =>
    Object.freeze({
      ...definition,
      id: `week${definition.week}` as LabsWeek,
      label: weekLabel(definition.week),
      dayLabel: `Day ${definition.firstDay}–${definition.lastDay}`,
    }),
  ),
);
export function laboratoryWeek(id: LabsWeek) {
  return laboratoryWeeks.find((laboratory) => laboratory.id === id)!;
}

// Keep the existing project's storage identity and service configuration stable.
const day = 21;
const currentLaboratory = laboratoryWeeks.find(
  (laboratory) => day >= laboratory.firstDay && day <= laboratory.lastDay,
)!;
const week = currentLaboratory.week;
const name = "RAG Knowledge Base Laboratory";
const dayLabel = currentLaboratory.dayLabel;

export const appConfig = Object.freeze({
  day,
  week,
  name,
  dayLabel,
  displayTitle: `${dayLabel} — ${name}`,
  id: `day${day}`,
});

const host = "127.0.0.1";
const apiPort = 3021;
export const localServer = Object.freeze({
  host,
  apiPort,
  apiOrigin: `http://${host}:${apiPort}`,
  uiPort: 5185,
});
