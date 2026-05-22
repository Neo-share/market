import '@testing-library/jest-dom'
;(process.env as { NODE_ENV?: string }).NODE_ENV = 'test'
const testAuthSecret = 'test-secret-test-secret-test-secret'
process.env.AUTH_SECRET ??= process.env.NEXTAUTH_SECRET ?? testAuthSecret
process.env.NEXTAUTH_SECRET ??= process.env.AUTH_SECRET
process.env.NEXTAUTH_URL ??= 'http://localhost:3000'
process.env.NEXT_PUBLIC_API_BASE_URL ??= 'http://localhost:3001'
