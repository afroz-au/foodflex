import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useLocation } from "wouter";
import { useToast } from "./use-toast";
import { loginUser, registerUser, logoutUser, getCurrentUser } from "@/lib/auth";

interface User {
  id: string;
  email: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, role: "customer" | "vendor") => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Initialize auth state from localStorage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = localStorage.getItem("auth_token");
        if (storedToken) {
          const userData = await getCurrentUser(storedToken);
          setUser(userData);
          setToken(storedToken);
        }
      } catch (error) {
        // Clear invalid token
        localStorage.removeItem("auth_token");
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const { user: userData, token: authToken } = await loginUser(email, password);
      setUser(userData);
      setToken(authToken);
      localStorage.setItem("auth_token", authToken);
      
      toast({
        title: "Welcome back!",
        description: `Signed in as ${userData.email}`,
      });
    } catch (error: any) {
      throw new Error(error.message || "Login failed");
    }
  };

  const register = async (email: string, password: string, role: "customer" | "vendor") => {
    try {
      const { user: userData, token: authToken } = await registerUser(email, password, role);
      setUser(userData);
      setToken(authToken);
      localStorage.setItem("auth_token", authToken);
      
      toast({
        title: "Account created!",
        description: `Welcome to FoodFlex, ${userData.email}`,
      });
    } catch (error: any) {
      throw new Error(error.message || "Registration failed");
    }
  };

  const logout = async () => {
    try {
      if (token) {
        await logoutUser(token);
      }
    } catch (error) {
      // Continue with logout even if API call fails
      console.error("Logout API call failed:", error);
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem("auth_token");
      setLocation("/");
      
      toast({
        title: "Signed out",
        description: "You have been successfully signed out",
      });
    }
  };

  const value: AuthContextType = {
    user,
    token,
    login,
    register,
    logout,
    isLoading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
