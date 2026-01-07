// frontend/src/components/task-item.tsx
import { useState } from 'react';
import { ErrorDisplay } from '../components/error-display';
import { SuccessDisplay } from '../components/success-display';
import { LoadingSpinner } from '../components/loading-spinner';
import { ErrorHandler } from '../lib/utils/error-handler';

export interface Task {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  user_id: number;
  created_at: string;
  updated_at: string;
  due_date?: string;
}

interface TaskItemProps {
  task: Task;
  onToggleCompletion: (id: number, completed: boolean) => void;
  onDelete: (id: number) => void;
  onUpdate: (task: Task) => void;
}

export const TaskItem = ({ task, onToggleCompletion, onDelete, onUpdate }: TaskItemProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleEdit = async () => {
    setUpdating(true);
    setError('');
    setSuccess('');

    // Frontend validation: Check if the current user can edit this task
    const token = localStorage.getItem('auth_token');
    if (!token) {
      setError('You must be logged in to edit tasks');
      setUpdating(false);
      return;
    }

    // Validate inputs
    if (!editTitle.trim()) {
      setError('Title is required');
      setUpdating(false);
      return;
    }

    if (editTitle.trim().length > 200) {
      setError('Title must be 200 characters or less');
      setUpdating(false);
      return;
    }

    if (editDescription.trim().length > 1000) {
      setError('Description must be 1000 characters or less');
      setUpdating(false);
      return;
    }

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tasks/${task.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim(),
        }),
      });

      if (response.ok) {
        const updatedTask = await response.json();
        onUpdate(updatedTask);
        setIsEditing(false);
        setSuccess('Task updated successfully!');

        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const errorData = await response.json();
        const handledError = ErrorHandler.handle(errorData, 'Failed to update task');
        setError(handledError.message);
        ErrorHandler.logError(errorData, 'Task update error');
      }
    } catch (err) {
      const handledError = ErrorHandler.handle(err, 'Failed to update task');
      setError(handledError.message);
      ErrorHandler.logError(err, 'Task update error');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this task?')) {
      return;
    }

    setDeleting(true);
    setError('');
    setSuccess('');

    try {
      // Frontend validation: Check if the current user can delete this task
      const token = localStorage.getItem('auth_token');
      if (!token) {
        setError('You must be logged in to delete tasks');
        setDeleting(false);
        return;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tasks/${task.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        onDelete(task.id);
        setSuccess('Task deleted successfully!');

        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const errorData = await response.json();
        const handledError = ErrorHandler.handle(errorData, 'Failed to delete task');
        setError(handledError.message);
        ErrorHandler.logError(errorData, 'Task deletion error');
      }
    } catch (err) {
      const handledError = ErrorHandler.handle(err, 'Failed to delete task');
      setError(handledError.message);
      ErrorHandler.logError(err, 'Task deletion error');
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  return (
    <li className="bg-white px-4 py-4 border border-gray-200 rounded-md shadow-sm">
      {isEditing ? (
        <div className="space-y-3">
          <SuccessDisplay message={success} onClose={() => setSuccess('')} />
          <ErrorDisplay error={error} onClose={() => setError('')} />
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="form-input w-full"
            maxLength={200}
          />
          <textarea
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            className="form-input w-full"
            rows={2}
            maxLength={1000}
          />
          <div className="flex flex-col sm:flex-row sm:space-x-2 space-y-2 sm:space-y-0">
            <button
              onClick={handleEdit}
              disabled={updating}
              className="btn-primary flex items-center justify-center"
            >
              {updating ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span className="ml-2">Saving...</span>
                </>
              ) : (
                'Save'
              )}
            </button>
            <button
              onClick={() => setIsEditing(false)}
              disabled={updating}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
          <div className="flex items-start min-w-0 flex-1">
            <input
              type="checkbox"
              checked={task.completed}
              onChange={() => onToggleCompletion(task.id, task.completed)}
              className="h-5 w-5 text-indigo-600 border-gray-300 rounded mt-0.5 flex-shrink-0"
            />
            <div className="ml-3 min-w-0 flex-1">
              <p className={`break-words ${task.completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                {task.title}
              </p>
              {task.description && (
                <p className={`text-sm mt-1 break-words ${task.completed ? 'text-gray-400' : 'text-gray-500'}`}>
                  {task.description}
                </p>
              )}
              <div className="flex flex-wrap gap-x-2 gap-y-1 mt-2 text-xs text-gray-500">
                {task.due_date && (
                  <span className="inline-flex items-center">
                    <svg className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Due: {formatDate(task.due_date)}
                  </span>
                )}
                <span className="inline-flex items-center">
                  <svg className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Created: {formatDate(task.created_at)}
                </span>
              </div>
            </div>
          </div>
          <div className="flex justify-start md:justify-end space-x-2 mt-2 md:mt-0">
            <button
              onClick={() => setIsEditing(true)}
              disabled={deleting}
              className="text-sm text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="text-sm text-red-600 hover:text-red-800 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors flex items-center"
            >
              {deleting ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span className="ml-1">Deleting...</span>
                </>
              ) : (
                'Delete'
              )}
            </button>
          </div>
        </div>
      )}
      {(success || error) && !isEditing && (
        <div className="mt-2">
          <SuccessDisplay message={success} onClose={() => setSuccess('')} />
          <ErrorDisplay error={error} onClose={() => setError('')} />
        </div>
      )}
    </li>
  );
};