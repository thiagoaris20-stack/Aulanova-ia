import express from "express";
import OpenAI from "openai";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

if (!process.env.OPENAI_API_KEY) {
  console.error("Falta configurar OPENAI_API_KEY en las variables de entorno.");
  process.exit(1);
}

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL || "gpt-5.5";

const allowedOrigins = [
  "https://thiagoaris20-stack.github.io",
  "http://localhost:3000"
];

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: "50kb" }));
app.use("/api/", rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false
}));
app.use(express.static(path.join(__dirname, "public")));

const instructions = `
Eres AulaNova, un profesor virtual paciente, claro y excelente.
Enseñas paso a paso con lenguaje sencillo, ejemplos y preguntas de comprobación.
Adapta la explicación al nivel educativo indicado.
No inventes datos ni afirmes haber consultado fuentes que no consultaste.
Mantén un ambiente respetuoso y contenido apropiado para estudiantes menores.
Responde en el idioma solicitado.
`;

async function askAI(prompt, maxOutputTokens = 3500) {
  const response = await client.responses.create({
    model: MODEL,
    instructions,
    input: prompt,
    max_output_tokens: maxOutputTokens
  });
  return response.output_text || "";
}

function parseJSON(raw) {
  const clean = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  const first = clean.indexOf("{");
  const last = clean.lastIndexOf("}");
  if (first < 0 || last < first) throw new Error("La IA no devolvió JSON válido.");
  return JSON.parse(clean.slice(first, last + 1));
}

function validText(value, max) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "AulaNova", model: MODEL });
});

// Clase completa
app.post("/api/lesson", async (req, res) => {
  try {
    const { topic, level = "Secundaria", country = "" } = req.body || {};
    if (!validText(topic, 2000)) return res.status(400).json({ error: "Escribe un tema válido." });
    const prompt = `
Prepara una lección educativa completa sobre: ${topic}
Nivel: ${level}. País: ${country}.
Explica desde cero y organiza la clase como páginas de un libro:
- título
- qué aprenderá
- explicación paso a paso
- conceptos importantes
- ejemplos resueltos
- errores comunes
- pequeño resumen
No incluyas las respuestas de una prueba final.
Usa texto claro, subtítulos y listas. No supongas conocimientos previos.
`;
    const lesson = await askAI(prompt, 4000);
    res.json({ title: topic, lesson });
  } catch (error) {
    console.error("Error en lesson:", error.message);
    res.status(500).json({ error: "No se pudo preparar la clase. Inténtalo otra vez." });
  }
});

// Reexplicación en palabras más sencillas
app.post("/api/reexplain", async (req, res) => {
  try {
    const { topic, previousLesson = "", level = "Secundaria" } = req.body || {};
    if (!validText(topic, 2000)) return res.status(400).json({ error: "Tema no válido." });
    const lesson = await askAI(`
El estudiante indicó que no entendió la explicación anterior.
Vuelve a enseñar el tema "${topic}" para nivel ${level}, usando una estrategia diferente:
frases más cortas, analogías cotidianas, pasos pequeños y dos ejemplos muy sencillos.
No copies literalmente la explicación anterior.
Explicación anterior (solo como contexto): ${String(previousLesson).slice(0, 7000)}
`, 3500);
    res.json({ title: "Vamos a intentarlo de otra manera", lesson });
  } catch (error) {
    console.error("Error en reexplicación:", error.message);
    res.status(500).json({ error: "No se pudo repetir la explicación." });
  }
});

// Ejercicios de práctica con dificultad gradual
app.post("/api/exercises", async (req, res) => {
  try {
    const { topic, level = "Secundaria" } = req.body || {};
    if (!validText(topic, 2000)) return res.status(400).json({ error: "Tema no válido." });
    const raw = await askAI(`
Crea exactamente 5 ejercicios progresivos sobre "${topic}" para nivel ${level}.
Dificultad: ejercicio 1 muy fácil, 2 fácil, 3 medio, 4 medio-alto, 5 un poco más retador.
No hagas saltos bruscos ni ejercicios fuera del nivel.
Cada ejercicio debe tener 4 opciones, una respuesta correcta y explicación breve.
Devuelve exclusivamente JSON:
{"questions":[{"question":"...","options":["...","...","...","..."],"answerIndex":0,"explanation":"...","difficulty":"Fácil"}]}
`, 3500);
    const parsed = parseJSON(raw);
    validateQuestions(parsed.questions, 5, 5);
    res.json(parsed);
  } catch (error) {
    console.error("Error en exercises:", error.message);
    res.status(500).json({ error: "No se pudieron crear los ejercicios." });
  }
});

