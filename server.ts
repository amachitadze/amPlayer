import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

import resolveHandler from './api/podcast/resolve';
import feedHandler from './api/podcast/feed';
import videoDescriptionHandler from './api/podcast/video-description';

import searchYouTubeHandler from './api/youtube/search';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

/**
 * Health check
 */
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

/**
 * Podcast API Endpoints (100% shared with Vercel Serverless Functions)
 */
app.all('/api/podcast/resolve', (req: Request, res: Response) => resolveHandler(req, res));
app.all('/api/podcast/feed', (req: Request, res: Response) => feedHandler(req, res));
app.all('/api/podcast/video-description', (req: Request, res: Response) => videoDescriptionHandler(req, res));

/**
 * YouTube Search Endpoint
 */
app.all('/api/youtube/search', (req: Request, res: Response) => searchYouTubeHandler(req, res));

async function startServer() {
  // Vite middleware in development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
