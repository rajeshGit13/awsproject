import { NextResponse } from "next/server";
import { updateTodos } from "@/lib/todos";
import { validateTodoPatch } from "@/lib/todo-validation";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const validation = validateTodoPatch(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const todo = await updateTodos((todos) => {
    const existing = todos.find((item) => item.id === id);
    if (!existing) return null;

    Object.assign(existing, validation.value);
    return existing;
  });

  if (!todo) {
    return NextResponse.json({ error: "Todo not found." }, { status: 404 });
  }

  return NextResponse.json(todo);
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const deleted = await updateTodos((todos) => {
    const index = todos.findIndex((item) => item.id === id);
    if (index === -1) return false;
    todos.splice(index, 1);
    return true;
  });

  if (!deleted) {
    return NextResponse.json({ error: "Todo not found." }, { status: 404 });
  }

  return new Response(null, { status: 204 });
}
