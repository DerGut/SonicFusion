import { useRef, useState } from "react";

import { type DocNode, nodeLabel } from "../model/document";

/**
 * Names up to this length are never split. Longer ones keep at least `TAIL`
 * end characters, extended back to the start of the word they cut into when
 * that word begins within `WORD_TAIL` characters of the end.
 */
const SPLIT_FROM = 16;
const TAIL = 8;
const WORD_TAIL = 12;

/**
 * Split a long name so it truncates in the middle: the head gets the ellipsis
 * and the tail stays visible, so names that differ only near the end remain
 * distinguishable.
 */
export function splitName(name: string): [head: string, tail: string] {
  const characters = Array.from(name);
  if (characters.length <= SPLIT_FROM) return [name, ""];
  let start = characters.length - TAIL;
  for (let back = start; back >= characters.length - WORD_TAIL; back--) {
    if (/\s/.test(characters[back - 1])) {
      start = back;
      break;
    }
  }
  return [characters.slice(0, start).join(""), characters.slice(start).join("")];
}

/**
 * The node's title. On the canvas a named node uses the full header width on
 * two lines: the name, then its ID and kind. An unnamed node shows its ID with
 * the kind beside it. The header keeps its fixed height either way, because
 * port positions depend on it.
 */
export function NodeTitle({ node, kind, onRename, inProbe = false }: {
  node: DocNode;
  /** The node's DSL call name, shown on the canvas. */
  kind?: string;
  onRename: (id: string, name: string) => void;
  inProbe?: boolean;
}) {
  const [renaming, setRenaming] = useState(false);
  const restoreFocus = useRef(false);
  const name = node.displayName?.trim();
  const label = nodeLabel(node);
  const titleClass = inProbe ? "probe-title" : `sf-node-title${name ? "" : " sf-node-id"}`;

  const kindLabel = !inProbe && kind ? <span className="sf-node-kind">{kind}</span> : null;

  return (
    renaming ? (<>
      <input className={inProbe ? "probe-title-input" : "sf-node-title sf-node-title-input nodrag"}
        autoFocus aria-label={`Display name for ${node.id}`} defaultValue={name ?? ""} placeholder={node.id}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={(event) => {
          if (!restoreFocus.current) onRename(node.id, event.currentTarget.value);
          setRenaming(false);
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter" || event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            restoreFocus.current = true;
            if (event.key === "Enter") onRename(node.id, event.currentTarget.value);
            setRenaming(false);
          }
        }} />
      {!name && kindLabel}
    </>) : (
      <>
        <button type="button" className={`node-title-button ${titleClass}${!inProbe && name ? " sf-node-name" : ""}`}
          title={`${label} · ${inProbe ? "click" : "double-click"} to rename`} aria-label={`Rename node ${label}`}
          onClick={(event) => {
            // Native keyboard activation has no click count. Pointer clicks
            // on the canvas title retain the usual node selection and drag.
            if (inProbe || event.detail === 0) setRenaming(true);
          }}
          onDoubleClick={inProbe ? undefined : () => setRenaming(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") event.stopPropagation();
          }}
          ref={(button) => {
            if (button && restoreFocus.current) {
              restoreFocus.current = false;
              button.focus();
            }
          }}>
          {inProbe ? `${label} › out` : name ? <SplitName name={name} /> : node.id}
        </button>
        {!inProbe && name ? (
          <span className="sf-node-meta" title={`${node.id}${kind ? ` · ${kind}` : ""}`}>{node.id}{kind && ` · ${kind}`}</span>
        ) : kindLabel}
      </>
    )
  );
}

function SplitName({ name }: { name: string }) {
  const [head, tail] = splitName(name);
  return (
    <>
      <span className="sf-node-name-head">{head}</span>
      {tail && <span className="sf-node-name-tail">{tail}</span>}
    </>
  );
}
