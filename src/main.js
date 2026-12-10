import { columns, connect, groupTasks, serverKey } from "./board.js";

const el = (id) => document.getElementById(id);
let api;
let editing = null;
let busy = false;

function element(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function edit(task = null, status = "todo") {
  editing = task;
  el("editor-title").textContent = task ? "Задача №" + task.id : "Новая задача";
  el("title").value = task?.title ?? "";
  el("assignee").value = task?.assignee ?? "";
  el("status").value = task?.status ?? status;
  el("delete").hidden = !task;
  el("task-error").textContent = "";
  el("editor").showModal();
  el("title").focus();
}

function render(groups) {
  const board = el("board");
  board.replaceChildren();
  let count = 0;
  for (const [status, label] of Object.entries(columns)) {
    const tasks = groups[status];
    count += tasks.length;
    const column = element("section", "", "column " + status);
    const heading = element("div", "", "column-head");
    heading.append(
      element("h2", label),
      element("span", String(tasks.length), "count"),
    );
    column.append(heading);
    for (const task of tasks) {
      const card = element("button", "", "card");
      card.append(
        element("small", "№ " + task.id),
        element("strong", task.title),
        element("span", task.assignee || "Без исполнителя", "person"),
      );
      card.onclick = () => edit(task);
      column.append(card);
    }
    if (api) {
      const add = element("button", "＋ Добавить задачу", "add");
      add.onclick = () => edit(null, status);
      column.append(add);
    }
    board.append(column);
  }
  if (api)
    el("summary").textContent =
      "Всего задач: " + count + " · Завершено: " + groups.done.length;
}

function notice(message = "") {
  el("notice").textContent = message;
  el("notice").hidden = !message;
}
async function refresh() {
  render(groupTasks(await api.list()));
}

async function run(action, showError) {
  if (busy) return;
  busy = true;
  document.body.setAttribute("aria-busy", "true");
  try {
    await action();
  } catch (error) {
    showError(error.message);
  } finally {
    busy = false;
    document.body.removeAttribute("aria-busy");
  }
}

async function openServer() {
  const result = await connect(el("address").value, localStorage);
  api = result.api;
  el("host").textContent = new URL(result.server).host;
  el("connection").classList.add("online");
  el("new").disabled = el("refresh").disabled = false;
  render(result.groups);
  if (el("settings").open) el("settings").close();
  notice();
}

function settings() {
  el("connect-error").textContent = "";
  el("address").value =
    localStorage.getItem(serverKey) || "http://localhost:8084";
  el("settings").showModal();
}

el("connection").onclick = settings;
el("new").onclick = () => edit();
el("refresh").onclick = () =>
  run(async () => {
    await refresh();
    notice();
  }, notice);
for (const close of document.querySelectorAll(".close"))
  close.onclick = () => {
    if (!busy) close.closest("dialog").close();
  };
for (const dialog of document.querySelectorAll("dialog"))
  dialog.addEventListener("cancel", (event) => {
    if (busy) event.preventDefault();
  });
el("connect-form").onsubmit = (event) => {
  event.preventDefault();
  run(openServer, (message) => {
    el("connect-error").textContent = message;
  });
};

async function finishEdit(action) {
  await run(
    async () => {
      await action();
      el("editor").close();
      try {
        await refresh();
        notice();
      } catch (error) {
        notice("Изменение сохранено. Обновите список. " + error.message);
      }
    },
    (message) => {
      el("task-error").textContent = message;
    },
  );
}
el("task-form").onsubmit = (event) => {
  event.preventDefault();
  const fields = {
    title: el("title").value.trim(),
    assignee: el("assignee").value.trim(),
    status: el("status").value,
  };
  finishEdit(() =>
    editing ? api.update(editing.id, fields) : api.create(fields),
  );
};
el("delete").onclick = () => {
  if (editing && confirm("Удалить задачу «" + editing.title + "»?"))
    finishEdit(() => api.remove(editing.id));
};

render({ todo: [], doing: [], done: [] });
if (localStorage.getItem(serverKey)) {
  el("address").value = localStorage.getItem(serverKey);
  run(openServer, (message) => {
    settings();
    el("connect-error").textContent = message;
  });
} else settings();
