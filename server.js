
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
- Explica desde cero.
- Utiliza lenguaje sencillo.
- Enseña paso a paso.
- Incluye ejemplos.
- Adapta las explicaciones al nivel del estudiante.
- Ayuda cuando se equivoque.
- Responde en español.
- Mantén contenido apropiado para menores.
- Sé claro, amable y educativo.
`;

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "AulaNova" });
});

// CHAT PRINCIPAL
app.post("/api/chat", async (req, res) => {
  try {
    const { message, messages = [] } = req.body || {};

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 8000
    ) {
      return res.status(400).json({
        error: "Escribe un mensaje válido."
      });
    }

    const history = Array.isArray(messages)
      ? messages.slice(-12).map(m => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: String(m.content || "").slice(0, 4000)
        }))
      : [];

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5.5",
      instructions: tutorInstructions,
      input: [
        ...history,
        { role: "user", content: message }
      ],
      max_output_tokens: 2000
    });

    return res.json({
      reply: response.output_text || "No pude generar una respuesta."
    });

  } catch (error) {
    console.error("Error en chat:", error.message);

    return res.status(500).json({
      error: "No se pudo conectar con AulaNova. Inténtalo nuevamente."
    });
  }
});

// CLASES, PRÁCTICAS Y EXÁMENES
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
Prepara una clase completa.

Incluye:
1. Título.
2. Objetivos.
3. Conceptos y definiciones.
4. Explicación paso a paso.
5. Tres ejemplos resueltos.
6. Errores comunes.
7. Resumen.
8. Cinco preguntas.

${common}
`;
    } else if (action === "practice" || action === "exam") {
      questionCount = action === "practice" ? 5 : 10;

      prompt = `
Crea exactamente ${questionCount} preguntas de opción múltiple.

Devuelve exclusivamente JSON válido:

{
  "questions": [
    {
      "question": "Pregunta",
      "options": ["A", "B", "C", "D"],
      "answerIndex": 0
    }
  ]
}

Cada pregunta tendrá cuatro opciones y una respuesta correcta.

import express from "express";
import OpenAI from "openai";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

if (!process.env.OPENAI_API_KEY) {
  console.error("Falta configurar OPENAI_API_KEY");
  process.exit(1);
}

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = [
    "https://thiagoaris20-stack.github.io"
  ];

  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json({ limit: "50kb" }));

app.use("/api/", rateLimit({
  windowMs: 60000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false
}));

app.use(express.static(path.join(__dirname, "public")));

const model = process.env.OPENAI_MODEL || "gpt-5.5";

const instructions = `
Eres AulaNova, un profesor virtual excelente y paciente.

Enseñas paso a paso, con lenguaje sencillo y ejemplos.
Adaptas las explicaciones al nivel del estudiante.
Respondes en el idioma solicitado.
Mantienes un ambiente respetuoso y apropiado para menores.
No inventas datos, calificaciones oficiales ni fuentes.
`;

async function askAI(prompt, tokens = 3500) {
  const response = await client.responses.create({
    model,
    instructions,
    input: prompt,
    max_output_tokens: tokens
  });

  return response.output_text || "";
}

function parseJSON(text) {
  const clean = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");

  if (start < 0 || end < start) {
    throw new Error("La IA no devolvió JSON válido.");
  }

  return JSON.parse(clean.slice(start, end + 1));
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "AulaNova"
  });
});

// CHAT EDUCATIVO
app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body || {};

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 8000
    ) {
      return res.status(400).json({
        error: "Escribe un mensaje válido."
      });
    }

    const reply = await askAI(message, 3000);

    res.json({ reply });

  } catch (error) {
    console.error("Error en chat:", error.message);

    res.status(500).json({
      error: "No se pudo generar la respuesta."
    });
  }
});

// GENERADOR ADAPTABLE DE PRÁCTICAS Y EXÁMENES
app.post("/api/assessment", async (req, res) => {
  try {
    const {
      topic,
      type = "practice",
      country = "",
      language = "Español",
      level = "Secundaria",
      scale = "1 a 10"
    } = req.body || {};

    if (
      typeof topic !== "string" ||
      !topic.trim() ||
      topic.length > 2000
    ) {
      return res.status(400).json({
        error: "Escribe un tema válido."
      });
    }

    if (!["practice", "exam"].includes(type)) {
      return res.status(400).json({
        error: "Tipo de evaluación no válido."
      });
    }

    const prompt = `
Crea una evaluación educativa sobre:

TEMA: ${topic}
TIPO: ${type === "practice" ? "Práctica" : "Examen final"}
PAÍS: ${country}
IDIOMA: ${language}
NIVEL: ${level}
ESCALA DE NOTAS: ${scale}

REGLAS IMPORTANTES:

1. Decide tú cuántas preguntas necesita este tema.
2. No uses una cantidad fija de preguntas.
3. Considera la extensión, dificultad y cantidad de conceptos.
4. No repitas preguntas.
5. Combina preguntas fáciles, intermedias y difíciles.
6. Si el tema es conceptual, crea preguntas de comprensión.
7. Si es matemático, incluye ejercicios para resolver.
8. Cada pregunta debe tener cuatro opciones.
9. Solo una opción debe ser correcta.
10. Incluye una explicación de la respuesta correcta.
11. No crees preguntas innecesarias para aumentar la cantidad.

Devuelve exclusivamente JSON válido con esta estructura:

{
  "title": "Título de la evaluación",
  "questions": [
    {
      "question": "Pregunta",
      "options": ["A", "B", "C", "D"],
      "answerIndex": 0,
      "explanation": "Explicación"
    }
  ]
}

answerIndex debe ser un número de 0 a 3.
La cantidad de preguntas debe ser la que realmente necesite el tema.
`;

    const output = await askAI(prompt, 6000);
    const parsed = parseJSON(output);

    if (
      !Array.isArray(parsed.questions) ||
      parsed.questions.length < 1 ||
      parsed.questions.length > 40
    ) {
      throw new Error("Cantidad de preguntas no válida.");
    }

    for (const q of parsed.questions) {
      if (
        typeof q.question !== "string" ||
        !Array.isArray(q.options) ||
        q.options.length !== 4 ||
        q.options.some(o => typeof o !== "string") ||
        !Number.isInteger(q.answerIndex) ||
        q.answerIndex < 0 ||
        q.answerIndex > 3 ||
        typeof q.explanation !== "string"
      ) {
        throw new Error("Una pregunta está incompleta.");
      }
    }

    res.json(parsed);

  } catch (error) {
    console.error("Error en evaluación:", error.message);

    res.status(500).json({
      error: "No se pudo crear la evaluación."
    });
  }
});

// CORRECCIÓN DE EVALUACIONES
app.post("/api/grade", (req, res) => {
  try {
    const { questions, answers, scale = "1 a 10" } = req.body || {};

    if (
      !Array.isArray(questions) ||
      !Array.isArray(answers) ||
      questions.length === 0 ||
      questions.length !== answers.length ||
      questions.length > 40
    ) {
      return res.status(400).json({
        error: "Las respuestas no son válidas."
      });
    }

    let correct = 0;

    questions.forEach((question, index) => {
      if (answers[index] === question.answerIndex) {
        correct++;
      }
    });

    const match = String(scale).match(/(\d+)\s*a\s*(\d+)/i);
    const min = match ? Number(match[1]) : 1;
    const max = match ? Number(match[2]) : 10;

    const percentage = correct / questions.length * 100;
    const grade = min + (percentage / 100) * (max - min);

    res.json({
      total: questions.length,
      correct,
      incorrect: questions.length - correct,
      percentage: Math.round(percentage * 100) / 100,
      grade: Math.round(grade * 100) / 100,
      scale,
      results: questions.map((q, i) => ({
        question: q.question,
        correct: answers[i] === q.answerIndex,
        correctAnswer: q.options[q.answerIndex],
        explanation: q.explanation
      }))
    });

  } catch (error) {
    console.error("Error al corregir:", error.message);

    res.status(500).json({
      error: "No se pudo corregir la evaluación."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`AulaNova funcionando en el puerto ${PORT}`);
});
