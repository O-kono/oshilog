const STORAGE_EVENTS = "oshilog-events";
const STORAGE_OSHIS = "oshilog-oshis";

const defaultOshis = [
  { id: "purple", name: "推しA" },
  { id: "pink", name: "推しB" },
  { id: "blue", name: "推しC" }
];

const defaultEvents = [
  { id: createId(), date: "2026-10-01", title: "雑誌発売", time: "10:00", place: "書店", color: "purple", amount: 1200, memo: "" },
  { id: createId(), date: "2026-10-05", title: "ラジオ出演", time: "20:00", place: "ラジオ番組", color: "pink", amount: 0, memo: "" },
  { id: createId(), date: "2026-10-09", title: "グッズ発売", time: "12:00", place: "オンラインショップ", color: "blue", amount: 3500, memo: "" }
];

const monthTitle = document.getElementById("monthTitle");
const calendarDays = document.getElementById("calendarDays");
const selectedDateTitle = document.getElementById("selectedDateTitle");
const selectedSchedule = document.getElementById("selectedSchedule");
const oshiFilter = document.getElementById("oshiFilter");
const oshiList = document.getElementById("oshiList");
const eventCount = document.getElementById("eventCount");
const totalAmount = document.getElementById("totalAmount");

const eventModal = document.getElementById("eventModal");
const eventForm = document.getElementById("eventForm");
const eventModalTitle = document.getElementById("eventModalTitle");
const eventIdInput = document.getElementById("eventId");
const eventTitleInput = document.getElementById("eventTitle");
const eventDateInput = document.getElementById("eventDate");
const eventTimeInput = document.getElementById("eventTime");
const eventPlaceInput = document.getElementById("eventPlace");
const eventOshiInput = document.getElementById("eventOshi");
const eventAmountInput = document.getElementById("eventAmount");
const eventMemoInput = document.getElementById("eventMemo");
const memoCount = document.getElementById("memoCount");
const formMessage = document.getElementById("formMessage");

const oshiModal = document.getElementById("oshiModal");
const oshiForm = document.getElementById("oshiForm");
const oshiNameFields = document.getElementById("oshiNameFields");
const oshiFormMessage = document.getElementById("oshiFormMessage");

let currentDate = new Date();
let selectedDate = null;
let currentFilter = "all";
let events = loadArray(STORAGE_EVENTS, defaultEvents);
let oshis = loadArray(STORAGE_OSHIS, defaultOshis);

function createId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadArray(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(value)) return value;
  } catch (error) {
    console.error(error);
  }
  localStorage.setItem(key, JSON.stringify(fallback));
  return fallback;
}

function saveAll() {
  localStorage.setItem(STORAGE_EVENTS, JSON.stringify(events));
  localStorage.setItem(STORAGE_OSHIS, JSON.stringify(oshis));
}

function formatDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
function dateToKey(date) { return formatDateKey(date.getFullYear(), date.getMonth(), date.getDate()); }
function isSameDate(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function getOshiName(id) { return oshis.find(oshi => oshi.id === id)?.name || "未設定"; }
function parseLocalDate(value) { return new Date(`${value}T00:00:00`); }

function renderOshis() {
  oshiFilter.innerHTML = "";
  const allButton = document.createElement("button");
  allButton.type = "button";
  allButton.className = `filter-button${currentFilter === "all" ? " filter-button--active" : ""}`;
  allButton.textContent = "すべて";
  allButton.dataset.filter = "all";
  oshiFilter.appendChild(allButton);

  oshis.forEach(oshi => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `filter-button${currentFilter === oshi.id ? " filter-button--active" : ""}`;
    button.dataset.filter = oshi.id;
    button.innerHTML = `<span class="color-dot color-dot--${oshi.id}"></span>`;
    button.append(document.createTextNode(oshi.name));
    oshiFilter.appendChild(button);
  });

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "filter-button";
  editButton.textContent = "＋ 変更";
  editButton.addEventListener("click", openOshiModal);
  oshiFilter.appendChild(editButton);

  eventOshiInput.innerHTML = "";
  oshis.forEach(oshi => {
    const option = document.createElement("option");
    option.value = oshi.id;
    option.textContent = oshi.name;
    eventOshiInput.appendChild(option);
  });

  oshiList.innerHTML = "";
  oshis.forEach(oshi => {
    const count = events.filter(event => event.color === oshi.id).length;
    const li = document.createElement("li");
    li.innerHTML = `<span class="oshi-avatar oshi-avatar--${oshi.id}"></span><strong></strong><span class="oshi-list__count">${count}件</span>`;
    li.querySelector("strong").textContent = oshi.name;
    oshiList.appendChild(li);
  });
}

oshiFilter.addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  currentFilter = button.dataset.filter;
  renderOshis();
  renderCalendar();
  if (selectedDate) showSelectedDate(selectedDate);
});