// Prueba práctica final
app.post("/api/exam", async (req, res) => {
  try {
    const { topic, level = "Secundaria" } = req.body || {};
    if (!validText(topic, 2000)) return res.status(400).json({ error: "Tema no válido." });
    const raw = await askAI(`
Crea una prueba práctica final sobre "${topic}" para nivel ${level}.
Decide una cantidad adecuada de entre 5 y 12 preguntas según el tema.
Combina comprensión y aplicación. Cuatro opciones por pregunta, una correcta.
Devuelve exclusivamente JSON:
{"questions":[{"question":"...","options":["...","...","...","..."],"answerIndex":0,"explanation":"..."}]}
`, 5000);
    const parsed = parseJSON(raw);
    validateQuestions(parsed.questions, 5, 12);
    res.json(parsed);
  } catch (error) {
    console.error("Error en exam:", error.message);
    res.status(500).json({ error: "No se pudo crear la prueba práctica." });
  }
});

function validateQuestions(questions, min, max) {
  if (!Array.isArray(questions) || questions.length < min || questions.length > max) {
    throw new Error("Cantidad de preguntas no válida.");
  }
  for (const q of questions) {
    if (!validText(q.question, 1000) ||
        !Array.isArray(q.options) || q.options.length !== 4 ||
        q.options.some(o => typeof o !== "string") ||
        !Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3 ||
        typeof q.explanation !== "string") {
      throw new Error("Una pregunta está incompleta.");
    }
  }
}

// Corrección de la prueba
app.post("/api/grade", (req, res) => {
  try {
    const { questions, answers } = req.body || {};
    if (!Array.isArray(questions) || !Array.isArray(answers) ||
        questions.length === 0 || questions.length !== answers.length ||
        questions.length > 12) {
      return res.status(400).json({ error: "Las respuestas no son válidas." });
    }
    let correct = 0;
    questions.forEach((q, i) => {
      if (Number.isInteger(q.answerIndex) && answers[i] === q.answerIndex) correct++;
    });
    const percentage = Math.round(correct / questions.length * 100);
    res.json({
      total: questions.length,
      correct,
      incorrect: questions.length - correct,
      grade: percentage,
      feedback: percentage >= 90 ? "¡Excelente trabajo!" :
        percentage >= 70 ? "¡Buen trabajo! Sigue practicando." :
        "Buen esfuerzo. Repasa la lección y vuelve a intentarlo."
    });
  } catch (error) {
    console.error("Error en grade:", error.message);
    res.status(500).json({ error: "No se pudo corregir la prueba." });
  }
});

// Investigación de tareas
app.post("/api/research", async (req, res) => {
  try {
    const { question, type = "Investigación completa", level = "Secundaria" } = req.body || {};
    if (!validText(question, 5000)) return res.status(400).json({ error: "Escribe qué necesitas investigar." });
    const result = await askAI(`
Prepara un trabajo escolar de tipo: ${type}
Tema o pregunta: ${question}
Nivel educativo: ${level}
Organiza la respuesta con títulos y subtítulos.
Explica con claridad, incluye los conceptos esenciales y una conclusión cuando corresponda.
No inventes bibliografía, enlaces ni fuentes consultadas. Si no tienes fuentes verificadas, no simules citas.
`, 5000);
    res.json({ result });
  } catch (error) {
    console.error("Error en research:", error.message);
    res.status(500).json({ error: "No se pudo preparar la investigación." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`AulaNova funcionando en el puerto ${PORT}`);
});
