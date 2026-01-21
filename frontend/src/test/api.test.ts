import { describe, it, expect } from 'vitest'
import api from '../api'

describe('API Configuration', () => {
    it('should have correct base URL', () => {
        expect(api.defaults.baseURL).toBe('http://localhost:8000')
    })

    it('should be an axios instance', () => {
        expect(api).toBeDefined()
        expect(typeof api.get).toBe('function')
        expect(typeof api.post).toBe('function')
        expect(typeof api.put).toBe('function')
        expect(typeof api.delete).toBe('function')
    })
})
