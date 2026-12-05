export type NewTodoInput = {
  title: string;
};

export type TodoPatch = {
  title?: string;
  completed?: boolean;
};

type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateTitle(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const title = value.trim();
  return title.length > 0 && title.length <= 200 ? title : null;
}

export function validateNewTodo(body: unknown): ValidationResult<NewTodoInput> {
  if (!isRecord(body) || typeof body.title !== "string") {
    return { ok: false, error: "A todo title is required." };
  }

  const title = validateTitle(body.title);
  if (!title) {
    return { ok: false, error: "Todo titles must be between 1 and 200 characters." };
  }

  return { ok: true, value: { title } };
}

export function validateTodoPatch(body: unknown): ValidationResult<TodoPatch> {
  if (!isRecord(body)) {
    return { ok: false, error: "A todo update is required." };
  }

  const hasTitle = Object.hasOwn(body, "title");
  const hasCompleted = Object.hasOwn(body, "completed");
  if (!hasTitle && !hasCompleted) {
    return { ok: false, error: "A todo update is required." };
  }

  const patch: TodoPatch = {};

  if (hasTitle) {
    const title = validateTitle(body.title);
    if (!title) {
      return { ok: false, error: "Todo titles must be between 1 and 200 characters." };
    }
    patch.title = title;
  }

  if (hasCompleted) {
    if (typeof body.completed !== "boolean") {
      return { ok: false, error: "Completed must be true or false." };
    }
    patch.completed = body.completed;
  }

  return { ok: true, value: patch };
}
