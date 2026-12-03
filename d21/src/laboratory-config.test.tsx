import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  appConfig,
  laboratoryWeek,
  laboratoryWeeks,
  localServer,
} from "./app-config";
import { LabsWeekTabs } from "./main";

it("defines all five laboratory names and day ranges in one immutable configuration", () => {
  expect(
    laboratoryWeeks.map(({ id, label, dayLabel }) => ({ id, label, dayLabel })),
  ).toEqual([
    { id: "week1", label: "Week 1", dayLabel: "Day 1–5" },
    { id: "week2", label: "Week 2", dayLabel: "Day 6–10" },
    { id: "week3", label: "Week 3", dayLabel: "Day 11–15" },
    { id: "week4", label: "Week 4", dayLabel: "Day 16–20" },
    { id: "week5", label: "Week 5", dayLabel: "Day 21–24" },
  ]);
  expect(Object.isFrozen(laboratoryWeeks)).toBe(true);
  for (const laboratory of laboratoryWeeks) {
    expect(Object.isFrozen(laboratory)).toBe(true);
    expect(laboratoryWeek(laboratory.id)).toBe(laboratory);
  }
  expect(appConfig).toMatchObject({
    day: 21,
    week: 5,
    id: "day21",
    dayLabel: laboratoryWeek("week5").dayLabel,
  });
  expect(localServer).toMatchObject({
    host: "127.0.0.1",
    apiPort: 3021,
    uiPort: 5185,
  });
});

it.each(laboratoryWeeks)(
  "derives the selected $label control from the configured metadata",
  (laboratory) => {
    const html = renderToStaticMarkup(
      <LabsWeekTabs value={laboratory.id} onChange={() => {}} />,
    );
    expect(html).toContain(`aria-label="Labs week: ${laboratory.label}"`);
    expect(html).toContain(`id="labs-${laboratory.id}-tab"`);
  },
);

it("a single range change in a disposable configuration updates derived application metadata without changing identity or service settings", () => {
  const directory = mkdtempSync(join(tmpdir(), "d23-lab-config-"));
  try {
    const source = readFileSync(
      new URL("./app-config.ts", import.meta.url),
      "utf8",
    );
    const changed = source.replace(
      "week: 5, firstDay: 21, lastDay: 24",
      "week: 5, firstDay: 21, lastDay: 29",
    );
    expect(changed).not.toBe(source);
    const path = join(directory, "app-config.ts");
    writeFileSync(path, changed);
    const output = JSON.parse(
      execFileSync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `const m=await import(${JSON.stringify(pathToFileURL(path).href)});console.log(JSON.stringify({app:m.appConfig,weeks:m.laboratoryWeeks,server:m.localServer}));`,
        ],
        { encoding: "utf8" },
      ),
    );
    expect(output.weeks[4].dayLabel).toBe("Day 21–29");
    expect(output.app.dayLabel).toBe("Day 21–29");
    expect(output.app.displayTitle).toBe(`Day 21–29 — ${appConfig.name}`);
    expect(output.app.id).toBe(appConfig.id);
    expect(output.server).toEqual(localServer);
    expect(laboratoryWeek("week5").dayLabel).toBe("Day 21–24");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
