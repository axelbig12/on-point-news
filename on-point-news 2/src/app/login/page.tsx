import { signIn } from "@/lib/admin/actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto max-w-sm p-4">
      <h1 className="font-headline text-3xl font-bold">Staff sign in</h1>
      {error && <p role="alert" className="mt-3 text-red-dark">{error}</p>}
      <form action={signIn} className="mt-4 grid gap-3">
        <label>Email<input name="email" type="email" required className="block w-full border border-slate p-2" /></label>
        <label>Password<input name="password" type="password" required className="block w-full border border-slate p-2" /></label>
        <button className="min-h-11 bg-red font-semibold text-white">Sign in</button>
      </form>
    </main>
  );
}
