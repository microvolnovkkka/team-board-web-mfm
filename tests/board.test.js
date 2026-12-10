import test from "node:test";
import assert from "node:assert/strict";
import {
  client,
  connect,
  groupTasks,
  normalizeServer,
  serverKey,
} from "../src/board.js";

const origin = "http://localhost:8084";
const task = {
  id: 8,
  title: "Собрать образ",
  assignee: "Маша",
  status: "doing",
};
const ok = (value) => new Response(JSON.stringify(value), { status: 200 });

test("адрес без протокола и с завершающим слешем", () => {
  assert.equal(normalizeServer(" localhost:8084/ "), origin);
  assert.equal(
    normalizeServer("https://board.example"),
    "https://board.example",
  );
});
test("пустой адрес, неподдерживаемая схема и путь дают ошибку", () => {
  for (const value of [
    "",
    "ftp://server",
    "http://host/api",
    "http://user@host",
    "http://localhost:999999",
  ])
    assert.throws(() => normalizeServer(value));
});
test("распределение по колонкам сохраняет порядок и пустые колонки", () => {
  assert.deepEqual(groupTasks([task, { ...task, id: 9 }]), {
    todo: [],
    doing: [task, { ...task, id: 9 }],
    done: [],
  });
  assert.throws(() => groupTasks([{ ...task, status: "later" }]));
});
test("рабочий адрес сохраняется только после загрузки списка", async () => {
  const values = new Map();
  const storage = { setItem: (k, v) => values.set(k, v) };
  const result = await connect("localhost:8084", storage, async (url) => {
    assert.equal(url, origin + "/api/tasks");
    return ok([task]);
  });
  assert.equal(values.get(serverKey), origin);
  assert.deepEqual(result.groups.doing, [task]);
  await assert.rejects(connect("localhost:9999", storage, async () => ok({})));
  assert.equal(values.get(serverKey), origin);
});
test("создание, перенос и удаление используют контракт Go API", async () => {
  const requests = [];
  const api = client(origin, async (url, options) => {
    requests.push([url, options.method, options.body]);
    return options.method === "DELETE"
      ? new Response(null, { status: 204 })
      : ok(task);
  });
  const fields = { title: task.title, assignee: task.assignee, status: "todo" };
  const moved = { ...fields, status: "doing" };
  await api.create(fields);
  await api.update(8, moved);
  assert.equal(await api.remove(8), null);
  assert.deepEqual(requests, [
    [origin + "/api/tasks", "POST", JSON.stringify(fields)],
    [origin + "/api/tasks/8", "PUT", JSON.stringify(moved)],
    [origin + "/api/tasks/8", "DELETE", undefined],
  ]);
});
test("клиент показывает ошибку API и потерю связи", async () => {
  await assert.rejects(
    client(
      origin,
      async () =>
        new Response(JSON.stringify({ error: "Задача не найдена" }), {
          status: 404,
        }),
    ).list(),
    /Задача не найдена/,
  );
  await assert.rejects(
    client(origin, async () => {
      throw Error("offline");
    }).list(),
    /Нет связи/,
  );
});
