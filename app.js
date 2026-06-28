const config = window.TODO_APP_CONFIG || {};

const state = {
  supabase: null,
  categories: [],
  todos: [],
  categoryStats: [],
  selectedDate: getTodayString(),
  isReady: false,
};

const elements = {
  message: document.querySelector("#message"),
  refreshButton: document.querySelector("#refresh-button"),
  categoryForm: document.querySelector("#category-form"),
  categoryName: document.querySelector("#category-name"),
  categoryList: document.querySelector("#category-list"),
  todoForm: document.querySelector("#todo-form"),
  todoTitle: document.querySelector("#todo-title"),
  todoCategory: document.querySelector("#todo-category"),
  todoDate: document.querySelector("#todo-date"),
  selectedDateLabel: document.querySelector("#selected-date-label"),
  selectedDateHelp: document.querySelector("#selected-date-help"),
  selectedDateInput: document.querySelector("#selected-date-input"),
  previousDateButton: document.querySelector("#previous-date-button"),
  todayDateButton: document.querySelector("#today-date-button"),
  nextDateButton: document.querySelector("#next-date-button"),
  overdueList: document.querySelector("#overdue-list"),
  todayList: document.querySelector("#today-list"),
  overdueCount: document.querySelector("#overdue-count"),
  todayCount: document.querySelector("#today-count"),
};

document.addEventListener("DOMContentLoaded", initApp);

function initApp() {
  elements.todoDate.value = getTodayString();
  elements.selectedDateInput.value = state.selectedDate;
  elements.refreshButton.addEventListener("click", loadData);
  elements.previousDateButton.addEventListener("click", () => moveSelectedDate(-1));
  elements.todayDateButton.addEventListener("click", () => setSelectedDate(getTodayString()));
  elements.nextDateButton.addEventListener("click", () => moveSelectedDate(1));
  elements.selectedDateInput.addEventListener("change", () => setSelectedDate(elements.selectedDateInput.value));
  elements.categoryForm.addEventListener("submit", handleCategorySubmit);
  elements.todoForm.addEventListener("submit", handleTodoSubmit);

  if (!isSupabaseConfigured()) {
    showMessage("config.js에 Supabase URL과 anon key를 입력해 주세요.", "error");
    renderEmptyState();
    return;
  }

  state.supabase = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
  state.isReady = true;
  loadData();
}

function isSupabaseConfigured() {
  return (
    window.supabase &&
    config.SUPABASE_URL &&
    config.SUPABASE_ANON_KEY &&
    !config.SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
    !config.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY")
  );
}

async function loadData() {
  if (!state.isReady) return;

  setControlsDisabled(true);
  showMessage("데이터를 불러오는 중입니다.", "info");

  try {
    const [categoryResult, todoResult, statsResult] = await Promise.all([
      state.supabase.from("categories").select("id, name, created_at").order("created_at", { ascending: true }),
      state.supabase
        .from("todos")
        .select("id, title, checked, category_id, target_date, completed_at, created_at")
        .order("target_date", { ascending: true })
        .order("created_at", { ascending: true }),
      state.supabase
        .from("category_stats")
        .select("category_id, category_name, total_count, completed_count, remaining_count, average_speed_days")
        .order("category_name", { ascending: true }),
    ]);

    if (categoryResult.error) throw categoryResult.error;
    if (todoResult.error) throw todoResult.error;
    if (statsResult.error) throw statsResult.error;

    state.categories = categoryResult.data || [];
    state.todos = todoResult.data || [];
    state.categoryStats = statsResult.data || [];
    renderApp();
    showMessage("저장된 데이터를 불러왔습니다.", "success");
  } catch (error) {
    showMessage(`데이터 조회 실패: ${error.message}`, "error");
  } finally {
    setControlsDisabled(false);
  }
}

async function handleCategorySubmit(event) {
  event.preventDefault();
  if (!state.isReady) return;

  const name = elements.categoryName.value.trim();
  if (!name) {
    showMessage("카테고리 이름을 입력해 주세요.", "error");
    return;
  }

  const hasSameName = state.categories.some((category) => category.name.trim().toLowerCase() === name.toLowerCase());
  if (hasSameName) {
    showMessage("이미 같은 이름의 카테고리가 있습니다.", "error");
    return;
  }

  setControlsDisabled(true);

  try {
    const { error } = await state.supabase.from("categories").insert({ name });
    if (error) throw error;

    elements.categoryForm.reset();
    showMessage("카테고리를 추가했습니다.", "success");
    await loadData();
  } catch (error) {
    showMessage(`카테고리 저장 실패: ${error.message}`, "error");
  } finally {
    setControlsDisabled(false);
  }
}

