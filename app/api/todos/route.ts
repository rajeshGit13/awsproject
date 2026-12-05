import { NextResponse } from "next/server";
import { listTodos, updateTodos } from "@/lib/todos";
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

  if (
    typeof body !== "object" ||
    body === null ||
    !("title" in body) ||
    typeof body.title !== "string"
  ) {
    return NextResponse.json({ error: "A todo title is required." }, { status: 400 });
  }

  const title = body.title.trim();
  if (!title || title.length > 200) {
    return NextResponse.json(
      { error: "Todo titles must be between 1 and 200 characters." },
      { status: 400 },
    );
  }

  const todo: Todo = {
    id: crypto.randomUUID(),
    title,
    completed: false,
    createdAt: new Date().toISOString(),
  };

  await updateTodos((todos) => {
    todos.unshift(todo);
  });

  return NextResponse.json(todo, { status: 201 });
}
