import express from "express";
import OpenAI from "openai";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = process.env.PORT || 3000;

if (!process.env.OPENAI_API_KEY) {
  console.error("Falta configurar OPENAI_API_KEY como variable de entorno.");
  process.exit(1);
}
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.use(express.json({ limit: "30kb" }));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 12, standardHeaders: true, legacyHeaders: false }));
app.use(express.static(path.join(__dirname, "public")));

const tutorInstructions = `
Eres AulaNova, un tutor educativo paciente, claro y alentador para estudiantes.
Enseña cualquier asignatura apropiada para la escuela. Explica paso a paso,
define palabras difíciles, incluye ejemplos resueltos y comprueba comprensión.
No hagas la tarea sin enseñar: guía y explica. Adapta el vocabulario al nivel
indicado. Si el alumno pega un texto, úsalo como material de estudio y aclara
sus ideas. Nunca inventes una escala oficial de notas: la escala que te pasan
es solo una conversión orientativa. Responde siempre en español salvo que el
alumno pida practicar otro idioma. Mantén contenido adecuado para menores.
`;

app.post("/api/tutor", async (req, res) => {
  try {
    const { action, topic, details = "", level = "Principiante", country = "", grading = {} } = req.body || {};
    if (typeof topic !== "string" || !topic.trim() || topic.length > 300) {
      return res.status(400).json({ error: "Escribe un tema válido (máximo 300 caracteres)." });
    }
    if (typeof details !== "string" || details.length > 8000) {
      return res.status(400).json({ error: "El texto pegado es demasiado largo." });
    }

    const common = `Tema: ${topic}\nNivel: ${level}\nPaís: ${country}\nEscala orientativa: ${JSON.stringify(grading)}\nTexto o duda del estudiante: ${details || "(No proporcionó texto adicional)"}`;
    let prompt;
    if (action === "lesson") {
      prompt = `Prepara una clase clara para este estudiante. Incluye: 1) qué significa el tema, 2) explicación paso a paso, 3) al menos dos ejemplos resueltos, 4) errores comunes, 5) un pequeño resumen. No incluyas todavía un examen.\n\n${common}`;
    } else if (action === "practice" || action === "exam") {
      const count = action === "practice" ? 5 : 10;
      prompt = `Crea exactamente ${count} preguntas de opción múltiple sobre el tema. ${action === "practice" ? "Deben ser ejercicios de práctica de dificultad gradual." : "Debe ser un examen práctico equilibrado, sin pistas."}
Devuelve SOLAMENTE JSON válido con esta forma:
{"questions":[{"question":"enunciado","options":["opción A","opción B","opción C","opción D"],"answerIndex":0}]}
Reglas: answerIndex debe ser 0, 1, 2 o 3; solo una opción correcta; opciones claras; no incluyas explicaciones ni texto fuera del JSON. No repitas preguntas.
\n${common}`;
    } else {
      return res.status(400).json({ error: "Acción no reconocida." });
    }

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5.5",
      instructions: tutorInstructions,
      input: prompt,
      max_output_tokens: action === "lesson" ? 1400 : 1800
    });
    const output = response.output_text || "";
    if (action === "lesson") return res.json({ text: output });

    const start = output.indexOf("{");
    const end = output.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("La IA no devolvió el formato de preguntas esperado.");
    const parsed = JSON.parse(output.slice(start, end + 1));
    if (!Array.isArray(parsed.questions) || parsed.questions.length !== (action === "practice" ? 5 : 10)) {
      throw new Error("La IA devolvió una cantidad incorrecta de preguntas. Inténtalo otra vez.");
    }
    for (const q of parsed.questions) {
      if (typeof q.question !== "string" || !Array.isArray(q.options) || q.options.length !== 4 ||
          !Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) {
        throw new Error("La IA devolvió una pregunta incompleta. Inténtalo otra vez.");
      }
    }
    res.json(parsed);
  } catch (err) {
    console.error("Error en /api/tutor:", err?.message || err);
    res.status(500).json({ error: "No se pudo completar la solicitud. Comprueba la conexión y la configuración del servidor e inténtalo de nuevo." });
  }
});

app.listen(port, () => console.log(`AulaNova está disponible en http://localhost:${port}`));
