# Doc Assistant

Chat con streaming en tiempo real que responde preguntas basándose en un PDF que subís. Pensado como proyecto de portfolio para mostrar manejo de:

- **Streaming de respuestas** (Server-Sent Events) consumido chunk por chunk en el frontend
- **RAG básico**: extracción de texto de PDF en el browser (`pdfjs-dist`) y uso como contexto del modelo
- **Estados de carga/error** prolijos en la UI
- **Persistencia** del historial en `localStorage`
- **Backend serverless** (Vercel Function) que oculta la API key del cliente

## Stack

- React 18 + TypeScript + Vite
- Vercel Serverless Functions (`/api/chat.ts`)
- API de Anthropic (Claude) con streaming
- `react-markdown` para renderizar las respuestas
- `pdfjs-dist` para extraer texto de PDFs

## Correr en local

```bash
npm install
cp .env.example .env.local
# completá .env.local con tu ANTHROPIC_API_KEY

# necesitás el CLI de Vercel para simular las funciones serverless en local:
npm install -g vercel
vercel dev
```

Esto levanta el frontend y las funciones de `/api` juntos en `http://localhost:3000`.

Si solo querés tocar la UI sin el backend, `npm run dev` levanta nada más Vite, pero las llamadas a `/api/chat` van a fallar sin `vercel dev` corriendo.

## Deploy

1. Subí este repo a GitHub (ver instrucciones más abajo si todavía no lo hiciste).
2. Entrá a [vercel.com](https://vercel.com), importá el repo.
3. En **Settings → Environment Variables**, agregá `ANTHROPIC_API_KEY` con tu key real.
4. Deploy. Listo, te da una URL pública para compartir en tu portfolio.

## Subir este código a tu GitHub

Desde la carpeta del proyecto:

```bash
git init
git add .
git commit -m "Initial commit: doc assistant con streaming y RAG básico"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/doc-assistant.git
git push -u origin main
```

Reemplazá `TU_USUARIO` por tu usuario de GitHub. Si es la primera vez que usás git desde esta máquina, te va a pedir autenticarte — la forma recomendada es `gh auth login` (GitHub CLI) en vez de pegar tokens a mano.

## Estructura

```
doc-assistant/
├── api/
│   └── chat.ts          # función serverless: llama a Anthropic con streaming
├── src/
│   ├── components/
│   │   ├── ChatWindow.tsx
│   │   ├── MessageBubble.tsx
│   │   └── FileUpload.tsx
│   ├── hooks/
│   │   └── useChatStream.ts   # maneja el consumo del stream SSE
│   ├── utils/
│   │   └── pdf.ts             # extracción de texto de PDF
│   ├── styles/index.css
│   ├── App.tsx
│   └── main.tsx
└── vercel.json
```

## Próximos pasos posibles

- Vector store real (ej. embeddings + búsqueda semántica) en vez de mandar todo el texto del PDF como contexto
- Function calling para que el asistente pueda citar la página exacta del PDF
- Multi-documento (varios PDFs en la misma conversación)
