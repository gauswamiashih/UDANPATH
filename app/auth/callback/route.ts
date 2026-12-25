import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

function getSafeNextPath(rawNext: string | null): string | null {
  if (!rawNext) return null;
  if (rawNext.startsWith('/') && !rawNext.startsWith('//')) {
    return rawNext;
  }
  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const nextPath = getSafeNextPath(searchParams.get('next'));
  const oauthError = searchParams.get('error_description') || searchParams.get('error');

  if (oauthError) {
    const signInUrl = new URL('/auth/sign-in', origin);
    signInUrl.searchParams.set('error', oauthError);
    return NextResponse.redirect(signInUrl);
  }

  if (!code) {
    const signInUrl = new URL('/auth/sign-in', origin);
    signInUrl.searchParams.set('error', 'Missing OAuth authorization code.');
    return NextResponse.redirect(signInUrl);
  }

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://hrvaxxyvwwpnoajiixey.supabase.co';
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhydmF4eHl2d3dwbm9hamlpeGV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ3NjQ4MjYsImV4cCI6MjEwMDM0MDgyNn0.dVCy66ZQkHs_vUfcOmFzXKAYmuR-8UFtsHhaa_iAKeQ';

  const cookieStore = await cookies();
  const cookiesToSetOnResponse: Array<{ name: string; value: string; options?: any }> = [];

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookiesToSetOnResponse.push({ name, value, options });
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Ignored when setting via response cookies below
          }
        });
      },
    },
  });

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    const signInUrl = new URL('/auth/sign-in', origin);
    signInUrl.searchParams.set('error', exchangeError.message);
    return NextResponse.redirect(signInUrl);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let destination = nextPath || '/student';

  if (user) {
    let resolvedRole = 'student';
    const emailLower = (user.email || '').toLowerCase().trim();

    try {
      const { data: existingUser } = await supabaseAdmin
        .from('users')
        .select('id, role')
        .eq('id', user.id)
        .maybeSingle();

      if (existingUser?.role) {
        resolvedRole = existingUser.role;
      } else if (emailLower === 'admin@udanpath.in') {
        resolvedRole = 'admin';
      } else if (emailLower === 'coordinator@udanpath.in') {
        resolvedRole = 'exam_coordinator';
      }

      if (!existingUser && user.email) {
        const fullName =
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email.split('@')[0] ||
          'Aspirant';

        await supabaseAdmin.from('users').upsert(
          [
            {
              id: user.id,
              email: user.email,
              full_name: fullName,
              avatar_url: user.user_metadata?.avatar_url || user.user_metadata?.picture || null,
              role: resolvedRole,
              is_active: true,
              is_verified: true,
            },
          ],
          { onConflict: 'id' }
        );
      }

      if (resolvedRole === 'admin') {
        destination = '/admin';
      } else if (resolvedRole === 'exam_coordinator' || resolvedRole === 'coordinator') {
        destination = '/coordinator';
      } else {
        const { data: profileRow } = await supabaseAdmin
          .from('student_profiles')
          .select('id')
          .eq('user_id', user.id)
          .limit(1)
          .maybeSingle();

        if (!profileRow) {
          destination = '/onboarding';
        } else {
          destination = nextPath && nextPath.startsWith('/student') ? nextPath : '/student';
        }
      }
    } catch (err) {
      console.error('OAuth callback profile lookup error:', err);
    }
  }

  const forwardedHost = request.headers.get('x-forwarded-host');
  const isLocalEnv = process.env.NODE_ENV === 'development';
  const redirectBase = !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin;

  const response = NextResponse.redirect(new URL(destination, redirectBase));
  cookiesToSetOnResponse.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });
  // Clear guest/demo cookies so real Google session takes clean precedence
  response.cookies.delete('udanpath_guest');
  response.cookies.delete('udanpath_coordinator_demo');
  response.cookies.delete('udanpath_role');

  return response;
}
