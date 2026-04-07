import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

import type { Database } from '@/lib/types';
import { makeTechnicalEmail, normalizeIdentifier } from '@/lib/rut';

type CookieToSet = {
  name: string;
  value: string;
  options?: Parameters<NextResponse['cookies']['set']>[2];
};

function jsonResponse(body: Record<string, unknown>, status: number, cookiesToSet: CookieToSet[] = []) {
  const response = NextResponse.json(body, { status });
  cookiesToSet.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const rawIdentifier = String(formData.get('identifier') ?? '');
  const password = String(formData.get('password') ?? '');
  const normalized = normalizeIdentifier(rawIdentifier);

  if (!normalized || !password) {
    return jsonResponse({ ok: false, error: 'missing' }, 400);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return jsonResponse({ ok: false, error: 'config' }, 500);
  }

  const cookiesToSet: CookieToSet[] = [];

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(nextCookies: CookieToSet[]) {
        nextCookies.forEach((cookie) => cookiesToSet.push(cookie));
      }
    }
  });

  const { error } = await supabase.auth.signInWithPassword({
    email: makeTechnicalEmail(normalized),
    password
  });

  if (error) {
    return jsonResponse({ ok: false, error: 'invalid' }, 401, cookiesToSet);
  }

  return jsonResponse({ ok: true, redirectTo: '/' }, 200, cookiesToSet);
}
