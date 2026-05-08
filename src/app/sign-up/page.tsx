import { redirect } from 'next/navigation';

// /sign-up is just a deep-link to the request-access tab on /sign-in.
// The form there owns both tabs; one URL keeps the back/forward history clean.
export default function SignUpPage() {
  redirect('/sign-in?tab=signup');
}