async function handleTodoSubmit(event) {
  event.preventDefault();
  if (!state.isReady) return;

  const title = elements.todoTitle.value.trim();
  const categoryId = Number(elements.todoCategory.value);
  const targetDate = elements.todoDate.value;

  if (!title || !categoryId || !targetDate) {
    showMessage("할 일 제목, 카테고리, 해야 하는 날짜를 모두 입력해 주세요.", "error");
    return;
  }

  setControlsDisabled(true);

  try {
    const { error } = await state.supabase.from("todos").insert({
      title,
      category_id: categoryId,
      target_date: targetDate,
      checked: false,
      completed_at: null,
    });

    if (error) throw error;

    elements.todoForm.reset();
    elements.todoDate.value = getTodayString();
    showMessage("할 일을 추가했습니다.", "success");
    await loadData();
  } catch (error) {
    showMessage(`할 일 저장 실패: ${error.message}`, "error");
  } finally {
    setControlsDisabled(false);
  }
}

async function completeTodo(todoId) {
  if (!state.isReady) return;

  setControlsDisabled(true);

  try {
    const { error } = await state.supabase
      .from("todos")
      .update({ checked: true, completed_at: getTodayString() })
      .eq("id", todoId);

    if (error) throw error;

    showMessage("할 일을 완료했습니다.", "success");
    await loadData();
  } catch (error) {
    showMessage(`완료 저장 실패: ${error.message}`, "error");
  } finally {
    setControlsDisabled(false);
  }
}

async function deleteTodo(todoId, title) {
  if (!state.isReady) return;
  if (!window.confirm(`"${title}" 할 일을 삭제할까요?`)) return;

  setControlsDisabled(true);

  try {
    const { error } = await state.supabase.from("todos").delete().eq("id", todoId);
    if (error) throw error;

    showMessage("할 일을 삭제했습니다.", "success");
    await loadData();
  } catch (error) {
    showMessage(`할 일 삭제 실패: ${error.message}`, "error");
  } finally {
    setControlsDisabled(false);
  }
}

function renderApp() {
  renderCategoryOptions();
  renderCategories();
  renderTodos();
}

function renderEmptyState() {
  elements.categoryList.innerHTML = `<p class="empty-text">Supabase 설정 후 카테고리를 불러올 수 있습니다.</p>`;
  elements.todoCategory.innerHTML = `<option value="">카테고리를 선택하세요</option>`;
  elements.overdueList.innerHTML = `<p class="empty-text">표시할 할 일이 없습니다.</p>`;
  elements.todayList.innerHTML = `<p class="empty-text">표시할 할 일이 없습니다.</p>`;
  renderSelectedDate();
}

