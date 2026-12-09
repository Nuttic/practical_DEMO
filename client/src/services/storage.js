const USER_KEY = 'footwear_current_user'

export function getSavedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveUser(user) {
  if (!user) {
    localStorage.removeItem(USER_KEY)
    return
  }
  const cleanUser = {
    id: user.id,
    login: user.login,
    fullName: user.fullName,
    role: user.role,
  }
  localStorage.setItem(USER_KEY, JSON.stringify(cleanUser))
}

export function clearSavedUser() {
  localStorage.removeItem(USER_KEY)
}