import { NextResponse } from 'next/server';
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isProtectedRoute = createRouteMatcher(['/app(.*)']);
const bypass = process.env.DEV_BYPASS_AUTH === '1';

// In bypass mode the proxy does nothing — every request flows through.
// Server actions short-circuit Clerk too via lib/auth.ts. Set DEV_BYPASS_AUTH=0
// (or remove it) and the full Clerk-protected flow comes back.
const noop = () => NextResponse.next();

export default bypass
  ? noop
  : clerkMiddleware(async (auth, req) => {
      if (isProtectedRoute(req)) {
        await auth.protect();
      }
    });

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
