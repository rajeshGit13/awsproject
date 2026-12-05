"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Todo } from "@/types/todo";

type Filter = "all" | "active" | "completed";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (response.status === 204) return undefined as T;

  const result: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : "Something went wrong. Please try again.";
    throw new Error(message);
  }

  return result as T;
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [today] = useState(() => formatDate(new Date()));

  useEffect(() => {
    request<Todo[]>("/api/todos")
      .then(setTodos)
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "Could not load your todos.");
      })
      .finally(() => setLoading(false));
  }, []);

  const completedCount = todos.filter((todo) => todo.completed).length;
  const activeCount = todos.length - completedCount;
  const visibleTodos = useMemo(
    () =>
      todos.filter((todo) => {
        if (filter === "active") return !todo.completed;
        if (filter === "completed") return todo.completed;
        return true;
      }),
    [todos, filter],
  );

  async function addTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || busy) return;

    setBusy(true);
    setError("");
    try {
      const todo = await request<Todo>("/api/todos", {
        method: "POST",
        body: JSON.stringify({ title: trimmedTitle }),
      });
      setTodos((current) => [todo, ...current]);
      setTitle("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add that todo.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleTodo(todo: Todo) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const updated = await request<Todo>(`/api/todos/${todo.id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: !todo.completed }),
      });
      setTodos((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update that todo.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteTodo(todo: Todo) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await request<void>(`/api/todos/${todo.id}`, { method: "DELETE" });
      setTodos((current) => current.filter((item) => item.id !== todo.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete that todo.");
    } finally {
      setBusy(false);
    }
  }

  const progress = todos.length === 0 ? 0 : Math.round((completedCount / todos.length) * 100);

  return (
    <main className="page-shell">
      <div className="app-frame">
        <aside className="sidebar">
          <Link className="brand" href="/" aria-label="Daymark home">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
            <span>daymark</span>
          </Link>

          <div className="sidebar-label">WORKSPACE</div>
          <nav className="filter-nav" aria-label="Todo filters">
            <button
              className={`filter-link ${filter === "all" ? "selected" : ""}`}
              onClick={() => setFilter("all")}
              type="button"
            >
              <span className="nav-icon list-icon" aria-hidden="true" />
              <span>All tasks</span>
              <span className="nav-count">{todos.length}</span>
            </button>
            <button
              className={`filter-link ${filter === "active" ? "selected" : ""}`}
              onClick={() => setFilter("active")}
              type="button"
            >
              <span className="nav-icon circle-icon" aria-hidden="true" />
              <span>In progress</span>
              <span className="nav-count">{activeCount}</span>
            </button>
            <button
              className={`filter-link ${filter === "completed" ? "selected" : ""}`}
              onClick={() => setFilter("completed")}
              type="button"
            >
              <span className="nav-icon check-icon" aria-hidden="true">✓</span>
              <span>Completed</span>
              <span className="nav-count">{completedCount}</span>
            </button>
          </nav>

          <div className="sidebar-bottom">
            <div className="focus-card">
              <span className="focus-spark" aria-hidden="true">✳</span>
              <p className="focus-title">Make room for focus</p>
              <p className="focus-copy">Small steps, steady progress. You&apos;ve got this.</p>
            </div>
            <div className="profile">
              <div className="avatar" aria-hidden="true">Y</div>
              <div>
                <p className="profile-name">Your workspace</p>
                <p className="profile-caption">A little better each day</p>
              </div>
              <span className="profile-dots" aria-hidden="true">···</span>
            </div>
          </div>
        </aside>

        <section className="main-panel">
          <header className="topbar">
            <span className="breadcrumb">My workspace <span>/</span> Today</span>
            <span className="date-label">{today}</span>
          </header>

          <div className="content">
            <section className="welcome">
              <div className="eyebrow"><span className="eyebrow-dot" /> YOUR DAILY OVERVIEW</div>
              <h1>A clear mind<br /><span>starts here.</span></h1>
              <p className="welcome-copy">One thing at a time. Make today count.</p>

              <div className="progress-card">
                <div className="progress-top">
                  <div>
                    <p className="progress-title">Daily progress</p>
                    <p className="progress-subtitle">
                      {todos.length === 0
                        ? "Add a task to get your day moving"
                        : `${completedCount} of ${todos.length} tasks completed`}
                    </p>
                  </div>
                  <span className="progress-percent">{progress}%</span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label="Daily progress"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span style={{ width: `${progress}%` }} />
                </div>
              </div>
            </section>

            <section className="tasks-section" aria-labelledby="tasks-heading">
              <div className="section-heading">
                <div>
                  <h2 id="tasks-heading">
                    {filter === "active" ? "In progress" : filter === "completed" ? "Completed" : "Your tasks"}
                  </h2>
                  <p>{activeCount === 1 ? "1 task left to focus on" : `${activeCount} tasks left to focus on`}</p>
                </div>
                <span className="task-total">{visibleTodos.length} {visibleTodos.length === 1 ? "TASK" : "TASKS"}</span>
              </div>

              <form className="add-form" onSubmit={addTodo}>
                <span className="add-plus" aria-hidden="true">+</span>
                <input
                  aria-label="New todo"
                  maxLength={200}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="What needs your attention?"
                  value={title}
                />
                <button disabled={!title.trim() || busy} type="submit">Add task <span aria-hidden="true">↗</span></button>
              </form>

              {error && <p className="error-message" role="alert">{error}</p>}

              {loading ? (
                <div className="empty-state"><span className="loading-spinner" /> Loading your tasks...</div>
              ) : visibleTodos.length > 0 ? (
                <ul className="todo-list">
                  {visibleTodos.map((todo, index) => (
                    <li className={`todo-item ${todo.completed ? "is-complete" : ""}`} key={todo.id}>
                      <button
                        aria-label={todo.completed ? `Mark "${todo.title}" as active` : `Complete "${todo.title}"`}
                        aria-pressed={todo.completed}
                        className="todo-check"
                        disabled={busy}
                        onClick={() => toggleTodo(todo)}
                        type="button"
                      >
                        {todo.completed && <span aria-hidden="true">✓</span>}
                      </button>
                      <span className="todo-index">{String(index + 1).padStart(2, "0")}</span>
                      <span className="todo-title">{todo.title}</span>
                      <span className={`todo-status ${todo.completed ? "done" : ""}`}>
                        {todo.completed ? "Done" : "In progress"}
                      </span>
                      <button
                        aria-label={`Delete "${todo.title}"`}
                        className="delete-button"
                        disabled={busy}
                        onClick={() => deleteTodo(todo)}
                        type="button"
                      >
                        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                          <path d="M4.5 6h11M8 6V4.5h4V6m2.5 0-.65 9.1a1 1 0 0 1-1 .9h-5.7a1 1 0 0 1-1-.9L5.5 6m2.8 2.2v5.2m3.4-5.2v5.2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.4" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty-state">
                  <span className="empty-check" aria-hidden="true">✓</span>
                  <span>{filter === "all" ? "A fresh start. Add your first task above." : `No ${filter} tasks right now.`}</span>
                </div>
              )}
            </section>
            <footer className="page-footer"><span>Do less, with more intention.</span><span>DAYMARK · 2026</span></footer>
          </div>
        </section>
      </div>
    </main>
  );
}
