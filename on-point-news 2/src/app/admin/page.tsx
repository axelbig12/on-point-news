import Link from "next/link";
import { signOut } from "@/lib/admin/actions";
import { requireStaff } from "@/lib/admin/server";

export default async function Admin() {
  const { db } = await requireStaff();
  const { data, error } = await db.from("articles").select("id,headline,status,updated_at").order("updated_at", { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  return (
    <main className="mx-auto max-w-3xl p-4">
      <div className="flex justify-between"><h1 className="font-headline text-3xl font-bold">Newsroom</h1><form action={signOut}><button className="underline">Sign out</button></form></div>
      <Link href="/admin/new" className="my-4 inline-block bg-red px-5 py-3 font-semibold text-white">New story</Link>
      {!data.length && <p>No stories yet.</p>}
      <ul>{data.map((a) => <li key={a.id} className="border-b border-gray py-3"><Link href={`/admin/${a.id}`} className="font-semibold underline">{a.headline}</Link><span className="block text-sm text-slate">{a.status.replace("_", " ")}</span></li>)}</ul>
    </main>
  );
}
