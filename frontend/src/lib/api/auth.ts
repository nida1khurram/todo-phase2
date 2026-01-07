// frontend/src/lib/api/auth.ts
interface User {
  id: number;
  email: string;
  is_active: boolean;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData {
  email: string;
  password: string;
}

interface LoginResponse {
  access_token: string;
  token_type: string;
}

class AuthAPI {
  async register(data: RegisterData): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || 'Registration failed');
    }

    return response.json();
  }

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || 'Login failed');
    }

    return response.json();
  }

  async logout(): Promise<void> {
    try {
      // Call backend logout endpoint if available
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          'Content-Type': 'application/json',
        },
      });
    } catch (error) {
      console.error('Backend logout failed:', error);
      // Continue with frontend cleanup even if backend logout fails
    }

    // Clear the auth token from localStorage
    localStorage.removeItem('auth_token');

    // Also remove the auth token cookie if it exists
    document.cookie = 'auth_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
  }

  async initiateGoogleLogin(): Promise<string> {
    // Initiate Google OAuth flow and get the auth URL
    const response = await fetch(`${API_BASE_URL}/auth/google/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || 'Failed to initiate Google login');
    }

    const data = await response.json();
    return data.auth_url; // Return the Google auth URL
  }

  isAuthenticated(): boolean {
    // Check if there's a token in localStorage
    const token = localStorage.getItem('auth_token');
    return !!token;
  }

  getAuthToken(): string | null {
    return localStorage.getItem('auth_token');
  }
}

export const authAPI = new AuthAPI();