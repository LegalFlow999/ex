
import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, ClientUser, LoginRequest, ClientLoginRequest, SignupRequest } from '../types';
import { loginUser, loginClient, signupUser } from '../services/api';

interface AuthContextType {
  user: User | ClientUser | null;
  loading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  loginAsClient: (data: ClientLoginRequest) => Promise<void>;
  signup: (data: SignupRequest) => Promise<void>;
  logout: () => void;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | ClientUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check local storage for existing session
    const storedUser = localStorage.getItem('rehab_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (data: LoginRequest) => {
    try {
      const response = await loginUser(data);
      if (response.success && response.user) {
        const u = response.user as User;
        if (u.status !== 'approved') {
          throw new Error("관리자 승인 대기 중입니다.");
        }
        setUser(u);
        localStorage.setItem('rehab_user', JSON.stringify(u));
      } else {
        throw new Error(response.message || "로그인 실패");
      }
    } catch (e) {
      throw e;
    }
  };

  const loginAsClient = async (data: ClientLoginRequest) => {
      try {
          const response = await loginClient(data);
          if (response.success && response.user) {
              const u = response.user as ClientUser;
              setUser(u);
              localStorage.setItem('rehab_user', JSON.stringify(u));
          } else {
              throw new Error(response.message || "로그인 실패");
          }
      } catch (e) {
          throw e;
      }
  }

  const signup = async (data: SignupRequest) => {
    try {
      const response = await signupUser(data);
      if (!response.success) {
        throw new Error(response.message || "회원가입 실패");
      }
    } catch (e) {
      throw e;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('rehab_user');
  };

  const isAdmin = (user as User)?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, loading, login, loginAsClient, signup, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
