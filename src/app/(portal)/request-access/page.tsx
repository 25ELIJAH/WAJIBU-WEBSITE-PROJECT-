import AuthPage from "../AuthPage";

export const metadata = { title: "Request access" };

export default async function RequestAccessPage({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const params = await searchParams;
  return <AuthPage initial="request" request={params} />;
}
