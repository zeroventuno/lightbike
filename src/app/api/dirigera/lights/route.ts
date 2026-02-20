import { createDirigeraClient } from 'dirigera'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const ip = searchParams.get('ip')
    const token = searchParams.get('token')

    if (!ip || !token) {
        return Response.json({ error: 'IP and Token are required' }, { status: 400 })
    }

    try {
        const client = await createDirigeraClient({
            gatewayIP: ip,
            accessToken: token,
            rejectUnauthorized: false,
        })

        const lights = await client.lights.list()
        return Response.json({ lights })
    } catch (error: any) {
        return Response.json({ error: error.message }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const { ip, token, lightId, attributes } = await request.json()

        if (!ip || !token || !lightId || !attributes) {
            return Response.json({ error: 'Missing parameters' }, { status: 400 })
        }

        const client = await createDirigeraClient({
            gatewayIP: ip,
            accessToken: token,
            rejectUnauthorized: false,
        })

        await client.lights.setAttributes({
            id: lightId,
            attributes,
        })

        return Response.json({ success: true })
    } catch (error: any) {
        return Response.json({ error: error.message }, { status: 500 })
    }
}
