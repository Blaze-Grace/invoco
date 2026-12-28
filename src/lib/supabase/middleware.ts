import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_URL === 'https://your-project.supabase.co'
  ) {
    return supabaseResponse;
  }

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            supabaseResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    const path = request.nextUrl.pathname;
    const isPublicRoute =
      path === '/' ||
      path.startsWith('/login') ||
      path.startsWith('/signup') ||
      path.startsWith('/auth') ||
      path.startsWith('/privacy') ||
      path.startsWith('/terms') ||
      path.startsWith('/portal/') ||
      path.startsWith('/change-order/') ||
      path.startsWith('/invite/') ||
      path.startsWith('/intake/') ||
      path.startsWith('/pay/') ||
      path.startsWith('/api/');

    // Fast cookie presence check to avoid redundant remote Supabase round-trips
    // on unauthenticated requests or public link views.
    const hasAuthCookie = request.cookies
      .getAll()
      .some((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'));

    if (!hasAuthCookie) {
      if (!isPublicRoute) {
        const url = request.nextUrl.clone();
        url.pathname = '/login';
        return NextResponse.redirect(url);
      }
      return supabaseResponse;
    }

    // For public client links (portal, change-order, invite, intake, pay), skip auth round-trip
    if (
      path.startsWith('/portal/') ||
      path.startsWith('/change-order/') ||
      path.startsWith('/invite/') ||
      path.startsWith('/intake/') ||
      path.startsWith('/pay/')
    ) {
      return supabaseResponse;
    }

    // On normal navigation, verify session cookie quickly via getSession (reads cookie locally
    // when valid and only contacts Supabase when refreshing an expired access token).
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session && !isPublicRoute) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      return NextResponse.redirect(url);
    }

    if (session && (path === '/login' || path === '/signup')) {
      const url = request.nextUrl.clone();
      url.pathname = '/dashboard';
      return NextResponse.redirect(url);
    }
  } catch {
    return supabaseResponse;
  }

  return supabaseResponse;
}
