import { useState } from "react";
import { Check } from "lucide-react";
import { trackPixelCustom } from "@/lib/pixel";

interface Question {
  id: string;
  title: (name: string) => string;
  options: string[];
}

/** Preguntas cortas sobre quien regala (no sobre el niño) para acompañar la espera. */
const QUESTIONS: Question[] = [
  {
    id: "ocasion",
    title: () => "Mientras tanto, ¿para qué ocasión es este libro?",
    options: ["Navidad", "Cumpleaños", "Solo porque sí", "Otra ocasión"],
  },
  {
    id: "relacion",
    title: (name) => `¿Quién eres tú para ${name}?`,
    options: ["Mamá o papá", "Abuela o abuelo", "Tía o tío", "Otra persona especial"],
  },
  {
    id: "lectura",
    title: () => "¿Cómo piensan leerlo?",
    options: ["En el celular o tablet", "Impreso en papel", "De las dos formas"],
  },
];

const STORAGE_KEY = "habia_una_vez_respuestas_espera";

export function WaitingQuestions({ displayName }: { displayName: string }) {
  const [step, setStep] = useState(0);
  const question = QUESTIONS[step];

  function answer(option: string) {
    if (!question) return;
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<
        string,
        string
      >;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, [question.id]: option }));
    } catch {
      // Sin almacenamiento: la respuesta solo se mide.
    }
    trackPixelCustom("RespuestaEspera", { pregunta: question.id, respuesta: option });
    setStep((current) => current + 1);
  }

  if (!question) {
    return (
      <div className="mt-6 w-full rounded-2xl border border-border bg-card p-5 text-center">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
          <Check className="h-4 w-4 text-primary" /> ¡Gracias! Ya casi está listo el libro.
        </p>
      </div>
    );
  }

  return (
    <div
      key={question.id}
      className="animate-step-in mt-6 w-full rounded-2xl border border-border bg-card p-5"
    >
      <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        Pregunta {step + 1} de {QUESTIONS.length}
      </p>
      <p className="mt-1 text-base font-bold text-foreground">{question.title(displayName)}</p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {question.options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => answer(option)}
            className="rounded-xl border-2 border-border/70 bg-background px-3 py-3 text-sm font-semibold text-foreground transition-all hover:border-cta hover:-translate-y-0.5 cursor-pointer"
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
