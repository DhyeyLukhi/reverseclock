function padSegments(value, length) {
  return String(value).padStart(length, '0').slice(-length).split('');
}

export class Odometer {
  constructor(root) {
    this.root = root;
  }

  render(parts) {
    const units = [
      ['days', parts.days, 3],
      ['hours', parts.hours, 2],
      ['minutes', parts.minutes, 2],
      ['seconds', parts.seconds, 2],
    ];

    for (const [name, value, length] of units) {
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
        return;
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
  }
}
