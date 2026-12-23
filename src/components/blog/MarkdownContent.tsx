import Link from "next/link";
import type { CSSProperties } from "react";
import { calloutLabels, conclusionId, conclusionLabel, type Block, type Inline, type MarkdownDocument } from "@/lib/blog/markdown";
import styles from "./blog.module.css";

// Typed AST -> React elements. Text is always rendered as escaped children;
// this renderer never injects raw HTML.
function InlineNodes({ nodes }: { nodes: readonly Inline[] }) {
  return <>{nodes.map((node, index) => {
    switch (node.type) {
      case "text": return node.value;
      case "strong": return <strong key={index}>{node.value}</strong>;
      case "em": return <em key={index}>{node.value}</em>;
      case "code": return <code key={index} className={styles.inlineCode}>{node.value}</code>;
      case "link": return node.external
        ? <a key={index} href={node.href} rel="noopener noreferrer">{node.text}</a>
        : <Link key={index} href={node.href}>{node.text}</Link>;
    }
  })}</>;
}

function Paragraphs({ paragraphs }: { paragraphs: readonly Inline[][] }) {
  return <>{paragraphs.map((paragraph, index) => <p key={index}><InlineNodes nodes={paragraph} /></p>)}</>;
}

function inlineText(nodes: readonly Inline[]): string {
  return nodes.map(node => node.type === "link" ? node.text : node.value).join("").trim();
}

// Accessible name of each table: the nearest preceding h2/h3, or "Tabla <n>" when there is none.
// A second table under the same heading gets a numeric suffix so no two names are equal.
function tableLabels(blocks: readonly Block[]): Map<number, string> {
  const labels = new Map<number, string>();
  const used = new Map<string, number>();
  let heading = "";
  let tables = 0;
  blocks.forEach((block, index) => {
    if (block.type === "heading") heading = inlineText(block.content);
    if (block.type !== "table") return;
    tables += 1;
    const base = heading ? `Tabla: ${heading}` : `Tabla ${tables}`;
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    labels.set(index, count === 1 ? base : `${base} (${count})`);
  });
  return labels;
}

function MarkdownBlock({ block, tableLabel }: { block: Block; tableLabel?: string }) {
  switch (block.type) {
    case "heading": return block.level === 2
      ? <h2 id={block.id}><InlineNodes nodes={block.content} /></h2>
      : <h3><InlineNodes nodes={block.content} /></h3>;
    case "paragraph": return <p><InlineNodes nodes={block.content} /></p>;
    case "list": {
      const items = block.items.map((item, index) => <li key={index}><InlineNodes nodes={item} /></li>);
      return block.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case "code": return <figure className={styles.codeBlock}>
      <figcaption>{block.label ?? "código"}</figcaption>
      <pre tabIndex={0}><code>{block.value}</code></pre>
    </figure>;
    case "callout": return <aside className={styles.callout} aria-label={calloutLabels[block.kind]}>
      <p className={styles.calloutLabel}>{calloutLabels[block.kind]}</p>
      <Paragraphs paragraphs={block.paragraphs} />
    </aside>;
    case "conclusion": return <section id={conclusionId} className={styles.conclusion} aria-labelledby={`${conclusionId}-title`}>
      <h2 id={`${conclusionId}-title`}>{conclusionLabel}</h2>
      <Paragraphs paragraphs={block.paragraphs} />
    </section>;
    case "table": return <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={tableLabel ?? "Tabla"} style={{ "--table-columns": block.header.length } as CSSProperties}>
      <table>
        <thead><tr>{block.header.map((cell, index) => <th key={index} scope="col"><InlineNodes nodes={cell} /></th>)}</tr></thead>
        <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, index) => <td key={index}><InlineNodes nodes={cell} /></td>)}</tr>)}</tbody>
      </table>
    </div>;
  }
}

export function MarkdownContent({ document }: { document: MarkdownDocument }) {
  const labels = tableLabels(document.blocks);
  return <div className={styles.prose}>{document.blocks.map((block, index) => <MarkdownBlock key={index} block={block} tableLabel={labels.get(index)} />)}</div>;
}
