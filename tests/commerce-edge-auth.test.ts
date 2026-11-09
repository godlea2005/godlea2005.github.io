import { createClient, type SupabaseClientOptions } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { createProductionAnalyzeHandler } from '../supabase/functions/_shared/commerce-runtime'
import { createProductionCommerceUploadHandler } from '../supabase/functions/_shared/commerce-upload-runtime'
import { mapFunctionInvokeError } from '../src/commerce/commerceErrors'

const PROJECT_ID = '11111111-1111-4111-8111-111111111111'
const USER_ID = '22222222-2222-4222-8222-222222222222'
const ASSET_ID = '33333333-3333-4333-8333-333333333333'
const ASSET_PATH = `${USER_ID}/${PROJECT_ID}/${ASSET_ID}.jpg`
const BEARER = 'Bearer user-token'

const env: Record<string, string> = {
  SUPABASE_URL: 'https://project.invalid',
  SUPABASE_PUBLISHABLE_KEY: 'test-public-key',
  SUPABASE_SECRET_KEY: 'test-service-key',
  ALLOWED_ORIGINS: 'https://geniusli.cn',
}

const reserveBody = {
  action: 'reserve', projectId: PROJECT_ID, fileName: 'example.jpg',
  mimeType: 'image/jpeg', sizeBytes: 128,
}

let clientSequence = 0

function makeHandlers(failure: { authStatus?: number; reserveCode?: string } = {}) {
  const requests: Array<{ path: string; authorization: string | null }> = []
  const sign = vi.fn(async () => ({ data: { token: 'signed-upload-token' }, error: null }))
  const fetchStub: typeof fetch = async (input, init) => {
    const path = new URL(String(input)).pathname
    const authorization = new Headers(init?.headers).get('authorization')
    requests.push({ path, authorization })
    if (authorization !== BEARER) {
      return Response.json({ code: 'bad_jwt', message: 'expected a single bearer' }, { status: 401 })
    }
    if (path === '/auth/v1/user') {
      return failure.authStatus
        ? Response.json({ code: 'bad_jwt', message: 'private upstream detail' }, { status: failure.authStatus })
        : Response.json({ id: USER_ID, is_anonymous: false })
    }
    if (path === '/rest/v1/rpc/reserve_commerce_asset') {
      if (failure.reserveCode) {
        return Response.json({ code: failure.reserveCode, message: 'private database detail' }, { status: 403 })
      }
      return Response.json([{
        id: ASSET_ID, user_id: USER_ID, project_id: PROJECT_ID, storage_path: ASSET_PATH,
        state: 'uploading', mime_type: 'image/jpeg', size_bytes: 128,
        expires_at: '2026-11-16T00:00:00Z', created_at: '2026-11-09T00:00:00Z',
      }])
    }
    if (path === '/rest/v1/rpc/begin_commerce_generation') {
      return Response.json([{ generation_id: ASSET_ID, status: 'queued', charged: false }])
    }
    throw new Error(`Unexpected path: ${path}`)
  }
  const dependencies = {
    getEnv: (name: string) => env[name],
    createClient: (url: string, key: string, options: Record<string, unknown>) => {
      if (key === env.SUPABASE_SECRET_KEY) {
        return { storage: { from: () => ({ createSignedUploadUrl: sign }) } } as never
      }
      const clientOptions = options as SupabaseClientOptions<'public'>
      return createClient(url, key, {
        ...clientOptions,
        auth: { ...clientOptions.auth, storageKey: `test-commerce-edge-${++clientSequence}` },
        global: { ...clientOptions.global, fetch: fetchStub },
      }) as never
    },
  }
  const waitUntil = vi.fn()
  return {
    requests, sign, waitUntil,
    upload: createProductionCommerceUploadHandler({ ...dependencies, decodeImage: async () => ({ width: 1, height: 1 }) }),
    analyze: createProductionAnalyzeHandler({ ...dependencies, aiProvider: { generate: vi.fn() }, waitUntil }),
  }
}

function request(body: unknown) {
  return new Request('https://edge.invalid/', {
    method: 'POST',
    headers: { origin: 'https://geniusli.cn', Authorization: BEARER, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('commerce production Edge authentication through the Supabase SDK', () => {
  it('sends one user bearer for identity verification and upload reservation', async () => {
    const { upload, requests, sign } = makeHandlers()
    const response = await upload(request(reserveBody))
    expect(requests).toEqual([
      { path: '/auth/v1/user', authorization: BEARER },
      { path: '/rest/v1/rpc/reserve_commerce_asset', authorization: BEARER },
    ])
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ path: ASSET_PATH, token: 'signed-upload-token' })
    expect(sign).toHaveBeenCalledExactlyOnceWith(ASSET_PATH)
  })

  it('also authenticates generation without scheduling an uncharged replay', async () => {
    const { analyze, requests, waitUntil } = makeHandlers()
    const response = await analyze(request({ projectId: PROJECT_ID, idempotencyKey: 'retry' }))
    expect(requests).toEqual([
      { path: '/auth/v1/user', authorization: BEARER },
      { path: '/rest/v1/rpc/begin_commerce_generation', authorization: BEARER },
    ])
    expect(response.status).toBe(202)
    expect(waitUntil).not.toHaveBeenCalled()
  })

  it.each([
    { failure: { reserveCode: '42501' }, status: 403, code: 'SERVICE_ERROR' },
    { failure: { authStatus: 503 }, status: 503, code: 'SERVICE_ERROR' },
    { failure: { authStatus: 401 }, status: 401, code: 'AUTH_REQUIRED' },
  ])('returns $status $code without exposing upstream details or signing a path', async ({ failure, status, code }) => {
    const { upload, sign } = makeHandlers(failure)
    const response = await upload(request(reserveBody))
    expect(response.status).toBe(status)
    expect((await response.clone().json()).code).toBe(code)
    expect(await response.clone().text()).not.toContain('private')
    expect(await mapFunctionInvokeError({ context: response })).toMatchObject({ code })
    expect(sign).not.toHaveBeenCalled()
  })
})
