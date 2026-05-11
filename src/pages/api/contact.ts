import type { APIRoute } from "astro";

const honeypotDelay = 3000;
const rateLimitMap = new Map<string, { count: number; timestamp: number }>();
const RATE_LIMIT_WINDOW = 30000;
const RATE_LIMIT_MAX = 1;

const sanitize = (input: string): string => {
  return input
    .replace(/[<>'"&]/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+=/gi, "")
    .trim()
    .slice(0, 5000);
};

const validateEmail = (email: string): boolean => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    const ip = clientAddress || "unknown";

    const rateLimit = rateLimitMap.get(ip);
    const now = Date.now();

    if (rateLimit) {
      if (now - rateLimit.timestamp < RATE_LIMIT_WINDOW) {
        if (rateLimit.count >= RATE_LIMIT_MAX) {
          return new Response(
            JSON.stringify({ error: "Demasiadas solicitudes. Intenta más tarde." }),
            { status: 429, headers: { "Content-Type": "application/json" } }
          );
        }
        rateLimit.count++;
      } else {
        rateLimitMap.set(ip, { count: 1, timestamp: now });
      }
    } else {
      rateLimitMap.set(ip, { count: 1, timestamp: now });
    }

    const body = await request.json();
    const { nombre, email, telefono, asunto, mensaje, website } = body;

    if (website) {
      return new Response(
        JSON.stringify({ error: "Error en la solicitud." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!nombre || !email || !asunto || !mensaje) {
      return new Response(
        JSON.stringify({ error: "Por favor completa todos los campos requeridos." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!validateEmail(email)) {
      return new Response(
        JSON.stringify({ error: "Correo electrónico inválido." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    await new Promise((resolve) => setTimeout(resolve, honeypotDelay));

    const sanitizedData = {
      nombre: sanitize(nombre),
      email: sanitize(email),
      telefono: telefono ? sanitize(telefono) : "",
      asunto: sanitize(asunto),
      mensaje: sanitize(mensaje),
      timestamp: new Date().toISOString(),
      ip: ip,
    };

    console.log("[Contact Form] Nuevo mensaje:", sanitizedData);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Mensaje recibido. Te contactaremos a la brevedad.",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("[Contact Form] Error:", error);
    return new Response(
      JSON.stringify({ error: "Error al procesar tu solicitud. Intenta nuevamente." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};

export const ALL: APIRoute = () => {
  return new Response(
    JSON.stringify({ error: "Método no permitido." }),
    { status: 405, headers: { "Content-Type": "application/json" } }
  );
};