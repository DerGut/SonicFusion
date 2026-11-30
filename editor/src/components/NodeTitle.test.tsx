import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { DocNode } from "../model/document";
import { NodeTitle, splitName } from "./NodeTitle";

const node = (displayName?: string): DocNode => ({
  id: "sine_1",
  kind: "sine",
  params: { frequency_hz: 0.25 },
  position: { x: 0, y: 0 },
  ...(displayName === undefined ? {} : { displayName }),
});

const render = (displayName?: string, inProbe = false) =>
  renderToStaticMarkup(<NodeTitle node={node(displayName)} kind="sine" onRename={() => {}} inProbe={inProbe} />);

describe("splitName", () => {
  it("leaves short names whole", () => {
    for (const name of ["Bass", "Kick Rhythm", "Sixteen chars ok"]) expect(splitName(name)).toEqual([name, ""]);
  });

  it("keeps the end of long names, snapping to the start of the cut word", () => {
    expect(splitName("Slow filter modulation A")).toEqual(["Slow filter ", "modulation A"]);
    expect(splitName("Kick envelope with long tail")).toEqual(["Kick envelope with ", "long tail"]);
    expect(splitName("Slow filter modulation for the bass line")).toEqual(["Slow filter modulation for the ", "bass line"]);
  });

  it("keeps a fixed tail when no word starts near the end", () => {
    expect(splitName("Supercalifragilisticexpialidocious_filter")).toEqual(["Supercalifragilisticexpialidociou", "s_filter"]);
  });

  it("keeps names that differ only near the end distinguishable", () => {
    const a = splitName("Slow filter modulation for bass A")[1];
    const b = splitName("Slow filter modulation for bass B")[1];
    expect(a).not.toBe(b);
  });

  it("never splits a multi-unit character", () => {
    const [head, tail] = splitName("Pad with a sparkle 🎛️ on top ✨");
    expect(head + tail).toBe("Pad with a sparkle 🎛️ on top ✨");
    expect(tail).toBe("on top ✨");
  });
});

describe("NodeTitle", () => {
  it("stacks a named node's name over its ID and kind", () => {
    const html = render("Slow filter modulation A");
    expect(html).toContain('class="node-title-button sf-node-title sf-node-name"');
    expect(html).toContain('<span class="sf-node-meta" title="sine_1 · sine">sine_1 · sine</span>');
    expect(html).not.toContain("sf-node-kind");
    expect(html).toContain('title="Slow filter modulation A (sine_1) · double-click to rename"');
  });

  it("shows an unnamed node's ID with the kind beside it", () => {
    const html = render();
    expect(html).toContain(">sine_1</button>");
    expect(html).toContain('<span class="sf-node-kind">sine</span>');
    expect(html).not.toContain("sf-node-meta");
    expect(render("   ")).toContain('<span class="sf-node-kind">sine</span>');
  });

  it("keeps the probe title on one line with the full label", () => {
    const html = render("Slow filter modulation A", true);
    expect(html).toContain("Slow filter modulation A (sine_1) › out");
    expect(html).not.toContain("sf-node-meta");
  });
});
