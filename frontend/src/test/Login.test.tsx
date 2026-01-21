import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Login from '../pages/Login'
import { AuthProvider } from '../context/AuthContext'
import api from '../api'

// Mock the api module
vi.mock('../api', () => ({
    default: {
        post: vi.fn()
    }
}))

// Mock useNavigate
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom')
    return {
        ...actual,
        useNavigate: () => mockNavigate
    }
})

const renderLogin = () => {
    return render(
        <BrowserRouter>
            <AuthProvider>
                <Login />
            </AuthProvider>
        </BrowserRouter>
    )
}

describe('Login Page', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        localStorage.clear()
    })

    it('should render login form with email and password fields', () => {
        renderLogin()

        // Check for heading
        expect(screen.getByText('Welcome Back')).toBeInTheDocument()

        // Check for email input by placeholder
        expect(screen.getByPlaceholderText('Enter your email')).toBeInTheDocument()

        // Check for password input by placeholder
        expect(screen.getByPlaceholderText('Enter your password')).toBeInTheDocument()

        // Check for submit button
        expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    })

    it('should update input values when typing', () => {
        renderLogin()

        const emailInput = screen.getByPlaceholderText('Enter your email') as HTMLInputElement
        const passwordInput = screen.getByPlaceholderText('Enter your password') as HTMLInputElement

        fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
        fireEvent.change(passwordInput, { target: { value: 'password123' } })

        expect(emailInput.value).toBe('test@example.com')
        expect(passwordInput.value).toBe('password123')
    })

    it('should call api.post on form submission', async () => {
        const mockToken = 'mock-jwt-token'
        const mockResponse = {
            data: {
                access_token: mockToken,
                token_type: 'bearer'
            }
        }

        vi.mocked(api.post).mockResolvedValueOnce(mockResponse)

        renderLogin()

        const emailInput = screen.getByPlaceholderText('Enter your email')
        const passwordInput = screen.getByPlaceholderText('Enter your password')
        const loginButton = screen.getByRole('button', { name: /sign in/i })

        fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
        fireEvent.change(passwordInput, { target: { value: 'Password123' } })
        fireEvent.click(loginButton)

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith(
                '/auth/token',
                expect.any(FormData)
            )
        })
    })

    it('should display error message on login failure', async () => {
        const mockError = {
            response: {
                data: {
                    detail: 'Invalid credentials'
                }
            }
        }

        vi.mocked(api.post).mockRejectedValueOnce(mockError)

        renderLogin()

        const emailInput = screen.getByPlaceholderText('Enter your email')
        const passwordInput = screen.getByPlaceholderText('Enter your password')
        const loginButton = screen.getByRole('button', { name: /sign in/i })

        fireEvent.change(emailInput, { target: { value: 'wrong@example.com' } })
        fireEvent.change(passwordInput, { target: { value: 'wrongpass' } })
        fireEvent.click(loginButton)

        await waitFor(() => {
            expect(screen.getByText(/invalid email or password/i)).toBeInTheDocument()
        })
    })

    it('should have link to registration page', () => {
        renderLogin()

        const registerLink = screen.getByText(/create account/i)
        expect(registerLink).toBeInTheDocument()
        expect(registerLink.closest('a')).toHaveAttribute('href', '/register')
    })

    it('should disable button while loading', async () => {
        vi.mocked(api.post).mockImplementation(() => new Promise(() => { })) // Never resolves

        renderLogin()

        const emailInput = screen.getByPlaceholderText('Enter your email')
        const passwordInput = screen.getByPlaceholderText('Enter your password')
        const loginButton = screen.getByRole('button', { name: /sign in/i })

        fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
        fireEvent.change(passwordInput, { target: { value: 'Password123' } })
        fireEvent.click(loginButton)

        await waitFor(() => {
            expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled()
        })
    })
})
