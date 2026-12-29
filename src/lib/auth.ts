import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { prisma } from './db'
import { hashPassword, verifyPassword, generateToken } from './crypto'
import type { User, UserRole } from '@prisma/client'

const SESSION_COOKIE_NAME = 'shriyam_session'
const SESSION_MAX_AGE = 30 * 24 * 60 * 60 * 1000 // 30 days

export type SessionUser = {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  role: UserRole
  isActive: boolean
}

export async function createUser(data: {
  email: string
  password: string
  firstName: string
  lastName: string
  phone?: string
  role?: UserRole
}) {
  const passwordHash = await hashPassword(data.password)
  
  return prisma.user.create({
    data: {
      email: data.email.toLowerCase().trim(),
      passwordHash,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phone: data.phone?.trim(),
      role: data.role || 'CUSTOMER',
    },
  })
}

export async function authenticateUser(email: string, password: string): Promise<User | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  })
  
  if (!user || !user.isActive) return null
  
  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) return null
  
  return user
}

export async function createSession(userId: string, request?: Request): Promise<string> {
  const token = generateToken()
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE)
  
  await prisma.session.create({
    data: {
      userId,
      token,
      expiresAt,
      ipAddress: request?.headers?.get('x-forwarded-for') || undefined,
      userAgent: request?.headers?.get('user-agent') || undefined,
    },
  })

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE / 1000,
    path: '/',
  })
  
  return token
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  
  if (!token) return null
  
  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  })
  
  if (!session || session.expiresAt < new Date()) {
    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {})
    }
    return null
  }
  
  if (!session.user.isActive) return null
  
  return {
    id: session.user.id,
    email: session.user.email,
    firstName: session.user.firstName,
    lastName: session.user.lastName,
    phone: session.user.phone,
    role: session.user.role,
    isActive: session.user.isActive,
  }
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getSession()
  if (!user) {
    throw new Error('Authentication required')
  }
  return user
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireAuth()
  if (user.role !== 'SUPER_ADMIN' && user.role !== 'STAFF') {
    throw new Error('Admin access required')
  }
  return user
}

export async function requireAdminPage(): Promise<SessionUser> {
  const user = await getSession()
  if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'STAFF')) {
    redirect('/login')
  }
  return user
}

export async function requireSuperAdmin(): Promise<SessionUser> {
  const user = await requireAuth()
  if (user.role !== 'SUPER_ADMIN') {
    throw new Error('Super admin access required')
  }
  return user
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  
  if (token) {
    await prisma.session.deleteMany({ where: { token } }).catch(() => {})
  }
  
  cookieStore.delete(SESSION_COOKIE_NAME)
}

export async function getExistingGuestSessionId(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get('guest_session')?.value || null
}

export async function getGuestSessionId(): Promise<string> {
  const cookieStore = await cookies()
  let sessionId = cookieStore.get('guest_session')?.value
  
  if (!sessionId) {
    sessionId = generateToken()
    cookieStore.set('guest_session', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    })
  }
  
  return sessionId
}
