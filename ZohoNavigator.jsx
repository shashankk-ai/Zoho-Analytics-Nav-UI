/**
 * ZohoNavigator.jsx
 *
 * Props:
 *   treeData {object}  — parsed tree.json (required)
 *
 * Peer dependencies (loaded before this file):
 *   React (18+), ReactDOM, styles.css, analytics.js
 *
 * State: React.useState only. No external state library.
 * All URLs and labels come exclusively from treeData (tree.json).
 */

/* ── Destructure React globals (CDN or import both work) ── */
const { useState, useEffect, useRef, useCallback } = React;

/* ══════════════════════════════════════════════════════════
   Sub-components
   ══════════════════════════════════════════════════════════ */

/* ── Header ─────────────────────────────────────────────── */
function Header() {
  return (
    <header className="zan-header" role="banner">
      <div className="zan-header-logo" aria-hidden="true">ZA</div>
      <div className="zan-header-text">
        <div className="zan-header-title">Zoho Analytics Navigator</div>
        <div className="zan-header-sub">SCM Dashboard · Scimplify</div>
      </div>
      <div className="zan-header-dot" title="Online" aria-hidden="true" />
    </header>
  );
}

/* ── Bot message bubble ─────────────────────────────────── */
function BotMessage({ text, animate }) {
  return (
    <div className={`zan-row zan-row--bot${animate ? ' zan-animate' : ''}`}>
      <div className="zan-avatar" aria-hidden="true">ZA</div>
      <div className="zan-bubble--bot">{text}</div>
    </div>
  );
}

/* ── User selection bubble ──────────────────────────────── */
function UserMessage({ label }) {
  return (
    <div className="zan-row zan-row--user">
      <div className="zan-bubble--user" aria-label={`You selected: ${label}`}>
        {label}
      </div>
    </div>
  );
}

/* ── Menu option list ───────────────────────────────────── */
function Menu({ options, onSelect, animate }) {
  return (
    <div
      className={`zan-menu${animate ? ' zan-animate-group' : ''}`}
      role="list"
      aria-label="Navigation options"
    >
      {options.map((opt) => (
        <MenuButton key={opt.next} option={opt} onSelect={onSelect} />
      ))}
    </div>
  );
}

function MenuButton({ option, onSelect }) {
  const handleKey = useCallback(
    (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(option);
      }
    },
    [option, onSelect]
  );

  return (
    <button
      className="zan-menu-btn"
      role="listitem"
      onClick={() => onSelect(option)}
      onKeyDown={handleKey}
      aria-label={`${option.label}${option.sub ? ': ' + option.sub : ''}`}
    >
      <span
        className="zan-code-icon"
        style={{ background: option.icon }}
        aria-hidden="true"
      >
        {option.code}
      </span>
      <span className="zan-menu-label">
        <span className="zan-menu-label-main">{option.label}</span>
        {option.sub && (
          <span className="zan-menu-label-sub">{option.sub}</span>
        )}
      </span>
      <span className="zan-menu-chevron" aria-hidden="true">›</span>
    </button>
  );
}

