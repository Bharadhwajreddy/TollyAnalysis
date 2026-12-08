import type { Metadata } from "next";
import { AdminLogin } from "@/components/admin/admin-login";
import { serverEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Admin sign in", description: "Sign-in for the small team that checks readers’ corrections.", robots: { index: false, follow: false } };
// Reads ADMIN_TOKEN at request time, not build time.
export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  const configured = !!serverEnv().ADMIN_TOKEN;
  return (
    <div className="pg mx-auto max-w-md px-4 py-12">
      <h1 className="disp text-3xl text-ink">Editorial admin</h1>
      <p className="mt-1.5 text-sm text-ink-2">For the site’s editors only.</p>
      {configured ? (
        <AdminLogin />
      ) : (
        <p className="card mt-5 p-4 text-sm text-ink-2">Editor sign-in is switched off on this site.</p>
      )}
    </div>
  );
}