function createEventElement(item) {
  const box = document.createElement("div");
  box.className = `event event--${item.color}`;
  const dot = document.createElement("span");
  dot.className = "event__dot";
  const text = document.createElement("span");
  text.textContent = item.title;
  box.append(dot, text);
  return box;
}

function renderCalendar() {
  calendarDays.innerHTML = "";
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  monthTitle.textContent = `${year}年 ${month + 1}月`;
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const today = new Date();

  for (let i = 0; i < 42; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = dateToKey(date);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    if (date.getMonth() !== month) button.classList.add("calendar-day--outside");
    if (date.getDay() === 0) button.classList.add("calendar-day--sunday");
    if (date.getDay() === 6) button.classList.add("calendar-day--saturday");
    if (isSameDate(date, today)) button.classList.add("calendar-day--today");
    if (selectedDate && isSameDate(date, selectedDate)) button.classList.add("calendar-day--selected");

    const number = document.createElement("span");
    number.className = "day-number";
    number.textContent = date.getDate();
    button.appendChild(number);

    const items = events.filter(item => item.date === key && (currentFilter === "all" || item.color === currentFilter)).sort((a,b) => (a.time || "").localeCompare(b.time || ""));
    items.slice(0, 2).forEach(item => button.appendChild(createEventElement(item)));
    if (items.length > 2) {
      const more = document.createElement("span");
      more.className = "more-events";
      more.textContent = `ほか${items.length - 2}件`;
      button.appendChild(more);
    }

    button.addEventListener("click", () => {
      selectedDate = new Date(date);
      if (date.getMonth() !== month) currentDate = new Date(date.getFullYear(), date.getMonth(), 1);
      renderCalendar();
      showSelectedDate(selectedDate);
    });
    calendarDays.appendChild(button);
  }
  updateSummary();
}

function showSelectedDate(date) {
  selectedDate = new Date(date);
  const weekdays = ["日","月","火","水","木","金","土"];
  selectedDateTitle.textContent = `${date.getFullYear()}年${date.getMonth()+1}月${date.getDate()}日（${weekdays[date.getDay()]}）`;
  const items = events.filter(item => item.date === dateToKey(date) && (currentFilter === "all" || item.color === currentFilter)).sort((a,b) => (a.time || "").localeCompare(b.time || ""));
  selectedSchedule.innerHTML = "";
  if (!items.length) {
    selectedSchedule.innerHTML = '<p class="empty-message">この日の予定はありません。</p>';
    return;
  }
  items.forEach(item => {
    const row = document.createElement("div");
    row.className = "schedule-item";
    const time = document.createElement("time");
    time.textContent = item.time || "未定";
    const content = document.createElement("div");
    content.className = "schedule-item__content";
    const strong = document.createElement("strong");
    strong.innerHTML = `<span class="color-dot color-dot--${item.color}"></span>`;
    strong.append(document.createTextNode(`${getOshiName(item.color)}：${item.title}`));
    content.appendChild(strong);
    if (item.place) { const p = document.createElement("p"); p.textContent = item.place; content.appendChild(p); }
    if (Number(item.amount) > 0) { const p = document.createElement("p"); p.textContent = `¥${Number(item.amount).toLocaleString("ja-JP")}`; content.appendChild(p); }
    const actions = document.createElement("div");
    actions.className = "schedule-item__actions";
    actions.innerHTML = `<button class="schedule-action-button" type="button" data-edit-id="${item.id}">編集</button><button class="schedule-action-button schedule-action-button--delete" type="button" data-delete-id="${item.id}">削除</button>`;
    row.append(time, content, actions);
    selectedSchedule.appendChild(row);
  });
}

