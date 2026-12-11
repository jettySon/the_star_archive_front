const parts = {
  hour: { unit: '시', max: 23, step: 1 },
  minute: { unit: '분', max: 59, step: 5 },
};

const twoDigits = value => String(value).padStart(2, '0');

export function createBirthTimePicker(panel, input, onSelect) {
  panel.innerHTML = `
    <div class="picker-time-display">
      <label class="picker-time-part">
        <span>시</span>
        <input type="text" inputmode="numeric" maxlength="2" autocomplete="off"
               id="birth-time-hour" aria-label="출생 시" placeholder="–">
      </label>
      <span class="picker-time-separator" aria-hidden="true">:</span>
      <label class="picker-time-part">
        <span>분</span>
        <input type="text" inputmode="numeric" maxlength="2" autocomplete="off"
               id="birth-time-minute" aria-label="출생 분" placeholder="–">
      </label>
    </div>
    <p class="picker-time-grid-label" id="birth-time-choices-label"></p>
    <div class="picker-time-grid" id="birth-time-choices" role="group"
         aria-labelledby="birth-time-choices-label"></div>
    <p class="picker-time-error" id="birth-time-error" aria-live="polite" hidden></p>
    <button type="button" class="picker-time-confirm">시간 선택</button>
  `;

  const document = panel.ownerDocument;
  const fields = {
    hour: panel.querySelector('#birth-time-hour'),
    minute: panel.querySelector('#birth-time-minute'),
  };
  const grid = panel.querySelector('#birth-time-choices');
  const gridLabel = panel.querySelector('#birth-time-choices-label');
  const error = panel.querySelector('#birth-time-error');
  const confirm = panel.querySelector('.picker-time-confirm');
  let activePart;
  let choices = [];

  function read(part) {
    const text = fields[part].value;
    const number = Number(text);
    return /^[0-9]{1,2}$/.test(text) && number <= parts[part].max ? number : null;
  }

  function setTabStop(choice) {
    for (const button of choices) button.tabIndex = button === choice ? 0 : -1;
  }

  function focusChoice() {
    choices.find(button => button.tabIndex === 0)?.focus();
  }

  function sync() {
    const selected = read(activePart);
    for (const button of choices) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.value) === selected));
    }
    setTabStop(choices.find(button => button === document.activeElement)
      ?? choices.find(button => button.getAttribute('aria-pressed') === 'true') ?? choices[0]);

    const invalid = Object.keys(fields).filter(part => fields[part].value && read(part) === null);
    for (const [part, field] of Object.entries(fields)) {
      if (invalid.includes(part)) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
    }
    error.hidden = invalid.length === 0;
    error.textContent = invalid.map(part => {
      const { unit, max } = parts[part];
      return `${unit}는 0부터 ${max}까지 입력해 주세요.`;
    }).join(' ');
    confirm.disabled = read('hour') === null || read('minute') === null;
  }

  function show(part) {
    if (activePart !== part) {
      activePart = part;
      const { unit, max, step } = parts[part];
      grid.dataset.part = part;
      gridLabel.textContent = part === 'minute' ? '분 선택 · 1분 단위는 직접 입력' : '시 선택 · 24시간제';
      for (const [key, field] of Object.entries(fields)) {
        field.parentElement.classList.toggle('is-active', key === part);
      }
      choices = Array.from({ length: Math.floor(max / step) + 1 }, (_, index) => {
        const value = index * step;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'picker-choice';
        button.dataset.value = value;
        button.textContent = twoDigits(value);
        button.setAttribute('aria-label', `${value}${unit}`);
        return button;
      });
      grid.replaceChildren(...choices);
    }
    sync();
  }

  function chooseTime() {
    const hour = read('hour');
    const minute = read('minute');
    if (hour === null || minute === null) return;
    onSelect(`${twoDigits(hour)}:${twoDigits(minute)}`);
  }

  for (const [part, field] of Object.entries(fields)) {
    field.setAttribute('aria-controls', grid.id);
    field.setAttribute('aria-describedby', error.id);
    field.addEventListener('focus', () => show(part));
    field.addEventListener('input', () => {
      field.value = field.value.replace(/[^0-9]/g, '').slice(0, 2);
      show(part);
    });
    field.addEventListener('blur', () => {
      const value = read(part);
      if (value !== null) field.value = twoDigits(value);
    });
    field.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        focusChoice();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (part === 'hour' && read('hour') !== null) fields.minute.focus();
        else if (part === 'minute') chooseTime();
      }
    });
  }

  grid.addEventListener('click', event => {
    const choice = event.target.closest('[data-value]');
    if (!choice) return;
    fields[activePart].value = choice.textContent;
    if (activePart === 'hour') {
      show('minute');
      focusChoice();
    } else sync();
  });

  grid.addEventListener('keydown', event => {
    const index = choices.indexOf(event.target);
    if (index < 0) return;
    const movement = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6 };
    const delta = movement[event.key];
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1
      : delta === undefined ? null : Math.max(0, Math.min(index + delta, choices.length - 1));
    if (next === null) return;
    event.preventDefault();
    setTabStop(choices[next]);
    choices[next].focus();
  });
  confirm.addEventListener('click', chooseTime);

  return {
    open() {
      const [hour = '', minute = ''] = input.value.split(':');
      fields.hour.value = hour;
      fields.minute.value = minute;
      show('hour');
    },
    focus: focusChoice,
  };
}
