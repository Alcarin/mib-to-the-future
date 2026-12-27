import { z } from 'zod'

/**
 * Validation schema for SNMP host settings.
 */
export const hostConfigSchema = z.object({
  address: z.string().trim().min(1, 'Host address is required.'),
  port: z.coerce.number().int().min(1).max(65535),
  version: z.enum(['v1', 'v2c', 'v3']),
  community: z.string().optional().default('public'),
  writeCommunity: z.string().optional().default(''),
  contextName: z.string().optional().default(''),
  securityLevel: z.enum(['', 'noAuthNoPriv', 'authNoPriv', 'authPriv']).optional().default(''),
  securityUsername: z.string().optional().default(''),
  authProtocol: z.string().optional().default(''),
  authPassword: z.string().optional().default(''),
  privProtocol: z.string().optional().default(''),
  privPassword: z.string().optional().default(''),
})

export const ipv4Schema = z
  .string()
  .trim()
  .min(1, 'IPv4 address is required.')
  .regex(
    /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/,
    'Provide a valid IPv4 address.'
  )

export const oidSchema = z
  .string()
  .trim()
  .min(1, 'OID is required.')
  .regex(/^\.?\d+(\.\d+)*$/, 'Use dotted numeric notation (e.g., 1.3.6.1.2.1).')

/**
 * Validates a value against a Zod schema and returns a UI-friendly result.
 * @param {import('zod').ZodTypeAny} schema
 * @param {unknown} value
 * @returns {{ valid: boolean, message: string }}
 */
export function validateWithSchema(schema, value) {
  const result = schema.safeParse(value)
  if (result.success) {
    return { valid: true, message: '' }
  }
  return {
    valid: false,
    message: result.error.issues[0]?.message || 'Invalid value.',
  }
}
