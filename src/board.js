export const columns = {
  todo: "К выполнению",
  doing: "В работе",
  done: "Готово",
};
export const serverKey = "team_board_server_mfm";

export function normalizeServer(value) {
  let text = value.trim();
  if (!text) throw new Error("Введите адрес сервера");
  if (!text.includes("://")) text = "http://" + text;
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new Error("Проверьте адрес и порт сервера");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  )
    throw new Error(
      "Укажите адрес сервера без пути, например http://localhost:8084",
    );
  return url.origin;
}

export function groupTasks(tasks) {
  const groups = { todo: [], doing: [], done: [] };
  if (!Array.isArray(tasks))
    throw new Error("Сервер вернул неверный формат списка");
  for (const task of tasks) {
    if (
      !task ||
      !Number.isSafeInteger(task.id) ||
      typeof task.title !== "string" ||
      typeof task.assignee !== "string" ||
      !Object.hasOwn(groups, task.status)
    )
      throw new Error("Сервер вернул неверный формат карточки");
    groups[task.status].push(task);
  }
  return groups;
}

export function client(server, fetcher = fetch) {
  async function request(method, path, body) {
    let response;
    try {
      response = await fetcher(server + "/api/tasks" + path, {
        method,
        signal: AbortSignal.timeout(8000),
        ...(body && {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      });
    } catch {
      throw new Error(
        "Нет связи с API. Проверьте адрес, Docker и разрешение браузера на доступ к локальной сети.",
      );
    }
    if (!response.ok) {
      const problem = await response.json().catch(() => ({}));
      throw new Error(
        problem.error || "Ошибка сервера HTTP " + response.status,
      );
    }
    return response.status === 204 ? null : response.json();
  }
  return {
    list: () => request("GET", ""),
    create: (fields) => request("POST", "", fields),
    update: (id, fields) => request("PUT", "/" + id, fields),
    remove: (id) => request("DELETE", "/" + id),
  };
}

export async function connect(value, storage, fetcher = fetch) {
  const server = normalizeServer(value);
  const api = client(server, fetcher);
  const groups = groupTasks(await api.list());
  storage.setItem(serverKey, server);
  return { server, api, groups };
}
