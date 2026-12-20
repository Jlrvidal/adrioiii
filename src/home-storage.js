import { normalizeHome } from './home-data.js?v=4.4.0'

// Solo se persiste un sobre autenticado de tamaño fijo. Se usa Web Crypto
// del navegador y nunca se conserva la frase ni la clave derivada.
const encoder = new TextEncoder()
const additionalData = encoder.encode('adrioiii/home/v1')
const plainSize = 192
export const homeKey = 'adrio:home:v1'
async function derive(phrase, salt) {
  const bytes = encoder.encode(phrase)
  try {
    const base = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, [
      'deriveKey',
    ])
    return await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    )
  } finally {
    bytes.fill(0)
  }
}
export async function sealHome(value, phrase) {
  if (
    typeof phrase !== 'string' ||
    phrase.trim().length < 14 ||
    phrase.length > 256
  )
    throw Error('Frase no válida')
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12))
  const raw = encoder.encode(
    JSON.stringify(normalizeHome(value)).padEnd(plainSize),
  )
  try {
    if (raw.length !== plainSize) throw Error()
    const result = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData },
      await derive(phrase, salt),
      raw,
    )
    return btoa(String.fromCharCode(...salt, ...iv, ...new Uint8Array(result)))
  } finally {
    raw.fill(0)
  }
}
export async function unsealHome(data, phrase) {
  if (
    typeof data !== 'string' ||
    data.length > 360 ||
    typeof phrase !== 'string' ||
    phrase.length > 256
  )
    throw Error()
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
  if (bytes.length !== 28 + plainSize + 16) throw Error()
  const key = await derive(phrase, bytes.slice(0, 16))
  const plain = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(16, 28), additionalData },
      key,
      bytes.slice(28),
    ),
  )
  try {
    return normalizeHome(JSON.parse(new TextDecoder().decode(plain)))
  } finally {
    plain.fill(0)
  }
}
