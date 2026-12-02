import { appConfig } from "./app-config.ts";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { App, LabsWeekTabs } from "./main";

describe("application shell", () => {
  it("exposes the navigation pages and keeps the batch action in Labs week 1", () => {
    const html = renderToStaticMarkup(<App />);
    const primaryTabs = html.slice(
      html.indexOf('aria-label="Primary navigation"'),
      html.indexOf('id="panel-lab"'),
    );
    expect(html).toContain(appConfig.dayLabel);
    expect(html).not.toContain("Week 4 / Day 18");
    expect(
      Array.from(
        primaryTabs.matchAll(/aria-controls="panel-([^"]+)"/g),
        (match) => match[1],
      ),
    ).toEqual(["lab", "agents", "users", "tools", "worker", "scheduler", "settings"]);
    expect(primaryTabs).toContain('aria-label="Labs"');
    expect(primaryTabs).toContain('aria-label="Plugins"');
    expect(primaryTabs).toContain('aria-orientation="vertical"');
    const labsTabs = renderToStaticMarkup(<LabsWeekTabs value="week1" onChange={() => {}} />);
    expect(labsTabs).toContain('id="labs-week1-tab"');
    expect(labsTabs).toContain('aria-label="Labs week: Week 1"');
    expect(labsTabs).toContain('aria-haspopup="menu"');
    expect(html.match(/id="labs-chat-panel"/g)).toHaveLength(1);
    expect(html).toContain("Agent Tool Lab");
    expect(html).toContain("Sessions");
    expect(html).toContain('aria-label="Empty chat"');
    expect(html).not.toContain("Start a conversation with");
    expect(html.match(/>Run Experiment</g)).toHaveLength(1);
    expect(html).toContain("Run Mode");
    expect(html).toContain("Open Full Report");
    expect(html).toContain("Clear Results");
    const setup = html.slice(html.lastIndexOf("<section", html.indexOf("Experiment Setup")), html.indexOf("</section>", html.indexOf("Experiment Setup")));
    expect(setup.indexOf("Open Full Report")).toBeGreaterThan(setup.indexOf("Experiment Setup"));
    expect(setup.indexOf("Clear Results")).toBeGreaterThan(setup.indexOf("Open Full Report"));
    expect(html).not.toContain("Experiment Studio");
  });

  it("shows a centered creation entry point in place of the empty agent list and details", () => {
    const html = renderToStaticMarkup(<App />);
    const agents = html.slice(html.indexOf('id="panel-agents"'), html.indexOf('id="panel-tools"'));
    expect(agents).toContain("No agents yet");
    expect(agents).toContain("Create your first agent to start building your team.");
    expect(agents).toContain("Add Agent");
    expect(agents).not.toContain('aria-label="Agents"');
    expect(agents).not.toContain("Add New Agent");
    expect(agents).not.toContain('id="agent-general-tab"');
  });

  it("shows built-in tools, a pending custom catalog, and no direct tool execution action", () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('aria-label="Built-in tools"');
    expect(html).toContain("Tax Calculator");
    expect(html).toContain("Currency Converter");
    expect(html).toContain("Exchange Rate");
    expect(html).toContain("Loading custom tools…");
    expect(html).not.toContain("No custom tools yet");
    expect(html).not.toContain(">Run Tool<");
  });
});