function renderCategoryOptions() {
  const options = state.categories
    .map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`)
    .join("");

  elements.todoCategory.innerHTML = `<option value="">카테고리를 선택하세요</option>${options}`;
}

function renderCategories() {
  if (state.categories.length === 0) {
    elements.categoryList.innerHTML = `<p class="empty-text">먼저 카테고리를 추가해 주세요.</p>`;
    return;
  }

  const frontendStats = buildCategoryStatsFromTodos();
  const viewStats = mapStatsByCategoryId(state.categoryStats);

  elements.categoryList.innerHTML = state.categories
    .map((category) => {
      const calculatedStat = frontendStats.get(Number(category.id)) || createEmptyStat(category);
      const viewStat = viewStats.get(Number(category.id));
      const displayStat = viewStat ? normalizeStatsRow(viewStat) : calculatedStat;
      const speedText = formatAverageSpeed(displayStat.average_speed_days);

      return `
        <article class="category-item">
          <div>
            <h3>${escapeHtml(category.name)}</h3>
            <p>${speedText}</p>
            <p class="stat-detail">전체 ${displayStat.total_count}개 · 완료 ${displayStat.completed_count}개</p>
          </div>
          <span>${displayStat.remaining_count}개 남음</span>
        </article>
      `;
    })
    .join("");
}

function renderTodos() {
  renderSelectedDate();
  const selectedDate = state.selectedDate;
  const activeTodos = state.todos.filter((todo) => !todo.checked);
  const overdueTodos = activeTodos.filter((todo) => todo.target_date < selectedDate);
  const selectedDateTodos = activeTodos.filter((todo) => todo.target_date === selectedDate);

  elements.overdueCount.textContent = overdueTodos.length;
  elements.todayCount.textContent = selectedDateTodos.length;

  renderTodoList(elements.overdueList, overdueTodos, "선택한 날짜 기준으로 밀린 할 일이 없습니다.");
  renderTodoList(elements.todayList, selectedDateTodos, "선택한 날짜에 해야 할 일이 없습니다.");
}

function renderTodoList(container, todos, emptyMessage) {
  if (todos.length === 0) {
    container.innerHTML = `<p class="empty-text">${emptyMessage}</p>`;
    return;
  }

  container.innerHTML = todos.map((todo) => createTodoItemHtml(todo)).join("");

  container.querySelectorAll("[data-complete-id]").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) completeTodo(Number(checkbox.dataset.completeId));
    });
  });

  container.querySelectorAll("[data-delete-id]").forEach((button) => {
    button.addEventListener("click", () => deleteTodo(Number(button.dataset.deleteId), button.dataset.title));
  });
}

function createTodoItemHtml(todo) {
  const categoryName = getTodoCategoryName(todo);
  const overdueDays = getDayDifference(state.selectedDate, todo.target_date);
  const overdueText = !todo.checked && overdueDays > 0 ? `<span class="overdue-days">${overdueDays}일 밀림</span>` : "";

  return `
    <article class="todo-item">
      <div class="todo-main">
        <h3>${escapeHtml(todo.title)}</h3>
        <p>
          <span>${escapeHtml(categoryName)}</span>
          <span>${formatDate(todo.target_date)}</span>
          ${overdueText}
        </p>
      </div>
      <div class="todo-actions">
        <label class="complete-check">
          <input type="checkbox" data-complete-id="${todo.id}" />
          <span>완료</span>
        </label>
        <button class="delete-button" type="button" data-delete-id="${todo.id}" data-title="${escapeAttribute(todo.title)}">삭제</button>
      </div>
    </article>
  `;
}

function buildCategoryStatsFromTodos() {
  return state.categories.reduce((statsMap, category) => {
    const categoryTodos = state.todos.filter((todo) => Number(todo.category_id) === Number(category.id));
    const completedTodos = categoryTodos.filter((todo) => todo.checked);
    const remainingTodos = categoryTodos.filter((todo) => !todo.checked);
    const speedValues = completedTodos
      .filter((todo) => todo.completed_at && todo.target_date)
      .map((todo) => getDayDifference(todo.completed_at, todo.target_date));

    const averageSpeed =
      speedValues.length > 0 ? speedValues.reduce((sum, speed) => sum + speed, 0) / speedValues.length : null;

    statsMap.set(Number(category.id), {
      category_id: category.id,
      category_name: category.name,
      total_count: categoryTodos.length,
      completed_count: completedTodos.length,
      remaining_count: remainingTodos.length,
      average_speed_days: averageSpeed,
    });

    return statsMap;
  }, new Map());
}

function mapStatsByCategoryId(statsRows) {
  return statsRows.reduce((statsMap, stat) => {
    statsMap.set(Number(stat.category_id), stat);
    return statsMap;
  }, new Map());
}

function createEmptyStat(category) {
  return {
    category_id: category.id,
    category_name: category.name,
    total_count: 0,
    completed_count: 0,
    remaining_count: 0,
    average_speed_days: null,
  };
}

function normalizeStatsRow(stat) {
  return {
    category_id: Number(stat.category_id),
    category_name: stat.category_name,
    total_count: Number(stat.total_count),
    completed_count: Number(stat.completed_count),
    remaining_count: Number(stat.remaining_count),
    average_speed_days:
      stat.average_speed_days === null || stat.average_speed_days === undefined
        ? null
        : Number(stat.average_speed_days),
  };
}

function formatAverageSpeed(average) {
  if (average === null || average === undefined) return "완료 기록 없음";

  const displayNumber = formatNumber(Math.abs(average));

  if (average < 0) return `평균 ${displayNumber}일 빠름`;
  if (average > 0) return `평균 ${displayNumber}일 늦음`;
  return "평균 당일 완료";
}

function getTodoCategoryName(todo) {
  const category = state.categories.find((item) => Number(item.id) === Number(todo.category_id));
  return category ? category.name : "카테고리 없음";
}

function setSelectedDate(dateText) {
  if (!dateText) return;

  state.selectedDate = dateText;
  elements.selectedDateInput.value = dateText;
  renderTodos();
}

function moveSelectedDate(dayCount) {
  setSelectedDate(addDays(state.selectedDate, dayCount));
}

function renderSelectedDate() {
  elements.selectedDateInput.value = state.selectedDate;
  elements.selectedDateLabel.textContent = formatDate(state.selectedDate);

  const today = getTodayString();
  if (state.selectedDate === today) {
    elements.selectedDateHelp.textContent = "오늘 기준으로 밀린 할 일과 오늘 할 일을 보여줍니다.";
    return;
  }

  const difference = getDayDifference(state.selectedDate, today);
  if (difference < 0) {
    elements.selectedDateHelp.textContent = `오늘보다 ${Math.abs(difference)}일 이전 날짜를 보고 있습니다.`;
    return;
  }

  elements.selectedDateHelp.textContent = `오늘보다 ${difference}일 다음 날짜를 보고 있습니다.`;
}

function getDayDifference(laterDate, earlierDate) {
  const later = new Date(`${laterDate}T00:00:00`);
  const earlier = new Date(`${earlierDate}T00:00:00`);
  return Math.round((later - earlier) / 86400000);
}

function addDays(dateText, dayCount) {
  const date = new Date(`${dateText}T00:00:00`);
  date.setDate(date.getDate() + dayCount);
  return toDateInputValue(date);
}

function getTodayString() {
  return toDateInputValue(new Date());
}

function toDateInputValue(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function formatDate(dateText) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date(`${dateText}T00:00:00`));
}

function formatNumber(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function showMessage(text, type) {
  elements.message.textContent = text;
  elements.message.className = `message ${type}`;
  elements.message.hidden = false;

  if (type === "success") {
    window.clearTimeout(showMessage.timer);
    showMessage.timer = window.setTimeout(() => {
      elements.message.hidden = true;
    }, 2500);
  }
}

function setControlsDisabled(isDisabled) {
  document.querySelectorAll("button, input, select").forEach((element) => {
    element.disabled = isDisabled;
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}
