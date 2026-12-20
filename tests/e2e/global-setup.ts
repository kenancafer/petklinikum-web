import { loadEnvConfig } from '@next/env';
import { resetContent } from '../fixtures/db';

export default async function globalSetup() {
  loadEnvConfig(process.cwd());
  await resetContent();
}