/* ── Leaf redirect card ─────────────────────────────────── */
function LeafCard({ node, animate }) {
  return (
    <div className={`zan-row zan-row--bot${animate ? ' zan-animate' : ''}`}>
      <div className="zan-avatar" aria-hidden="true">ZA</div>
      <div
        className="zan-leaf-card"
        role="region"
        aria-label={`Report: ${node.link}`}
      >
        <div className="zan-leaf-eyebrow" aria-hidden="true">Report Found</div>
        <a
          className="zan-leaf-link"
          href={node.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open "${node.link}" in Zoho Analytics (opens in new tab)`}
        >
          {node.link}
          <span className="zan-leaf-link-icon" aria-hidden="true">↗</span>
        </a>
        <div className="zan-leaf-hint">Opens in a new tab · analytics.zoho.in</div>
        {node.tags && node.tags.length > 0 && (
          <div className="zan-tags" role="list" aria-label="Report tags">
            {node.tags.map((tag) => (
              <span key={tag} className="zan-tag" role="listitem">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Footer: Back + Start Over ──────────────────────────── */
function Footer({ isRoot, isLeaf, onBack, onStartOver }) {
  if (isRoot) return null;

  return (
    <footer className="zan-footer">
      <button
        className="zan-footer-btn zan-btn-back"
        onClick={onBack}
        aria-label="Go back to the previous menu"
      >
        ← Back
      </button>
      {isLeaf && (
        <button
          className="zan-footer-btn zan-btn-over"
          onClick={onStartOver}
          aria-label="Start over from the beginning"
        >
          ↺ Start Over
        </button>
      )}
    </footer>
  );
}

/* ══════════════════════════════════════════════════════════
   Main Component
   ══════════════════════════════════════════════════════════ */

function ZohoNavigator({ treeData }) {
  /**
   * Navigation state model
   * ─────────────────────
   * path[]       — ordered list of node IDs visited, starting with 'root'
   *                e.g. ['root', 'po', 'po_counts']
   *
   * selections[] — one entry per step the user took (always path.length - 1)
   *                each: { label, code, icon }
   *
   * The message list is derived from path + selections on every render.
   * Back  → pop last from both arrays
   * Start Over → reset to (['root'], [])
   */
  const [path, setPath] = useState(['root']);
  const [selections, setSelections] = useState([]);
  const bodyRef = useRef(null);

  /* Auto-scroll chat to bottom whenever path changes */
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    // Small delay lets the new DOM paint before scrolling
    const id = setTimeout(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }, 50);
    return () => clearTimeout(id);
  }, [path]);

  /* Derived values */
  const currentNodeId = path[path.length - 1];
  const currentNode   = treeData[currentNodeId] || {};
  const isLeaf        = Boolean(currentNode.url);
  const isRoot        = path.length === 1;

  /* ── Handlers ─────────────────────────────────────────── */
  const handleSelect = useCallback(
    (option) => {
      const nextNodeId = option.next;
      const nextNode   = treeData[nextNodeId] || {};

      /* Analytics */
      const za = window.ZohoAnalytics;
      if (za) {
        za.nodeSelected({
          nodeId: nextNodeId,
          label:  option.label,
          depth:  path.length,
          code:   option.code,
        });
        if (nextNode.url) {
          za.leafOpened({
            nodeId: nextNodeId,
            label:  nextNode.link,
            url:    nextNode.url,
            tags:   nextNode.tags,
          });
        }
      }

      setSelections((prev) => [
        ...prev,
        { label: option.label, code: option.code, icon: option.icon },
      ]);
      setPath((prev) => [...prev, nextNodeId]);
    },
    [path, treeData]
  );

  const handleBack = useCallback(() => {
    if (isRoot) return;
    const za = window.ZohoAnalytics;
    if (za) za.backClicked({ fromNodeId: currentNodeId, depth: path.length - 1 });
    setPath((prev) => prev.slice(0, -1));
    setSelections((prev) => prev.slice(0, -1));
  }, [isRoot, currentNodeId, path.length]);

  const handleStartOver = useCallback(() => {
    const za = window.ZohoAnalytics;
    if (za) za.startOver();
    setPath(['root']);
    setSelections([]);
  }, []);

  /* ── Derive message list from path + selections ───────── */
  const messages = [];

  for (let i = 0; i < path.length; i++) {
    const nodeId     = path[i];
    const node       = treeData[nodeId];
    if (!node) continue;

    const isLastNode = i === path.length - 1;

    /* Bot message — animate only the freshly arrived one */
    messages.push({
      type:    'bot',
      text:    node.bot,
      key:     `bot-${nodeId}-${i}`,
      animate: isLastNode,
    });

    if (!isLastNode) {
      /* Frozen user selection between two bot turns */
      const sel = selections[i];
      if (sel) {
        messages.push({
          type:  'user',
          label: sel.label,
          key:   `user-sel-${i}`,
        });
      }
    } else {
      /* Current (last) node — show its leaf or menu */
      if (node.url) {
        messages.push({
          type:    'leaf',
          node,
          key:     `leaf-${nodeId}`,
          animate: true,
        });
      } else if (node.options) {
        messages.push({
          type:    'menu',
          options: node.options,
          key:     `menu-${nodeId}`,
          animate: true,
        });
      }
    }
  }

  /* ── Render ───────────────────────────────────────────── */
  return (
    <div
      className="zan-widget"
      role="region"
      aria-label="Zoho Analytics Navigator"
    >
      <Header />

      <div
        className="zan-body"
        ref={bodyRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Conversation"
      >
        {messages.map((msg) => {
          switch (msg.type) {
            case 'bot':
              return (
                <BotMessage
                  key={msg.key}
                  text={msg.text}
                  animate={msg.animate}
                />
              );
            case 'user':
              return <UserMessage key={msg.key} label={msg.label} />;
            case 'menu':
              return (
                <Menu
                  key={msg.key}
                  options={msg.options}
                  onSelect={handleSelect}
                  animate={msg.animate}
                />
              );
            case 'leaf':
              return (
                <LeafCard
                  key={msg.key}
                  node={msg.node}
                  animate={msg.animate}
                />
              );
            default:
              return null;
          }
        })}
      </div>

      <Footer
        isRoot={isRoot}
        isLeaf={isLeaf}
        onBack={handleBack}
        onStartOver={handleStartOver}
      />
    </div>
  );
}

/* Expose globally so index.html's bootstrap script can reference it
   regardless of how Babel standalone scopes the eval context.       */
if (typeof window !== 'undefined') {
  window.ZohoNavigator = ZohoNavigator;
}
