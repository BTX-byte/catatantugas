"use client";

import { useEffect, useState } from "react";
import { AddTaskForm } from "@/components/add-task-form";
import { DeleteTaskDialog } from "@/components/delete-task-dialog";
import { EditTaskDialog, type EditTaskUpdates } from "@/components/edit-task-dialog";
import { TaskItem } from "@/components/task-item";
import { TaskSummary } from "@/components/task-summary";
import type { RepeatInterval, Task } from "@/types/task";

async function parseErrorMessage(response: Response, fallback: string) {
  const body = await response.json().catch(() => null);
  return body?.error ?? fallback;
}

export function TaskBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadTasks() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/tasks");
        if (!response.ok) {
          throw new Error(await parseErrorMessage(response, "Gagal memuat tugas."));
        }
        const data: Task[] = await response.json();
        if (!cancelled) setTasks(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat tugas.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTasks();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAdd(input: {
    title: string;
    description?: string;
    reminderAt?: string;
    repeatInterval?: RepeatInterval;
  }) {
    setError(null);
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: input.title, description: input.description }),
      });
      if (!response.ok) {
        throw new Error(await parseErrorMessage(response, "Gagal menambah tugas."));
      }
      let newTask: Task = await response.json();

      if (input.reminderAt) {
        const reminderResponse = await fetch(
          `/api/tasks/${newTask.id}/reminders`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              remindAt: input.reminderAt,
              repeatInterval: input.repeatInterval ?? "none",
            }),
          }
        );
        if (reminderResponse.ok) {
          const reminder = await reminderResponse.json();
          newTask = {
            ...newTask,
            reminderAt: reminder.remindAt,
            repeatInterval: reminder.repeatInterval,
          };
        }
      }

      setTasks((prev) => [newTask, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah tugas.");
    }
  }

  async function handleToggle(id: string) {
    setError(null);
    try {
      const response = await fetch(`/api/tasks/${id}`, { method: "PATCH" });
      if (!response.ok) {
        throw new Error(await parseErrorMessage(response, "Gagal memperbarui tugas."));
      }
      const updated = await response.json();
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? {
                ...task,
                status: updated.status,
                completedAt: updated.completedAt ?? undefined,
              }
            : task
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui tugas.");
    }
  }

  async function handleSaveEdit(id: string, updates: EditTaskUpdates) {
    setError(null);
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: updates.title,
          description: updates.description,
        }),
      });
      if (!response.ok) {
        throw new Error(await parseErrorMessage(response, "Gagal menyimpan tugas."));
      }
      const updatedTask = await response.json();

      let reminderAt: string | undefined;
      let repeatInterval: RepeatInterval | undefined;

      if (updates.reminderAt) {
        const reminderResponse = await fetch(`/api/tasks/${id}/reminders`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            remindAt: updates.reminderAt,
            repeatInterval: updates.repeatInterval ?? "none",
          }),
        });
        if (reminderResponse.ok) {
          const reminder = await reminderResponse.json();
          reminderAt = reminder.remindAt;
          repeatInterval = reminder.repeatInterval;
        }
      } else {
        await fetch(`/api/tasks/${id}/reminders`, { method: "DELETE" });
      }

      setTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? { ...task, ...updatedTask, reminderAt, repeatInterval }
            : task
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tugas.");
    }
  }

  async function handleConfirmDelete(id: string) {
    setError(null);
    setDeletingTask(null);
    try {
      const response = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (!response.ok && response.status !== 204) {
        throw new Error(await parseErrorMessage(response, "Gagal menghapus tugas."));
      }
      setTasks((prev) => prev.filter((task) => task.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus tugas.");
    }
  }

  async function handleRemoveReminder(id: string) {
    setError(null);
    try {
      const response = await fetch(`/api/tasks/${id}/reminders`, {
        method: "DELETE",
      });
      if (!response.ok && response.status !== 204) {
        throw new Error(await parseErrorMessage(response, "Gagal menghapus pengingat."));
      }
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? { ...task, reminderAt: undefined, repeatInterval: undefined }
            : task
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus pengingat.");
    }
  }

  const belumSelesai = tasks.filter((t) => t.status === "todo");
  const selesai = tasks.filter((t) => t.status === "done");

  if (loading) {
    return (
      <p className="text-sm text-muted-foreground">Memuat tugas...</p>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <TaskSummary tasks={tasks} />

      <AddTaskForm onAdd={handleAdd} />

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Belum selesai ({belumSelesai.length})
        </h2>
        {belumSelesai.length > 0 ? (
          <ul className="space-y-2">
            {belumSelesai.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={handleToggle}
                onEdit={setEditingTask}
                onDelete={setDeletingTask}
                onRemoveReminder={handleRemoveReminder}
              />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Tidak ada tugas yang belum selesai.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Selesai ({selesai.length})
        </h2>
        {selesai.length > 0 ? (
          <ul className="space-y-2">
            {selesai.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={handleToggle}
                onEdit={setEditingTask}
                onDelete={setDeletingTask}
                onRemoveReminder={handleRemoveReminder}
              />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Belum ada tugas selesai.</p>
        )}
      </section>

      <EditTaskDialog
        task={editingTask}
        onOpenChange={(open) => {
          if (!open) setEditingTask(null);
        }}
        onSave={handleSaveEdit}
      />

      <DeleteTaskDialog
        task={deletingTask}
        onOpenChange={(open) => {
          if (!open) setDeletingTask(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
