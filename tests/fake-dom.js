// A small stand-in for the browser, so tests/app.test.js can load app.js in Node.
// No npm packages. The element ids come from index.html itself, so if app.js asks for an
// id the real page does not have, getElementById returns null here too and the test fails.
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

const SELECT_IDS = ["amps", "month"];
const FORM_ID = "bill-form";
const AREA_SELECTOR = 'input[name="area"]';

export function installFakeDom() {
  // Every write to value/hidden/textContent, in order, so a test can check that the
  // result is shown before it is filled in.
  const log = [];
  const elements = new Map();
  const radios = [];

  function create(id, isSelect) {
    const el = {
      id,
      className: "",
      checked: false,
      name: "",
      attributes: {},
      listeners: {},
      parent: null,
      scrollCalls: [],
      _value: "",
      _hidden: false,
      _text: "",
      setAttribute(name, value) {
        this.attributes[name] = String(value);
      },
      getAttribute(name) {
        return Object.hasOwn(this.attributes, name) ? this.attributes[name] : null;
      },
      removeAttribute(name) {
        delete this.attributes[name];
      },
      addEventListener(type, handler) {
        (this.listeners[type] ??= []).push(handler);
      },
      scrollIntoView(options) {
        this.scrollCalls.push(options);
      },
    };

    Object.defineProperty(el, "value", {
      get() {
        return this._value;
      },
      set(value) {
        // A select refuses a value none of its options carries, just like a browser.
        if (this.options && !this.options.some((option) => option.value === String(value))) return;
        this._value = String(value);
        log.push({ id: this.id, prop: "value", value: this._value });
      },
    });

    Object.defineProperty(el, "hidden", {
      get() {
        return this._hidden;
      },
      set(value) {
        this._hidden = Boolean(value);
        log.push({ id: this.id, prop: "hidden", value: this._hidden });
      },
    });

    Object.defineProperty(el, "textContent", {
      get() {
        return this._text;
      },
      set(value) {
        this._text = String(value);
        log.push({ id: this.id, prop: "textContent", value: this._text });
      },
    });

    if (isSelect) {
      el.options = [];
      el.add = function add(option) {
        this.options.push(option);
      };
    }
    return el;
  }

  for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
    const id = match[1];
    elements.set(id, create(id, SELECT_IDS.includes(id)));
  }

  for (const match of html.matchAll(
    /<input\s+type="radio"\s+name="area"\s+value="([^"]+)"([^>]*)>/g,
  )) {
    const radio = create(`area-${match[1]}`, false);
    radio.name = "area";
    radio.value = match[1];
    radio.checked = /\bchecked\b/.test(match[2]);
    radios.push(radio);
  }

  // Only the controls inside <form> bubble to it.
  const form = elements.get(FORM_ID);
  const formHtml = html.match(/<form[\s\S]*?<\/form>/)[0];
  for (const match of formHtml.matchAll(/\bid="([^"]+)"/g)) {
    const el = elements.get(match[1]);
    if (el && el.id !== FORM_ID) el.parent = form;
  }
  for (const radio of radios) radio.parent = form;

  function dispatch(el, type, extra = {}) {
    const event = {
      type,
      target: el,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
      ...extra,
    };
    let node = el;
    while (node) {
      for (const handler of node.listeners[type] ?? []) handler(event);
      node = node.parent;
    }
    return event;
  }

  let reduceMotion = false;

  globalThis.document = {
    getElementById: (id) => elements.get(id) ?? null,
    querySelector(selector) {
      throw new Error(`fake-dom: querySelector("${selector}") is not supported`);
    },
    querySelectorAll(selector) {
      if (selector !== AREA_SELECTOR) {
        throw new Error(
          `fake-dom: querySelectorAll("${selector}") is not supported; add it to fake-dom.js`,
        );
      }
      return radios;
    },
  };

  globalThis.Option = function Option(label, value) {
    return { label, textContent: label, value: String(value), selected: false };
  };

  globalThis.matchMedia = (query) => ({
    matches: query.includes("prefers-reduced-motion") ? reduceMotion : false,
  });

  return {
    log,
    radios,
    form,
    get: (id) => elements.get(id) ?? null,
    dispatch,
    // Set a field without touching the keyboard, for setting up a case.
    set(id, value) {
      elements.get(id).value = value;
    },
    // Type into a field, as a user does: the value changes and "input" fires.
    type(id, value) {
      const el = elements.get(id);
      el.value = value;
      dispatch(el, "input");
    },
    // Pick an area radio. Radios in one group are mutually exclusive, as in a browser.
    choose(value) {
      for (const radio of radios) radio.checked = radio.value === value;
      dispatch(
        radios.find((radio) => radio.value === value),
        "change",
      );
    },
    uncheckAllAreas() {
      for (const radio of radios) radio.checked = false;
    },
    chooseMonth(month) {
      const select = elements.get("month");
      select.value = month;
      dispatch(select, "change");
    },
    submit() {
      return dispatch(form, "submit");
    },
    setReduceMotion(value) {
      reduceMotion = value;
    },
  };
}
