import { NextResponse } from "next/server";
import { updateTodos } from "@/lib/todos";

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

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "A todo update is required." }, { status: 400 });
  }

  const patch = body as { title?: unknown; completed?: unknown };
  const hasTitle = Object.hasOwn(patch, "title");
  const hasCompleted = Object.hasOwn(patch, "completed");
  if (!hasTitle && !hasCompleted) {
    return NextResponse.json({ error: "A todo update is required." }, { status: 400 });
  }

  if (hasTitle && (typeof patch.title !== "string" || !patch.title.trim() || patch.title.trim().length > 200)) {
    return NextResponse.json(
      { error: "Todo titles must be between 1 and 200 characters." },
      { status: 400 },
    );
  }

  if (hasCompleted && typeof patch.completed !== "boolean") {
    return NextResponse.json({ error: "Completed must be true or false." }, { status: 400 });
  }

  const todo = await updateTodos((todos) => {
    const existing = todos.find((item) => item.id === id);
    if (!existing) return null;

    if (hasTitle) existing.title = (patch.title as string).trim();
    if (hasCompleted) existing.completed = patch.completed as boolean;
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
