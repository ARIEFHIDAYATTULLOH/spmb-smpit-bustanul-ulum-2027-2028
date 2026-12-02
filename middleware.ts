import { NextRequest, NextResponse } from 'next/server';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Reject cross-origin browser mutations. Same-origin requests and non-browser
 * clients without Fetch Metadata remain compatible; session cookies are SameSite=Strict. */
export function middleware(request: NextRequest) {
  if (!MUTATING_METHODS.has(request.method)) return NextResponse.next();

  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite === 'cross-site') {
    return NextResponse.json({ error: 'Permintaan lintas situs ditolak.' }, { status: 403 });
  }

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).origin !== request.nextUrl.origin) {
        return NextResponse.json({ error: 'Origin permintaan tidak diizinkan.' }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: 'Header Origin tidak valid.' }, { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = { matcher: ['/api/:path*'] };
