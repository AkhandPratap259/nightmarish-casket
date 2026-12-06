import React from 'react';
import { Link } from 'react-router-dom';
// Plain tool card. Clicking the title morphs into the detail page via the
// shared-element transition (D8); plain navigation is the fallback.
export default function ToolCard({ tool, onAddToTray }) {
  return (
    <article className="tool-card" aria-label={tool.name}>
      <div className="tool-glyph" style={{ viewTransitionName: `tool-glyph-${tool._id}` }} aria-hidden="true">{tool.category.slice(0, 1)}</div>
      <h3 style={{ viewTransitionName: `tool-title-${tool._id}` }}><Link to={`/tools/${tool._id}`}>{tool.name}</Link></h3>
      <p className="tool-cat">{tool.category} · {tool.condition} · ₹{tool.deposit} deposit</p>
      <p className="tool-desc">{tool.description}</p>
      <div className="tool-foot">
        <span className={`status ${tool.status}`}>{tool.status}</span>
        <span className="borrows">{tool.borrowCount} borrow{tool.borrowCount === 1 ? '' : 's'}</span>
        <button type="button" className="btn small" onClick={() => onAddToTray?.(tool)} disabled={tool.status !== 'available'}>Add to tray</button>
      </div>
    </article>
  );
}
