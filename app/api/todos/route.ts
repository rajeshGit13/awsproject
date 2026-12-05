import { NextResponse } from "next/server";
import { listTodos, updateTodos } from "@/lib/todos";
import { validateNewTodo } from "@/lib/todo-validation";
import type { Todo } from "@/types/todo";

export const runtime = "nodejs";

export async function GET() {
  const todos = await listTodos();
  return NextResponse.json(todos);
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const validation = validateNewTodo(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const todo: Todo = {
    id: crypto.randomUUID(),
    title: validation.value.title,
    completed: false,
    createdAt: new Date().toISOString(),
  };

  await updateTodos((todos) => {
    todos.unshift(todo);
  });

  return NextResponse.json(todo, { status: 201 });
}
