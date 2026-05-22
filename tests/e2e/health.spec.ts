import { expect, test } from '@playwright/test'

test(
  'api healthz is reachable through gateway path',
  { tag: ['@critical', '@full'] },
  async ({ request }) => {
    const response = await request.get('/api/healthz')
    expect(response.ok()).toBeTruthy()
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      service: 'api',
    })
  },
)
