import { redirect } from "next/navigation";
import AuthPage from "../AuthPage";
import { getCurrentUser } from "@/lib/portal/session";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string; reset?: string; out?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/portal");
  const params = await searchParams;

  return <AuthPage initial="login" login={params} />;
}
