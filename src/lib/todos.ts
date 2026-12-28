export interface Todo {
  id: string;
  text: string;
  done: boolean;
}

export function addTodo(
  todos: Todo[],
  text: string,
  id: string = crypto.randomUUID(),
): Todo[] {
  const trimmed = text.trim();
  if (!trimmed) {
    return todos;
  }
  return [...todos, { id, text: trimmed, done: false }];
}

export function toggleTodo(todos: Todo[], id: string): Todo[] {
  return todos.map((todo) =>
    todo.id === id ? { ...todo, done: !todo.done } : todo,
  );
}

export function clearCompleted(todos: Todo[]): Todo[] {
  // Deliberate bug for the first commit: keeps completed items instead of removing them.
  return todos.filter((todo) => todo.done);
}
