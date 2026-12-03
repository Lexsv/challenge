import { it, expect, vi } from "vitest";
import { isValidElement, type ReactNode, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DocumentHeaderControls } from "./knowledge-base-workspace";
function nodes(node: ReactNode): ReactElement<Record<string, any>>[] {
  return Array.isArray(node)
    ? node.flatMap(nodes)
    : isValidElement<Record<string, any>>(node)
      ? [node, ...nodes(node.props.children)]
      : [];
}
it.each([0, 1, 99, 100, 1234])(
  "renders %i documents inside the folder, with the exact accessible count",
  (count) => {
    const html = renderToStaticMarkup(
      <DocumentHeaderControls count={count} add={() => {}} manage={() => {}} />,
    );
    expect(html).toContain(`aria-label="Documents (${count})"`);
    expect(html).toContain(`>${count > 99 ? "99+" : count}</span>`);
    expect(html).not.toContain("MuiBadge");
    expect(html.indexOf('aria-label="Add document"')).toBeLessThan(
      html.indexOf('aria-label="Documents'),
    );
  },
);
it("uses the existing upload and manager callbacks", () => {
  const add = vi.fn(),
    manage = vi.fn();
  const tree = nodes(DocumentHeaderControls({ count: 2, add, manage }));
  tree.find((n) => n.props["aria-label"] === "Add document")!.props.onClick();
  tree.find((n) => n.props["aria-label"] === "Documents (2)")!.props.onClick();
  expect(add).toHaveBeenCalledOnce();
  expect(manage).toHaveBeenCalledOnce();
});
