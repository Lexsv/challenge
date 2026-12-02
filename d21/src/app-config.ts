// Challenge weeks contain five project days. Lab identifiers are historical workspaces.
const day = 21;
const week = Math.ceil(day / 5);
const name = "RAG Knowledge Base Laboratory";
export const weekLabel = (number: number) => `Week ${number}`;
const dayLabel = "Day 21–22";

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
