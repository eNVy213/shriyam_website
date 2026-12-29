'use server'

import { prisma } from '@/lib/db'
import { getSession, createSession, createUser, authenticateUser, destroySession } from '@/lib/auth'
import { registerSchema, loginSchema, updateProfileSchema } from '@/lib/validations'
import { checkRateLimit } from '@/lib/api-utils'
import { revalidatePath } from 'next/cache'

export async function registerAction(formData: FormData) {
  const raw = {
    firstName: formData.get('firstName') as string,
    lastName: formData.get('lastName') as string,
    email: formData.get('email') as string,
    phone: (formData.get('phone') as string) || undefined,
    password: formData.get('password') as string,
  }

  const result = registerSchema.safeParse(raw)
  if (!result.success) {
    return { success: false, error: 'Validation failed', errors: result.error.flatten().fieldErrors }
  }

  const normalizedEmail = result.data.email.toLowerCase().trim()
  if (!checkRateLimit(`register:${normalizedEmail}`, 5, 15 * 60 * 1000)) {
    return { success: false, error: 'Too many registration attempts. Please try again later.' }
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existing) {
      return { success: false, error: 'An account with this email already exists' }
    }

    if (result.data.phone) {
      const phoneExists = await prisma.user.findUnique({
        where: { phone: result.data.phone },
      })
      if (phoneExists) {
        return { success: false, error: 'An account with this phone number already exists' }
      }
    }

    const user = await createUser(result.data)
    await createSession(user.id)

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (error) {
    console.error('Registration error:', error)
    return { success: false, error: 'Registration failed. Please try again.' }
  }
}

export async function loginAction(formData: FormData) {
  const raw = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const result = loginSchema.safeParse(raw)
  if (!result.success) {
    return { success: false, error: 'Invalid email or password' }
  }

  const normalizedEmail = result.data.email.toLowerCase().trim()
  if (!checkRateLimit(`login:${normalizedEmail}`, 10, 15 * 60 * 1000)) {
    return { success: false, error: 'Too many login attempts. Please try again in a few minutes.' }
  }

  try {
    const user = await authenticateUser(normalizedEmail, result.data.password)
    if (!user) {
      return { success: false, error: 'Invalid email or password' }
    }

    await createSession(user.id)

    revalidatePath('/', 'layout')
    return { success: true, role: user.role }
  } catch (error) {
    console.error('Login error:', error)
    return { success: false, error: 'Login failed. Please try again.' }
  }
}

export async function logoutAction() {
  await destroySession()
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateProfileAction(formData: FormData) {
  const user = await getSession()
  if (!user) {
    return { success: false, error: 'Not authenticated' }
  }

  const raw = {
    firstName: (formData.get('firstName') as string) || undefined,
    lastName: (formData.get('lastName') as string) || undefined,
    phone: (formData.get('phone') as string)?.trim() || null,
  }

  const result = updateProfileSchema.safeParse(raw)
  if (!result.success) {
    return { success: false, error: 'Validation failed', errors: result.error.flatten().fieldErrors }
  }

  try {
    if (result.data.phone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone: result.data.phone },
      })
      if (existingPhone && existingPhone.id !== user.id) {
        return { success: false, error: 'This mobile number is already used by another account' }
      }
    }

    await prisma.user.update({
      where: { id: user.id },
      data: result.data,
    })

    revalidatePath('/account')
    revalidatePath('/', 'layout')
    return { success: true }
  } catch (error) {
    console.error('Profile update error:', error)
    return { success: false, error: 'Update failed. Please try again.' }
  }
}

export async function getSessionAction() {
  return getSession()
}
