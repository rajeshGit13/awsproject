import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Todo } from "@/types/todo";

const dataDirectory = path.join(process.cwd(), "data");
const dataFile = path.join(dataDirectory, "todos.json");

let writeQueue = Promise.resolve();

async function readTodos(): Promise<Todo[]> {
  await mkdir(dataDirectory, { recursive: true });

  try {
    const contents = await readFile(dataFile, "utf8");
    const todos: unknown = JSON.parse(contents);

    if (!Array.isArray(todos)) {
      throw new Error("Todo data must be an array.");
    }

    return todos as Todo[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }

    await writeFile(dataFile, "[]\n", "utf8");
    return [];
  }
}

async function writeTodos(todos: Todo[]): Promise<void> {
  const temporaryFile = path.join(dataDirectory, `.todos.${randomUUID()}.tmp`);
  await writeFile(temporaryFile, `${JSON.stringify(todos, null, 2)}\n`, "utf8");
  await rename(temporaryFile, dataFile);
}

export async function listTodos(): Promise<Todo[]> {
  return readTodos();
}

export function updateTodos<T>(update: (todos: Todo[]) => T): Promise<T> {
  const operation = writeQueue.then(async () => {
    const todos = await readTodos();
    const result = update(todos);
    await writeTodos(todos);
    return result;
  });

  writeQueue = operation.then(
    () => undefined,
    () => undefined,
  );

  return operation;
}
