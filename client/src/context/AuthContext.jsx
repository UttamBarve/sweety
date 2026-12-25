import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  loginUser,
  registerUser,
  getCurrentUser,
} from "../api/auth.api.js";

import {
  getStoredToken,
  storeToken,
  clearToken,
} from "../api/axios.js";

import { getErrorMessage } from "../utils/error.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setSessionError("");
      setLoading(false);
    };

    window.addEventListener(
      "sweety:unauthorized",
      handleUnauthorized
    );

    return () => {
      window.removeEventListener(
        "sweety:unauthorized",
        handleUnauthorized
      );
    };
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const token = getStoredToken();

      setSessionError("");

      if (!token) {
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const currentUser = await getCurrentUser();

        if (active && getStoredToken() === token) {
          setUser(currentUser);
        }
      } catch (error) {
        if (active && getStoredToken() === token) {
          setSessionError(
            getErrorMessage(
              error,
              "Unable to restore your session."
            )
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, [retryCount]);

  const register = async (credentials) => {
    return registerUser(credentials);
  };

  const login = async (credentials) => {
    const data = await loginUser(credentials);

    storeToken(data.token);
    setUser(data.user);
    setSessionError("");
  };

  const logout = () => {
    clearToken();

    setUser(null);
    setSessionError("");
    setLoading(false);
  };

  const retrySession = () => {
    setRetryCount((previous) => previous + 1);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionError,
        register,
        login,
        logout,
        retrySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};