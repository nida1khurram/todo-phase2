// frontend/src/app/tasks/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { TaskItem } from '../../components/task-item';
import { TaskForm } from '../../components/task-form';
import { ErrorDisplay } from '../../components/error-display';
import { SuccessDisplay } from '../../components/success-display';
import { LoadingSpinner } from '../../components/loading-spinner';
import { ErrorHandler } from '../../lib/utils/error-handler';
import { taskApi, CreateTaskData, UpdateTaskData } from '../../lib/api/tasks';

interface Task {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  user_id: number;
  created_at: string;
  updated_at: string;
  due_date?: string;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

  useEffect(() => {
    // Check if user is authenticated
    const token = localStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
      return;
    }

    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);

      const tasks = await taskApi.getAll();
      setTasks(tasks);
    } catch (err: any) {
      if (err.message && err.message.includes('401')) {
        // Token expired or invalid, redirect to login
        router.push('/login');
        return;
      }

      const handledError = ErrorHandler.handle(err, 'Failed to fetch tasks');
      setError(handledError.message);
      ErrorHandler.logError(err, 'Fetch tasks error');
    } finally {
      setLoading(false);
    }
  };

  const handleTaskCreated = (newTask: Task) => {
    setTasks([newTask, ...tasks]);
  };

  // Optimistic creation of a task
  const createTaskOptimistically = async (taskData: Omit<Task, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    // Create a temporary task with a temporary ID
    const tempId = -(Date.now()); // Use negative timestamp to distinguish from real IDs
    const tempTask: Task = {
      id: tempId,
      ...taskData,
      user_id: 0, // Will be set by backend
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Optimistically add the task to the list
    setTasks([tempTask, ...tasks]);

    try {
      const createdTask = await taskApi.create(taskData as CreateTaskData);
      // Replace the temporary task with the actual one
      setTasks(tasks.map(task =>
        task.id === tempId ? createdTask : task
      ));
      setSuccess('Task created successfully!');

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const handledError = ErrorHandler.handle(err, 'Failed to create task');
      setError(handledError.message);
      // Remove the optimistic task
      setTasks(tasks.filter(task => task.id !== tempId));
      ErrorHandler.logError(err, 'Task creation error');
    }
  };

  const handleTaskUpdated = (updatedTask: Task) => {
    setTasks(tasks.map(task => task.id === updatedTask.id ? updatedTask : task));
  };

  // Optimistic deletion of a task
  const deleteTaskOptimistically = async (taskId: number) => {
    // Find the task to be deleted
    const taskToDelete = tasks.find(task => task.id === taskId);
    if (!taskToDelete) return;

    // Optimistically remove the task from the list
    setTasks(tasks.filter(task => task.id !== taskId));
    setSuccess('Task deleted successfully!');

    // Clear success message after 3 seconds
    setTimeout(() => setSuccess(''), 3000);

    try {
      await taskApi.delete(taskId);
    } catch (err: any) {
      const handledError = ErrorHandler.handle(err, 'Failed to delete task');
      setError(handledError.message);
      // Restore the task on error
      setTasks([...tasks, taskToDelete]);
      ErrorHandler.logError(err, 'Task deletion error');
    }
  };

  const toggleTaskCompletion = async (taskId: number, completed: boolean) => {
    // Optimistically update the task status
    setTasks(tasks.map(task =>
      task.id === taskId ? { ...task, completed: !completed } : task
    ));

    try {
      const updatedTask = await taskApi.toggleCompletion(taskId, completed);
      // Update with the server response to ensure consistency
      setTasks(tasks.map(task =>
        task.id === taskId ? updatedTask : task
      ));
      setSuccess(`Task ${!completed ? 'completed' : 'marked as incomplete'} successfully!`);

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const handledError = ErrorHandler.handle(err, 'Failed to update task');
      setError(handledError.message);
      // Revert the optimistic update on error
      setTasks(tasks.map(task =>
        task.id === taskId ? { ...task, completed: completed } : task
      ));
      ErrorHandler.logError(err, 'Task completion update error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container">
          <div className="card flex items-center justify-center h-64">
            <LoadingSpinner size="lg" text="Loading tasks..." />
          </div>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      // Use the auth API client to logout
      const { authAPI } = await import('../../lib/api/auth');
      await authAPI.logout();

      // Redirect to login page after logout
      router.push('/login');
    } catch (err: any) {
      console.error('Logout error:', err);
      // Even if there's an error, clear local storage and redirect to login
      localStorage.removeItem('auth_token');
      document.cookie = 'auth_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
      router.push('/login');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8">
      <div className="container max-w-4xl">
        <div className="card">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">My Tasks</h1>
            <button
              onClick={handleLogout}
              className="btn-secondary px-4 py-2 text-sm"
            >
              Sign Out
            </button>
          </div>

          <SuccessDisplay message={success} onClose={() => setSuccess('')} />
          <ErrorDisplay error={error} onClose={() => setError('')} />

          <TaskForm onTaskCreated={(taskData) => createTaskOptimistically(taskData)} />

          <div className="mt-6 sm:mt-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
              <h2 className="text-lg font-medium text-gray-900">Task List</h2>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
                  {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
                </span>
                <button
                  onClick={fetchTasks}
                  className="btn-secondary px-3 py-1 text-xs"
                  title="Refresh tasks"
                >
                  🔁
                </button>
              </div>
            </div>
            {tasks.length === 0 ? (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No tasks</h3>
                <p className="mt-1 text-sm text-gray-500">Get started by creating a new task.</p>
              </div>
            ) : (
              <ul className="space-y-3 sm:space-y-4">
                {tasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggleCompletion={toggleTaskCompletion}
                    onDelete={deleteTaskOptimistically}
                    onUpdate={handleTaskUpdated}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}