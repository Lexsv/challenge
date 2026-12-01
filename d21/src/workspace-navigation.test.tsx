import { appConfig } from "./app-config.ts";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import ScienceOutlined from "@mui/icons-material/ScienceOutlined";
import ExtensionOutlined from "@mui/icons-material/ExtensionOutlined";
import { WorkspaceShell } from "./workspace-navigation";

const pages = [
  { id: "lab", label: "Labs", icon: ScienceOutlined },
  { id: "tools", label: "Plugins", icon: ExtensionOutlined },
] as const;

it.each(pages)("names the $label workspace and exposes the bell only in Labs", ({id, label}) => {
  const html = renderToStaticMarkup(
    <WorkspaceShell pages={pages} selected={id} providerProblem={false} onSelect={() => {}}>
      <p>Module content</p>
    </WorkspaceShell>
  );
  const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
  expect(header.indexOf(appConfig.edition)).toBeGreaterThan(header.indexOf("</h1>"));
  expect(header).not.toContain("Scheduler &amp; Background Tasks");
  expect(header).toMatch(new RegExp("<h1[^>]*>" + label + "</h1>"));
  expect(header.includes('aria-label="Notifications, 0 unread"')).toBe(id === "lab");
  expect(html.slice(0, html.indexOf("</nav>"))).not.toContain('aria-label="Notifications,');
});
