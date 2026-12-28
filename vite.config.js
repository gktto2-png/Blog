import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'copy-direct-open-scripts',
      closeBundle() {
        const destination = path.resolve('dist/src');
        fs.mkdirSync(destination, { recursive: true });
        fs.copyFileSync(path.resolve('src/app.js'), path.join(destination, 'app.js'));
        fs.copyFileSync(path.resolve('src/posts.js'), path.join(destination, 'posts.js'));
      },
    },
  ],
});
