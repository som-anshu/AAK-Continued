import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './settings.js';

export const PANEL_ID = 'aak-continued-settings';

const CSS = `
  :host { all: initial; }
  .box { position: fixed; top: 16px; right: 16px; width: 320px; z-index: 2147483647;
    background: #16181d; color: #e8e8ea; border: 1px solid #3a3f4b; border-radius: 10px;
    padding: 14px 16px; font: 13px/1.45 system-ui, sans-serif; box-shadow: 0 10px 30px rgba(0,0,0,.45); }
  h2 { margin: 0 0 2px; font-size: 15px; }
  .sub { color: #9aa1ae; font-size: 11px; margin-bottom: 12px; }
  label { display: flex; align-items: center; gap: 8px; padding: 4px 0; cursor: pointer; }
  input { accent-color: #4f8cff; }
  fieldset { border: 0; border-top: 1px solid #2b2f38; margin: 10px 0 0; padding: 8px 0 0; }
  legend { color: #9aa1ae; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; padding: 0 4px; }
  .actions { display: flex; gap: 8px; margin-top: 12px; }
  button { flex: 1; padding: 7px 10px; border-radius: 7px; border: 1px solid #3a3f4b;
    background: #23262e; color: #e8e8ea; font: inherit; cursor: pointer; }
  button.primary { background: #2f6fed; border-color: #2f6fed; }
  button:hover { filter: brightness(1.12); }
  .hint { color: #9aa1ae; font-size: 11px; margin-top: 10px; }
`;

function checkbox(document, labelText, checked, onChange) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener?.('change', () => onChange(input.checked));
  const text = document.createElement('span');
  text.textContent = labelText;
  label.appendChild(input);
  label.appendChild(text);
  return label;
}

function button(document, label, onClick, primary = false) {
  const element = document.createElement('button');
  element.textContent = label;
  if (primary) element.className = 'primary';
  element.addEventListener?.('click', onClick);
  return element;
}

/**
 * Open (or toggle) the settings panel. Uses a shadow root so the host page's
 * CSS cannot break it and its CSS cannot leak into the page.
 */
export function openSettings(env, { onSave } = {}) {
  const document = env?.document;
  if (!document?.createElement || !document.documentElement) return null;

  const existing = document.getElementById?.(PANEL_ID);
  if (existing) {
    existing.remove();
    return existing;
  }

  const draft = loadSettings(env);
  const host = document.createElement('div');
  host.id = PANEL_ID;
  const root = typeof host.attachShadow === 'function' ? host.attachShadow({ mode: 'open' }) : host;

  const style = document.createElement('style');
  style.textContent = CSS;
  root.appendChild(style);

  const box = document.createElement('div');
  box.className = 'box';
  root.appendChild(box);

  const title = document.createElement('h2');
  title.textContent = 'AAK-Continued';
  box.appendChild(title);

  const sub = document.createElement('div');
  sub.className = 'sub';
  sub.textContent = 'Optional compatibility script';
  box.appendChild(sub);

  box.appendChild(checkbox(document, 'Enabled', draft.enabled, (value) => { draft.enabled = value; }));

  const handlers = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = 'Handlers';
  handlers.appendChild(legend);
  const handlerLabels = {
    overlay: 'Overlays and scroll lock',
    popup: 'Popups and banners',
    video: 'Video player warnings',
    bait: 'Bait-element neutralization (experimental)',
  };
  for (const [id, label] of Object.entries(handlerLabels)) {
    handlers.appendChild(
      checkbox(document, label, draft.handlers[id] !== false, (value) => { draft.handlers[id] = value; }),
    );
  }
  box.appendChild(handlers);

  box.appendChild(checkbox(document, 'Debug logging', draft.debug, (value) => { draft.debug = value; }));

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.appendChild(button(document, 'Save', () => {
    draft.debug = Boolean(draft.debug);
    saveSettings(env, draft);
    onSave?.(draft);
    host.remove();
  }, true));
  actions.appendChild(button(document, 'Reset', () => {
    saveSettings(env, { ...DEFAULT_SETTINGS, handlers: { ...DEFAULT_SETTINGS.handlers } });
    onSave?.(DEFAULT_SETTINGS);
    host.remove();
  }));
  actions.appendChild(button(document, 'Close', () => host.remove()));
  box.appendChild(actions);

  const hint = document.createElement('div');
  hint.className = 'hint';
  hint.textContent = 'Shortcut: Alt+Shift+A. Disable globally with the kill switch documented in the README.';
  box.appendChild(hint);

  document.documentElement.appendChild(host);
  return host;
}
