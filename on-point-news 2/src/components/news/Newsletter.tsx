export function Newsletter() {
  return (
    <section id="newsletter" className="mt-10 bg-gray p-4">
      <h2 className="font-headline text-2xl font-bold">Newsletter</h2>
      <p id="nl-note" className="my-2">Sign-up is not open yet.</p>
      <form className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="email">Email address</label>
        <input id="email" type="email" disabled aria-describedby="nl-note" placeholder="Email address" className="min-h-11 flex-1 border border-slate bg-white px-3" />
        <button disabled className="min-h-11 bg-red px-5 font-semibold text-white opacity-50">Subscribe</button>
      </form>
    </section>
  );
}
