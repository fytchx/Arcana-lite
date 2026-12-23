import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use((req, res, next) => {
  if (/^\/(arcana-data(\/|$)|server\.js$|package(-lock)?\.json$)/i.test(req.path)) {
    return res.status(404).end();
  }
  if (req.path.endsWith('.webmanifest')) {
    res.type('application/manifest+json');
  }
  next();
});

app.use(express.static(__dirname, {
  index: 'index.html',
  dotfiles: 'ignore',
  redirect: true,
}));

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Arcana Lite listening on http://${HOST}:${PORT}`);
});
