import Link from "next/link";

/** Página de erro: mesma história, até aqui. */
export default function NaoEncontrada() {
  return (
    <main className="flex min-h-[80vh] flex-col items-center justify-center bg-linho px-6 py-20 text-center font-texto text-tinta">
      <svg viewBox="0 0 220 120" className="w-56" aria-hidden>
        {/* um fio que se perde e faz a curva de volta */}
        <path d="M10,100 C60,100 60,20 110,20 C160,20 170,90 130,90 C95,90 100,50 140,45 C175,41 200,60 210,60" fill="none" stroke="var(--color-fio)" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2 6" />
        <circle cx="10" cy="100" r="4" fill="var(--color-fio)" />
      </svg>
      <p className="titulo-suave mt-8 text-sm italic text-fio">404</p>
      <h1 className="titulo-suave mt-2 text-4xl sm:text-6xl">Você saiu do caminho.</h1>
      <p className="mt-4 max-w-sm text-tinta-3">Esta página não existe. Mas o fio ainda está na sua mão.</p>
      <Link href="/" className="mt-8 inline-flex items-center gap-2 rounded-full bg-tinta px-6 py-3.5 text-[15px] font-medium text-linho hover:bg-fio">
        Seguir o fio de volta
      </Link>
    </main>
  );
}