function updateSummary() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthly = events.filter(item => {
    const d = parseLocalDate(item.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
  eventCount.innerHTML = `${monthly.length}<small>件</small>`;
  totalAmount.textContent = `¥${monthly.reduce((sum,item) => sum + Number(item.amount || 0), 0).toLocaleString("ja-JP")}`;
}

function openEventModal(item = null) {
  eventForm.reset();
  eventIdInput.value = "";
  formMessage.textContent = "";
  memoCount.textContent = "0";
  renderOshis();
  if (item) {
    eventModalTitle.textContent = "予定を編集";
    eventIdInput.value = item.id;
    eventTitleInput.value = item.title;
    eventDateInput.value = item.date;
    eventTimeInput.value = item.time || "";
    eventPlaceInput.value = item.place || "";
    eventOshiInput.value = item.color;
    eventAmountInput.value = item.amount || "";
    eventMemoInput.value = item.memo || "";
    memoCount.textContent = eventMemoInput.value.length;
  } else {
    eventModalTitle.textContent = "予定を追加";
    eventDateInput.value = dateToKey(selectedDate || new Date());
    eventOshiInput.value = oshis[0].id;
  }
  eventModal.classList.add("modal--open");
  eventModal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  setTimeout(() => eventTitleInput.focus(), 50);
}
function closeEventModal() { eventModal.classList.remove("modal--open"); eventModal.setAttribute("aria-hidden", "true"); document.body.classList.remove("modal-open"); }

document.querySelectorAll(".js-open-event-form").forEach(button => button.addEventListener("click", () => openEventModal()));
document.getElementById("closeEventModal").addEventListener("click", closeEventModal);
document.getElementById("cancelEventButton").addEventListener("click", closeEventModal);
eventModal.addEventListener("click", event => { if (event.target.hasAttribute("data-close-event-modal")) closeEventModal(); });
eventMemoInput.addEventListener("input", () => memoCount.textContent = eventMemoInput.value.length);

eventForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = eventTitleInput.value.trim();
  const date = eventDateInput.value;
  const amount = Number(eventAmountInput.value || 0);
  if (!title || !date || amount < 0 || amount > 99999999) {
    formMessage.textContent = "予定名・日付・金額を確認してください。";
    return;
  }
  const data = { id: eventIdInput.value || createId(), title, date, time:eventTimeInput.value, place:eventPlaceInput.value.trim(), color:eventOshiInput.value, amount, memo:eventMemoInput.value.trim() };
  const index = events.findIndex(item => item.id === data.id);
  if (index >= 0) events[index] = data; else events.push(data);
  saveAll();
  selectedDate = parseLocalDate(date);
  currentDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  closeEventModal();
  renderOshis();
  renderCalendar();
  showSelectedDate(selectedDate);
});

selectedSchedule.addEventListener("click", event => {
  const edit = event.target.closest("[data-edit-id]");
  const remove = event.target.closest("[data-delete-id]");
  if (edit) {
    const item = events.find(value => value.id === edit.dataset.editId);
    if (item) openEventModal(item);
  }
  if (remove) {
    const item = events.find(value => value.id === remove.dataset.deleteId);
    if (item && confirm(`「${item.title}」を削除しますか？`)) {
      events = events.filter(value => value.id !== item.id);
      saveAll();
      renderOshis();
      renderCalendar();
      showSelectedDate(selectedDate);
    }
  }
});

function openOshiModal() {
  oshiNameFields.innerHTML = "";
  oshis.forEach(oshi => {
    const group = document.createElement("div");
    group.className = "form-group";
    const label = document.createElement("label");
    label.htmlFor = `oshi-${oshi.id}`;
    label.innerHTML = `<span class="color-dot color-dot--${oshi.id}"></span> 名前`;
    const input = document.createElement("input");
    input.id = `oshi-${oshi.id}`;
    input.dataset.oshiId = oshi.id;
    input.value = oshi.name;
    input.maxLength = 20;
    input.required = true;
    group.append(label, input);
    oshiNameFields.appendChild(group);
  });
  oshiFormMessage.textContent = "";
  oshiModal.classList.add("modal--open");
  oshiModal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}
function closeOshiModal() { oshiModal.classList.remove("modal--open"); oshiModal.setAttribute("aria-hidden", "true"); document.body.classList.remove("modal-open"); }
document.getElementById("openOshiModal").addEventListener("click", openOshiModal);
document.getElementById("closeOshiModal").addEventListener("click", closeOshiModal);
document.getElementById("cancelOshiButton").addEventListener("click", closeOshiModal);
oshiModal.addEventListener("click", event => { if (event.target.hasAttribute("data-close-oshi-modal")) closeOshiModal(); });
oshiForm.addEventListener("submit", event => {
  event.preventDefault();
  const inputs = [...oshiNameFields.querySelectorAll("input[data-oshi-id]")];
  if (inputs.some(input => !input.value.trim())) { oshiFormMessage.textContent = "推しの名前を入力してください。"; return; }
  oshis = inputs.map(input => ({ id: input.dataset.oshiId, name: input.value.trim() }));
  saveAll();
  closeOshiModal();
  renderOshis();
  renderCalendar();
  if (selectedDate) showSelectedDate(selectedDate);
});

document.getElementById("prevMonth").addEventListener("click", () => { currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth()-1, 1); selectedDate = null; renderCalendar(); selectedDateTitle.textContent = "日付を選択してください"; selectedSchedule.innerHTML = '<p class="empty-message">カレンダーの日付を選択してください。</p>'; });
document.getElementById("nextMonth").addEventListener("click", () => { currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth()+1, 1); selectedDate = null; renderCalendar(); selectedDateTitle.textContent = "日付を選択してください"; selectedSchedule.innerHTML = '<p class="empty-message">カレンダーの日付を選択してください。</p>'; });
document.getElementById("todayButton").addEventListener("click", () => { const today = new Date(); currentDate = new Date(today.getFullYear(), today.getMonth(), 1); selectedDate = today; renderCalendar(); showSelectedDate(today); });

document.addEventListener("keydown", event => { if (event.key === "Escape") { closeEventModal(); closeOshiModal(); } });

renderOshis();
renderCalendar();
