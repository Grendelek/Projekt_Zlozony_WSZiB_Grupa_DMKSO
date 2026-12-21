import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { RegisterForm } from "./register-form";

export default async function RegisterPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <main className="mx-auto w-full max-w-md px-4 py-16">
      <h1 className="mb-2 text-3xl font-bold">Załóż konto</h1>
      <p className="mb-6">Konto mieszkańca. Potem zaloguj się tym samym e-mailem.</p>
      <RegisterForm />
      <p className="mt-4 text-sm">
        Masz już konto?{" "}
        <Link href="/login" className="underline">
          Zaloguj się
        </Link>
      </p>
    </main>
  );
}