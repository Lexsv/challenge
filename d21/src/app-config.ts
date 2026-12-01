// Challenge weeks contain five project days. Lab identifiers are historical workspaces.
const day = 21;
const week = Math.ceil(day / 5);
const name = "AI Engineering Challenge";
export const weekLabel = (number: number) => `Week ${number}`;
const edition = `${weekLabel(week)} · Day ${day}`;

export const appConfig = Object.freeze({
  day,
  week,
  name,
  edition,
  displayTitle: `${name} — ${edition}`,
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
