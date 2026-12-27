import { describe, it, expect } from 'vitest'
import {
  hostConfigSchema,
  ipv4Schema,
  oidSchema,
  validateWithSchema,
} from '../utils/validation'

describe('validation schemas', () => {
  it('validates valid hostConfigSchema and coerces string port', () => {
    const res = hostConfigSchema.safeParse({
      address: '192.168.1.1',
      port: '161',
      version: 'v2c',
    })
    expect(res.success).toBe(true)
    expect(res.data.port).toBe(161)
    expect(res.data.community).toBe('public')
  })

  it('rejects out-of-range port or empty address', () => {
    expect(validateWithSchema(hostConfigSchema, { address: '', port: 161, version: 'v2c' }).valid).toBe(false)
    expect(validateWithSchema(hostConfigSchema, { address: '10.0.0.1', port: 70000, version: 'v2c' }).valid).toBe(false)
    expect(validateWithSchema(hostConfigSchema, { address: '10.0.0.1', port: 161, version: 'v4' }).valid).toBe(false)
  })

  it('validates IPv4 addresses accurately', () => {
    expect(validateWithSchema(ipv4Schema, '10.0.0.1').valid).toBe(true)
    expect(validateWithSchema(ipv4Schema, '255.255.255.0').valid).toBe(true)
    expect(validateWithSchema(ipv4Schema, '256.0.0.1').valid).toBe(false)
    expect(validateWithSchema(ipv4Schema, '').valid).toBe(false)
  })

  it('validates numeric OID notation with optional leading dot', () => {
    expect(validateWithSchema(oidSchema, '1.3.6.1.2.1.1.1.0').valid).toBe(true)
    expect(validateWithSchema(oidSchema, '.1.3.6.1').valid).toBe(true)
    expect(validateWithSchema(oidSchema, '1.3.abc.1').valid).toBe(false)
    expect(validateWithSchema(oidSchema, '').valid).toBe(false)
  })
})
