import { afterEach, describe, expect, it, vi } from 'vitest';
import { Odometer } from '../src/clock/odometer.js';

class FakeElement {
  constructor() {
    this.children = [];
    this.dataset = {};
    this.classList = {
      values: new Set(),
      add: (name) => this.classList.values.add(name),
      remove: (name) => this.classList.values.delete(name),
      contains: (name) => this.classList.values.has(name),
    };
    this.appendCount = 0;
    this.parentElement = null;
    this.textContent = '';
  }

  append(child) {
    if (child.parentElement) {
      const siblings = child.parentElement.children;
      siblings.splice(siblings.indexOf(child), 1);
    }
    this.children.push(child);
    child.parentElement = this;
    this.appendCount += 1;
  }

  replaceChildren(...children) {
    for (const child of this.children) child.parentElement = null;
    this.children = [];
    for (const child of children) this.append(child);
  }

  remove() {
    if (!this.parentElement) return;
    const siblings = this.parentElement.children;
    siblings.splice(siblings.indexOf(this), 1);
    this.parentElement = null;
  }

  querySelector(selector) {
    if (selector === '[data-digits]') {
      return this.children.find((child) => child.dataset.digits !== undefined) ?? null;
    }
    const unitName = selector.match(/^\[data-unit="(.+)"\]$/)?.[1];
    return this.children.find((child) => child.dataset.unit === unitName) ?? null;
  }

  querySelectorAll(selector) {
    return selector === '[data-unit]'
      ? this.children.filter((child) => child.dataset.unit !== undefined)
      : [];
  }

  get offsetWidth() {
    return 0;
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('odometer', () => {
  it('keeps groups in place during updates and reorders them only when units change', () => {
    vi.stubGlobal('document', { createElement: () => new FakeElement() });
    const root = new FakeElement();
    const odometer = new Odometer(root);
    const days = { days: 1, hours: 0, minutes: 0, seconds: 10 };

    odometer.render(days);
    const originalOrder = root.children.slice();
    const secondsDigit = root.querySelector('[data-unit="seconds"]')
      .querySelector('[data-digits]').children[1];
    const appendCount = root.appendCount;

    odometer.render({ ...days, seconds: 9 });

    expect(root.children).toEqual(originalOrder);
    expect(root.appendCount).toBe(appendCount);
    expect(secondsDigit.textContent).toBe('9');
    expect(secondsDigit.classList.contains('odometer-change')).toBe(true);

    odometer.render(
      { years: 1, months: 0, days: 1, hours: 0, minutes: 0, seconds: 8 },
      'years',
    );
    expect(root.children.map((group) => group.dataset.unit)).toEqual([
      'years', 'months', 'days', 'hours', 'minutes', 'seconds',
    ]);
    const orderedAppendCount = root.appendCount;

    odometer.render(
      { years: 1, months: 0, days: 1, hours: 0, minutes: 0, seconds: 7 },
      'years',
    );
    expect(root.appendCount).toBe(orderedAppendCount);
  });
});
