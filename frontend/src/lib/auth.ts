// frontend/src/lib/auth.ts
// Mock auth client since we removed better-auth

// Define mock types
export interface User {
  id: number;
  email: string;
  is_active: boolean;
}

export interface Session {
  user: User | null;
  expiresAt: Date | null;
}

// Mock auth client implementation
export const authClient = {
  signIn: async (provider: string) => {
    // Mock implementation
    console.log(`Mock sign in with ${provider}`);
    return { user: null, error: null };
  },
  signOut: async () => {
    // Mock implementation
    console.log('Mock sign out');
    return { error: null };
  },
  getSession: async () => {
    // Mock implementation
    return { user: null, expiresAt: null, error: null };
  }
};