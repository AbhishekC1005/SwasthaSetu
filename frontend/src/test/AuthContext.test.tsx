import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider, useAuth } from '../context/AuthContext'

// Helper to render with auth context
const renderWithAuth = (ui: React.ReactElement) => {
    return render(
        <BrowserRouter>
            <AuthProvider>{ui}</AuthProvider>
        </BrowserRouter>
    )
}

describe('AuthContext', () => {
    beforeEach(() => {
        localStorage.clear()
        vi.clearAllMocks()
    })

    it('should provide initial auth state as not authenticated', () => {
        const TestComponent = () => {
            const { isAuthenticated, user } = useAuth()
            return (
                <div>
                    <span data-testid="is-authenticated">{String(isAuthenticated)}</span>
                    <span data-testid="user">{user ? 'User exists' : 'No user'}</span>
                </div>
            )
        }

        renderWithAuth(<TestComponent />)

        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false')
        expect(screen.getByTestId('user')).toHaveTextContent('No user')
    })

    it('should handle login by setting token', async () => {
        const TestComponent = () => {
            const { isAuthenticated, login } = useAuth()

            const handleLogin = () => {
                const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0ZXN0QGV4YW1wbGUuY29tIiwicm9sZSI6ImRvY3RvciIsImlkIjoiNDU2In0.test'
                login(mockToken)
            }

            return (
                <div>
                    <span data-testid="is-authenticated">{String(isAuthenticated)}</span>
                    <button onClick={handleLogin} data-testid="login-btn">Login</button>
                </div>
            )
        }

        const { getByTestId } = renderWithAuth(<TestComponent />)

        expect(getByTestId('is-authenticated')).toHaveTextContent('false')

        const loginBtn = getByTestId('login-btn')
        loginBtn.click()

        await waitFor(() => {
            expect(getByTestId('is-authenticated')).toHaveTextContent('true')
        }, { timeout: 3000 })
    })

    it('should provide auth context to children', () => {
        const TestComponent = () => {
            const auth = useAuth()
            return <div data-testid="has-auth">{auth ? 'Has Auth' : 'No Auth'}</div>
        }

        renderWithAuth(<TestComponent />)

        expect(screen.getByTestId('has-auth')).toHaveTextContent('Has Auth')
    })

    it('should expose login and logout functions', () => {
        const TestComponent = () => {
            const { login, logout } = useAuth()
            return (
                <div>
                    <span data-testid="has-login">{typeof login === 'function' ? 'true' : 'false'}</span>
                    <span data-testid="has-logout">{typeof logout === 'function' ? 'true' : 'false'}</span>
                </div>
            )
        }

        renderWithAuth(<TestComponent />)

        expect(screen.getByTestId('has-login')).toHaveTextContent('true')
        expect(screen.getByTestId('has-logout')).toHaveTextContent('true')
    })
})
