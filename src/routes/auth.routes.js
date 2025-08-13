import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { registerSchema } from '../validators/auth.schemas.js';

const router = Router();

// Password (opcional)
router.post('/register', validateRequest(registerSchema), controller.registerPasswordUser);
router.post('/login', controller.loginWithPassword);

// WebAuthn (Passkeys) — flujo en 4 endpoints
router.post('/webauthn/register/options', controller.generateRegistrationOptions);
router.post('/webauthn/register/verify', controller.verifyRegistrationResponse);
router.post('/webauthn/login/options', controller.generateAuthenticationOptions);
router.post('/webauthn/login/verify', controller.verifyAuthenticationResponse);

export default router;