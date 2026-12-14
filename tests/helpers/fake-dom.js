import { matchesSelector } from '../../src/compatibility/selector.js';

export class FakeElement {
  constructor({ tag = 'div', id = '', classes = [], attrs = {}, text = '', style = {} } = {}) {
    this.tag = tag;
    this.tagName = tag.toUpperCase();
    this.id = id;
    this.classes = [...classes];
    this.attrs = { ...attrs };
    this.textContent = text;
    this.style = { ...style };
    this.children = [];
    this.parentNode = null;
    this.removed = false;
  }

  get className() {
    return this.classes.join(' ');
  }

  get offsetHeight() {
    const value = parseInt(this.style.height ?? this.style.minHeight ?? '0', 10);
    return Number.isFinite(value) ? value : 0;
  }

  get offsetWidth() {
    const value = parseInt(this.style.width ?? this.style.minWidth ?? '0', 10);
    return Number.isFinite(value) ? value : 0;
  }

  getAttribute(name) {
    if (name === 'class') return this.className;
    if (name === 'id') return this.id;
    return this.attrs[name] ?? null;
  }

  setAttribute(name, value) {
    this.attrs[name] = String(value);
  }

  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    this.children = this.children.filter((entry) => entry !== child);
    child.parentNode = null;
    return child;
  }

  remove() {
    this.parentNode?.removeChild(this);
    this.removed = true;
  }

  matches(selector) {
    return matchesSelector(
      { tag: this.tag, id: this.id, class: this.classes, attrs: this.attrs },
      selector,
    ) === true;
  }
}

export class FakeDocument {
  constructor() {
    this.documentElement = new FakeElement({ tag: 'html' });
    this.body = new FakeElement({ tag: 'body' });
    this.documentElement.appendChild(this.body);
    this.all = [this.documentElement, this.body];
  }

  register(element) {
    this.all.push(element);
    let parent = element.parentNode;
    while (parent) {
      if (!this.all.includes(parent)) this.all.push(parent);
      parent = parent.parentNode;
    }
    return element;
  }

  createElement(tag) {
    return new FakeElement({ tag });
  }

  querySelectorAll(selector) {
    return this.all.filter((element) => !element.removed && element.matches(selector));
  }

  getElementById(id) {
    return this.all.find((element) => element.id === id && !element.removed) ?? null;
  }
}

/** Build a flat page: every spec becomes a child of <body>. */
export function buildDocument(specs) {
  const document = new FakeDocument();
  for (const spec of specs) {
    const element = new FakeElement(spec);
    document.body.appendChild(element);
    document.register(element);
  }
  return document;
}

export function fakeEnv(document, { hostname = 'example.test', search = '', storage = {}, getComputedStyle } = {}) {
  return {
    document,
    location: { hostname, search },
    window: {
      localStorage: {
        getItem: (key) => storage[key] ?? null,
        setItem: (key, value) => {
          storage[key] = String(value);
        },
      },
      getComputedStyle,
    },
  };
}
