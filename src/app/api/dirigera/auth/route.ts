import { createDirigeraClient } from 'dirigera'

export async function POST(request: Request) {
  try {
    const { ip } = await request.json()
    
    if (!ip) {
      return Response.json({ error: 'IP address is required' }, { status: 400 })
    }

    // dirigera.authenticate() returns the token
    // It waits for the user to press the button on the hub
    // We'll use a dynamic import or require because dirigera might be ESM/CJS depending on environment
    const dirigera = require('dirigera')
    const token = await dirigera.authenticate(ip)

    return Response.json({ token })
  } catch (error: any) {
    console.error('Auth error:', error)
    return Response.json({ error: error.message || 'Authentication failed' }, { status: 500 })
  }
}
