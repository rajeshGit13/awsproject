import { describe, expect, it } from "vitest";
import { validateNewTodo, validateTodoPatch } from "../lib/todo-validation";

describe("validateNewTodo", () => {
  it("trims a valid title", () => {
    expect(validateNewTodo({ title: "  Plan the day  " })).toEqual({
      ok: true,
      value: { title: "Plan the day" },
    });
  });

  it("rejects missing, blank, and overlong titles", () => {
    expect(validateNewTodo({})).toMatchObject({ ok: false });
    expect(validateNewTodo({ title: "  " })).toMatchObject({ ok: false });
    expect(validateNewTodo({ title: "x".repeat(201) })).toMatchObject({ ok: false });
  });
});

describe("validateTodoPatch", () => {
  it("accepts a completed-state update of false", () => {
    expect(validateTodoPatch({ completed: false })).toEqual({
      ok: true,
      value: { completed: false },
    });
  });

  it("trims a title and accepts both update fields", () => {
    expect(validateTodoPatch({ title: "  Review PR  ", completed: true })).toEqual({
      ok: true,
      value: { title: "Review PR", completed: true },
    });
  });

  it("rejects empty updates and invalid field values", () => {
    expect(validateTodoPatch({})).toMatchObject({ ok: false });
    expect(validateTodoPatch({ title: " " })).toMatchObject({ ok: false });
    expect(validateTodoPatch({ completed: "yes" })).toMatchObject({ ok: false });
  });
});
