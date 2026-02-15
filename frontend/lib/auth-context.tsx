"use client"

import React, { createContext, useContext, useState, useCallback } from "react"
import { useRouter } from "next/navigation"

interface User {
  email: string
  name: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const router = useRouter()

  const login = useCallback(
    async (email: string, _password: string) => {
      // Simulated login - replace with real API call
      await new Promise((resolve) => setTimeout(resolve, 800))
      const name = email.split("@")[0]
      setUser({ email, name })
      router.push("/dashboard")
    },
    [router]
  )

  const signup = useCallback(
    async (email: string, _password: string) => {
      // Simulated signup - replace with real API call
      await new Promise((resolve) => setTimeout(resolve, 800))
      const name = email.split("@")[0]
      setUser({ email, name })
      router.push("/dashboard")
    },
    [router]
  )

  const logout = useCallback(() => {
    setUser(null)
    router.push("/")
  }, [router])

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
