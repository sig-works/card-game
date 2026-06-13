import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repository = process.env.GITHUB_REPOSITORY?.split('/')[1];
const owner = process.env.GITHUB_REPOSITORY_OWNER;
const isUserSite = Boolean(repository && owner && repository.toLowerCase() === `${owner.toLowerCase()}.github.io`);
const base = process.env.BASE_PATH ?? (repository && !isUserSite ? `/${repository}/` : '/');

export default defineConfig({
  base,
  plugins: [react()]
});
