import { getDisplayUnits, getUnitDigitWidth } from './engine.js';

function padSegments(value, length) {
  return String(value).padStart(length, '0').slice(-length).split('');
}

export class Odometer {
  constructor(root) {
    this.root = root;
  }

  render(parts, displayFormat = 'days') {
    const unitNames = getDisplayUnits(displayFormat);
    const visibleUnits = new Set(unitNames);
    this.root.dataset.unitCount = String(unitNames.length);

    this.root.querySelectorAll('[data-unit]').forEach((group) => {
      if (!visibleUnits.has(group.dataset.unit)) group.remove();
    });

    for (const name of unitNames) {
      const value = parts[name] ?? 0;
      const length = getUnitDigitWidth(value);
      let group = this.root.querySelector(`[data-unit="${name}"]`);
      if (!group) {
        group = document.createElement('div');
        group.className = 'odometer-unit';
        group.dataset.unit = name;
        const label = document.createElement('span');
        label.className = 'odometer-label';
        label.textContent = name;
        group.append(label);
        const digits = document.createElement('div');
        digits.className = 'odometer-digits';
        digits.dataset.digits = '';
        group.append(digits);
        this.root.append(group);
      }

      const digits = group.querySelector('[data-digits]');
      const segments = padSegments(value, length);
      if (digits.children.length !== length) {
        digits.replaceChildren();
        segments.forEach((segment) => {
          const column = document.createElement('span');
          column.className = 'odometer-digit';
          column.textContent = segment;
          digits.append(column);
        });
        continue;
      }

      Array.from(digits.children).forEach((column, index) => {
        if (column.textContent !== segments[index]) {
          column.classList.remove('odometer-change');
          void column.offsetWidth;
          column.textContent = segments[index];
          column.classList.add('odometer-change');
        }
      });
    }

    const renderedUnits = Array.from(
      this.root.querySelectorAll('[data-unit]'),
      (group) => group.dataset.unit,
    );
    if (renderedUnits.length !== unitNames.length
      || unitNames.some((name, index) => name !== renderedUnits[index])) {
      for (const name of unitNames) {
        this.root.append(this.root.querySelector(`[data-unit="${name}"]`));
      }
    }
  }
}
