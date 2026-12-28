import { useState, type FormEvent } from 'react';
import { addTodo, clearCompleted, toggleTodo, type Todo } from './lib/todos';
import './App.css';

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [text, setText] = useState('');
  const remaining = todos.filter((todo) => !todo.done).length;
  const completed = todos.length - remaining;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim()) {
      return;
    }
    setTodos((current) => addTodo(current, text));
    setText('');
  }

  return (
    <main className="page">
      <section className="card" aria-labelledby="app-title">
        <header className="card-header">
          <p className="eyebrow">GitHub Actions CI Lab</p>
          <h1 id="app-title">待办清单</h1>
          <p className="subtitle">一个用来验证 Lint、Typecheck 与单元测试的最小前端项目。</p>
        </header>

        <form className="todo-form" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="new-todo">
            新任务
          </label>
          <input
            id="new-todo"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="例如：写 CI 配置"
            autoComplete="off"
          />
          <button type="submit">添加</button>
        </form>

        {todos.length === 0 ? (
          <p className="empty">还没有任务，先添加一项吧。</p>
        ) : (
          <ul className="todo-list">
            {todos.map((todo) => (
              <li key={todo.id} className={todo.done ? 'todo done' : 'todo'}>
                <label>
                  <input
                    type="checkbox"
                    checked={todo.done}
                    aria-label={`完成 ${todo.text}`}
                    onChange={() => setTodos((current) => toggleTodo(current, todo.id))}
                  />
                  <span>{todo.text}</span>
                </label>
              </li>
            ))}
          </ul>
        )}

        <footer className="summary">
          <div className="summary-stats">
            <span>剩余 {remaining} 项</span>
            <span>已完成 {completed} 项</span>
          </div>
          {completed > 0 && (
            <button
              type="button"
              className="clear-button"
              onClick={() => setTodos((current) => clearCompleted(current))}
            >
              清除已完成
            </button>
          )}
        </footer>
      </section>
    </main>
  );
}
