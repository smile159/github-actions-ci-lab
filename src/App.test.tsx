import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('adds a task and toggles it as done', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('还没有任务，先添加一项吧。')).toBeInTheDocument();

    await user.type(screen.getByLabelText('新任务'), '写 CI 配置');
    await user.click(screen.getByRole('button', { name: '添加' }));

    expect(screen.getByText('写 CI 配置')).toBeInTheDocument();
    expect(screen.getByText('剩余 1 项')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: '完成 写 CI 配置' }));

    expect(screen.getByText('剩余 0 项')).toBeInTheDocument();
    expect(screen.getByText('已完成 1 项')).toBeInTheDocument();
  });

  it('ignores an empty task', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '添加' }));

    expect(screen.getByText('还没有任务，先添加一项吧。')).toBeInTheDocument();
    expect(screen.getByText('剩余 0 项')).toBeInTheDocument();
  });

  it('clears only completed tasks', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('新任务'), '写 CI 配置');
    await user.click(screen.getByRole('button', { name: '添加' }));
    await user.type(screen.getByLabelText('新任务'), '补充文档');
    await user.click(screen.getByRole('button', { name: '添加' }));

    await user.click(screen.getByRole('checkbox', { name: '完成 写 CI 配置' }));
    await user.click(screen.getByRole('button', { name: '清除已完成' }));

    expect(screen.queryByText('写 CI 配置')).not.toBeInTheDocument();
    expect(screen.getByText('补充文档')).toBeInTheDocument();
    expect(screen.getByText('剩余 1 项')).toBeInTheDocument();
    expect(screen.getByText('已完成 0 项')).toBeInTheDocument();
  });
});
