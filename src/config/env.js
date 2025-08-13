import { config } from 'dotenv';

// Carga explícita del .env en el directorio de trabajo
config({ path: process.cwd() + '/.env' });

export const env = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'dev',
  origin: process.env.ORIGIN || 'http://localhost:5173',
  webauthn: {
    rpID: process.env.WEBAUTHN_RP_ID || 'localhost',
    rpName: process.env.WEBAUTHN_RP_NAME || 'backend',
    origin: process.env.WEBAUTHN_ORIGIN || 'http://localhost:5173'
  }
};