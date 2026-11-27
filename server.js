
import express from "express";
import OpenAI from "openai";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = process.env.PORT || 3000;

if (!process.env.OPENAI_API_KEY) {
  console.error("Falta configurar OPENAI_API_KEY");
  process.exit(1);
}

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

app.use(express.json({ limit: "30kb" }));

app.use("/api/", rateLimit({
  windowMs: 60000,
  limit: 12,
  standardHeaders: true,
  legacyHeaders: false
}));

app.use(express.static(path.join(__dirname, "public")));

const tutorInstructions = `
Eres AulaNova, un profesor virtual paciente y excelente.

Tu misión es enseñar, no solamente dar respuestas.

Siempre:
- Explica los conceptos desde cero.
- Utiliza lenguaje sencillo.
- Enseña paso a paso.
- Incluye ejemplos resueltos.
- Adapta las explicaciones a la edad y nivel.
- Ayuda al estudiante cuando se equivoque.
- No reveles las respuestas de los ejercicios antes de que responda.
- Mantén un ambiente educativo y respetuoso.
- Responde en español, salvo que pidan otro idioma.
- Mantén contenido apropiado para menores.

Nunca inventes escalas oficiales de calificación.
`;

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "AulaNova" });
});

app.post("/api/tutor", async (req, res) => {
  try {
    const {
      action,
      topic,
      details = "",
      level = "Principiante",
      country = "",
      grading = {},
      answers = []
    } = req.body || {};

    if (
      typeof topic !== "string" ||
      !topic.trim() ||
      topic.length > 300
    ) {
      return res.status(400).json({
        error: "Escribe un tema válido."
      });
    }

    if (
      typeof details !== "string" ||
      details.length > 8000
    ) {
      return res.status(400).json({
        error: "El texto es demasiado largo."
      });
    }

    const common = `
Tema: ${topic}
Nivel: ${level}
País: ${country}
Escala: ${JSON.stringify(grading)}
Material adicional: ${details}
`;

    let prompt;
    let questionCount = 0;

    if (action === "lesson") {
      prompt = `
Prepara una clase completa sobre el tema.

Incluye:
1. Título de la clase.
2. Objetivos de aprendizaje.
3. Conceptos y definiciones.
4. Explicación paso a paso.
5. Tres ejemplos resueltos.
6. Errores comunes.
7. Resumen.
8. Cinco preguntas para comprobar comprensión.

Usa títulos y listas para organizar la clase.

${common}
`;
    } else if (action === "practice" || action === "exam") {
      questionCount = action === "practice" ? 5 : 10;

      prompt = `
Crea exactamente ${questionCount} preguntas de opción múltiple.

${action === "practice"
  ? "Son ejercicios de práctica con dificultad gradual."
  : "Es un examen final sin pistas."}

Devuelve exclusivamente JSON válido con esta estructura:

{
  "questions": [
    {
      "question": "Pregunta",
      "options": ["A", "B", "C", "D"],
      "answerIndex": 0
    }
  ]
}

Cada pregunta tendrá cuatro opciones y una sola respuesta correcta.
answerIndex debe ser un número entre 0 y 3.

No incluyas las respuestas en el enunciado.

${common}
`;
    } else if (action === "grade") {
      if (
        !Array.isArray(answers) ||
        answers.length !== 10 ||
        answers.some(a => !Number.isInteger(a) || a < 0 || a > 3)
      ) {
        return res.status(400).json({
          error: "Las respuestas del examen no son válidas."
        });
      }

      return res.status(400).json({
        error: "Para corregir el examen, el navegador debe enviar también las preguntas originales y sus respuestas correctas."
      });
    } else {
      return res.status(400).json({
        error: "Acción no reconocida."
      });
    }

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5.5",
      instructions: tutorInstructions,
      input: prompt,
      max_output_tokens: 2500
    });

    const output = response.output_text || "";

    if (action === "lesson") {
      return res.json({ text: output });
    }

    const start = output.indexOf("{");
    const end = output.lastIndexOf("}");

    if (start < 0 || end <= start) {
      throw new Error("Formato de preguntas incorrecto.");
    }

    const parsed = JSON.parse(output.slice(start, end + 1));

    if (
      !Array.isArray(parsed.questions) ||
      parsed.questions.length !== questionCount
    ) {
      throw new Error("Cantidad de preguntas incorrecta.");
    }

    for (const q of parsed.questions) {
      if (
        typeof q.question !== "string" ||
        !Array.isArray(q.options) ||
        q.options.length !== 4 ||
        q.options.some(o => typeof o !== "string") ||
        !Number.isInteger(q.answerIndex) ||
        q.answerIndex < 0 ||
        q.answerIndex > 3
      ) {
        throw new Error("Pregunta incompleta.");
      }
    }

    return res.json(parsed);

  } catch (error) {
    console.error("Error AulaNova:", error.message);

    return res.status(500).json({
      error: "No se pudo generar la clase. Comprueba la configuración del servidor."
    });
  }
});

app.listen(port, "0.0.0.0", () => {
  console.log(`AulaNova funcionando en el puerto ${port}`);
});

