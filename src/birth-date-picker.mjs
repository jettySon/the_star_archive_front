const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
const millisecondsPerDay = 86_400_000;

function dayAsDate(value) {
  return new Date(`${value}T00:00:00Z`);
}

function dayAsValue(date) {
  return date.toISOString().slice(0, 10);
}

function dateInMonth(year, month, day = 1) {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay)));
}

export function createBirthDatePicker(panel, input, onSelect) {
  const document = panel.ownerDocument;
  let earliest;
  let latest;
  let cursor;
  let view = 'day';
  let decade;

  function element(tag, className, text = '') {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(className, text, onClick) {
    const control = element('button', className, text);
    control.type = 'button';
    control.addEventListener('click', onClick);
    return control;
  }

  function setCursor(date) {
    const value = dayAsValue(date);
    cursor = value < earliest ? dayAsDate(earliest) : value > latest ? dayAsDate(latest) : date;
  }

  function availableMonth(year, month) {
    return dayAsValue(dateInMonth(year, month)) <= latest
      && dayAsValue(dateInMonth(year, month, 31)) >= earliest;
  }

  function focus() {
    panel.querySelector('.picker-day[tabindex="0"], .picker-choice[aria-pressed="true"]')?.focus();
    if (!panel.contains(document.activeElement)) panel.querySelector('button:not(:disabled)')?.focus();
  }

  function show(nextView) {
    view = nextView;
    if (view === 'year') decade = Math.floor(cursor.getUTCFullYear() / 10) * 10;
    render();
    focus();
  }

  function chooseYear(year) {
    setCursor(dateInMonth(year, cursor.getUTCMonth(), cursor.getUTCDate()));
    show('month');
  }

  function header(year, month) {
    const head = element('div', 'picker-calendar-head');
    const period = element('div', 'picker-calendar-period');
    const unit = { day: '달', month: '해', year: '10년' }[view];
    const lowerYear = dayAsDate(earliest).getUTCFullYear();
    const upperYear = dayAsDate(latest).getUTCFullYear();
    const navigate = direction => {
      const previous = direction < 0;
      const name = previous ? 'previous' : 'next';
      const control = button('picker-nav', previous ? '‹' : '›', () => {
        if (view === 'year') decade += direction * 10;
        else if (view === 'month') setCursor(dateInMonth(year + direction, month, cursor.getUTCDate()));
        else setCursor(dateInMonth(year, month + direction, cursor.getUTCDate()));
        render();
        const replacement = panel.querySelector(`.picker-nav[data-direction="${name}"]:not(:disabled)`);
        if (replacement) replacement.focus({ preventScroll: true });
        else focus();
      });
      control.setAttribute('aria-label', `${previous ? '이전' : '다음'} ${unit}`);
      control.dataset.direction = name;
      if (view === 'year') control.disabled = previous ? decade <= lowerYear : decade + 10 > upperYear;
      else if (view === 'month') control.disabled = year + direction < lowerYear || year + direction > upperYear;
      else control.disabled = !availableMonth(year, month + direction);
      return control;
    };

    if (view === 'year') {
      const first = Math.max(decade, lowerYear);
      const last = Math.min(decade + 9, upperYear);
      const back = button('picker-period-trigger', `${first}–${last}년`, () => show('day'));
      back.setAttribute('aria-label', '달력으로 돌아가기');
      period.append(back);
    } else {
      const years = button('picker-period-trigger', `${year}년`, () => show('year'));
      years.dataset.period = 'year';
      years.setAttribute('aria-label', `연도 선택, ${year}년`);
      const months = button('picker-period-trigger', `${month + 1}월`, () => show(view === 'month' ? 'day' : 'month'));
      months.dataset.period = 'month';
      months.setAttribute('aria-label', view === 'month' ? '달력으로 돌아가기' : `월 선택, ${month + 1}월`);
      period.append(years, months);
    }
    head.append(navigate(-1), period, navigate(1));
    return head;
  }

  function calendarDays(year, month) {
    const labels = element('div', 'picker-weekdays');
    labels.setAttribute('aria-hidden', 'true');
    for (const name of weekdays) labels.append(element('span', 'picker-weekday', name));

    const grid = element('div', 'picker-day-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', `${year}년 ${month + 1}월 날짜`);
    const firstWeekday = dateInMonth(year, month).getUTCDay();
    for (let blank = 0; blank < firstWeekday; blank++) {
      const spacer = element('span', 'picker-day-spacer');
      spacer.setAttribute('aria-hidden', 'true');
      grid.append(spacer);
    }

    const current = dayAsValue(cursor);
    const lastDay = dateInMonth(year, month, 31).getUTCDate();
    for (let day = 1; day <= lastDay; day++) {
      const date = dateInMonth(year, month, day);
      const value = dayAsValue(date);
      const control = button('picker-day', String(day), () => {
        if (value >= (input.min || earliest) && value <= (input.max || latest)) onSelect(value);
      });
      control.dataset.date = value;
      control.dataset.weekday = String(date.getUTCDay());
      control.disabled = value < earliest || value > latest;
      control.tabIndex = current === value ? 0 : -1;
      control.setAttribute('aria-label', `${year}년 ${month + 1}월 ${day}일`);
      control.setAttribute('aria-pressed', String(value === input.value));
      if (value === latest) control.setAttribute('aria-current', 'date');
      grid.append(control);
    }
    grid.addEventListener('keydown', moveDayFocus);
    return [labels, grid];
  }

  function moveDayFocus(event) {
    const target = event.target.closest('.picker-day[data-date]');
    if (!target) return;
    const date = dayAsDate(target.dataset.date);
    const direction = {
      ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
      Home: -date.getUTCDay(), End: 6 - date.getUTCDay(),
    }[event.key];
    if (direction !== undefined) {
      setCursor(new Date(date.getTime() + direction * millisecondsPerDay));
    } else if (event.key === 'PageUp' || event.key === 'PageDown') {
      const months = (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1);
      setCursor(dateInMonth(date.getUTCFullYear(), date.getUTCMonth() + months, date.getUTCDate()));
    } else {
      return;
    }
    event.preventDefault();
    render();
    focus();
  }

  function calendarChoices(year, month) {
    const grid = element('div', 'picker-choice-grid');
    grid.dataset.view = view;
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', view === 'year' ? '출생 연도' : '출생 월');
    if (view === 'year') {
      const lower = Math.max(decade, dayAsDate(earliest).getUTCFullYear());
      const upper = Math.min(decade + 9, dayAsDate(latest).getUTCFullYear());
      for (let value = lower; value <= upper; value++) {
        const control = button('picker-choice', `${value}년`, () => chooseYear(value));
        control.dataset.value = String(value);
        control.setAttribute('aria-pressed', String(value === year));
        grid.append(control);
      }
    } else {
      for (let value = 0; value < 12; value++) {
        const control = button('picker-choice', `${value + 1}월`, () => {
          setCursor(dateInMonth(year, value, cursor.getUTCDate()));
          show('day');
        });
        control.dataset.value = String(value + 1);
        control.disabled = !availableMonth(year, value);
        control.setAttribute('aria-pressed', String(value === month));
        grid.append(control);
      }
    }
    return grid;
  }

  function directYear() {
    const row = element('div', 'picker-year-jump');
    const field = element('input', 'picker-year-input');
    field.inputMode = 'numeric';
    field.maxLength = 4;
    field.autocomplete = 'off';
    field.placeholder = '연도 직접 입력';
    field.setAttribute('aria-label', '연도 직접 입력');
    const jump = () => {
      const year = Number(field.value);
      if (!/^\d{4}$/.test(field.value) || year < dayAsDate(earliest).getUTCFullYear() || year > dayAsDate(latest).getUTCFullYear()) {
        field.setAttribute('aria-invalid', 'true');
        field.focus();
        return;
      }
      chooseYear(year);
    };
    field.addEventListener('input', () => field.removeAttribute('aria-invalid'));
    field.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      jump();
    });
    row.append(field, button('picker-year-go', '이동', jump));
    return row;
  }

  function render() {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth();
    const contents = [header(year, month)];
    if (view === 'day') contents.push(...calendarDays(year, month));
    else contents.push(calendarChoices(year, month));
    if (view === 'year') contents.push(directYear());
    panel.replaceChildren(...contents);
  }

  return {
    open() {
      earliest = input.min || '1900-01-01';
      latest = input.max || dayAsValue(new Date());
      setCursor(dayAsDate(input.value || latest));
      view = 'day';
      render();
    },
    focus,
  };
}
