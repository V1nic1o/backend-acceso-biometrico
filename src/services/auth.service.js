import { User, Authenticator } from '../models/index.js';
import { hash, compare } from '../utils/crypto.js';
import { env } from '../config/env.js';
import jwt from 'jsonwebtoken';

import {
  generateRegistrationOptions as genRegOpts,
  verifyRegistrationResponse as verifyRegResp,
  generateAuthenticationOptions as genAuthOpts,
  verifyAuthenticationResponse as verifyAuthResp,
} from '@simplewebauthn/server';

const rpID = env.webauthn.rpID;
const rpName = env.webauthn.rpName;
const origin = env.webauthn.origin;

const challengeStore = new Map(); // key: userId

const toBytes = (str) => Buffer.from(str, 'utf8');
const toNodeBuffer = (v, encoding = 'base64url') => {
  if (!v && v !== 0) return undefined;
  if (Buffer.isBuffer(v)) return v;
  if (v instanceof Uint8Array) return Buffer.from(v);
  if (v instanceof ArrayBuffer) return Buffer.from(new Uint8Array(v));
  if (typeof v === 'string') {
    try { return Buffer.from(v, encoding); } catch { /* fallthrough */ }
  }
  if (Array.isArray(v)) return Buffer.from(Uint8Array.from(v));
  return undefined;
};

/* -------------------- Password (opcional) -------------------- */
export async function registerPasswordUser({ email, password, displayName }) {
  const exists = await User.findOne({ where: { email } });
  if (exists) throw new Error('Email ya registrado');

  const user = await User.create({
    email,
    displayName,
    passwordHash: password ? await hash(password) : null,
  });

  return { id: user.id, email: user.email, displayName: user.displayName };
}

export async function loginWithPassword({ email, password }) {
  const user = await User.findOne({ where: { email } });
  if (!user || !user.passwordHash || !(await compare(password, user.passwordHash))) {
    throw Object.assign(new Error('Credenciales inválidas'), { status: 401 });
  }
  const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '1d' });
  return { token, user: { id: user.id, email: user.email, displayName: user.displayName } };
}

/* ------------------------ WebAuthn --------------------------- */
export async function generateRegistrationOptions({ email }) {
  let user = await User.findOne({ where: { email } });
  if (!user) user = await User.create({ email });

  const authenticators = await Authenticator.findAll({ where: { userId: user.id } });

  const userIdBytes = toBytes(user.id);

  const options = await genRegOpts({
    rpID,
    rpName,
    userID: userIdBytes,      // bytes (v12+)
    userName: email,
    attestationType: 'none',
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      residentKey: 'preferred',
      userVerification: 'required',
    },
    excludeCredentials: authenticators.map((a) => ({
      id: toNodeBuffer(a.credentialID),
      type: 'public-key',
    })),
  });

  challengeStore.set(user.id, options.challenge);
  return { options, userId: user.id };
}

export async function verifyRegistrationResponse({ userId, attestationResponse }) {
  const expectedChallenge = challengeStore.get(userId);
  if (!expectedChallenge) throw new Error('Challenge no encontrado');

  // Logs de entrada
  console.log('[webauthn] verifyRegistrationResponse - userId:', userId);
  console.log('[webauthn] attestationResponse keys:', Object.keys(attestationResponse || {}));
  console.log('[webauthn] attestationResponse.response keys:', Object.keys(attestationResponse?.response || {}));

  const verification = await verifyRegResp({
    response: attestationResponse,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
  });

  console.log('[webauthn] verification.verified =>', verification.verified);
  console.log('[webauthn] registrationInfo keys =>', Object.keys(verification.registrationInfo || {}));

  if (!verification.verified) {
    throw Object.assign(new Error('Registro WebAuthn inválido'), { status: 400 });
  }

  // v13+: credenciales dentro de registrationInfo.credential.{id, publicKey, counter}
  const info = verification.registrationInfo || {};
  const credObj = info.credential || {}; // v13
  // Compatibilidad con versiones anteriores: credentialID/credentialPublicKey en raíz
  const credentialID =
    toNodeBuffer(credObj.id) || toNodeBuffer(info.credentialID);
  const credentialPublicKey =
    toNodeBuffer(credObj.publicKey) || toNodeBuffer(info.credentialPublicKey);
  const counter =
    typeof credObj.counter === 'number'
      ? credObj.counter
      : typeof info.counter === 'number'
      ? info.counter
      : 0;

  console.log('[webauthn] credentialID length =>', credentialID?.length);
  console.log('[webauthn] credentialPublicKey length =>', credentialPublicKey?.length);
  console.log('[webauthn] counter =>', counter);

  if (!credentialID || !credentialPublicKey) {
    throw Object.assign(
      new Error('Respuesta incompleta del autenticador (credentialID/credentialPublicKey ausentes)'),
      { status: 400 }
    );
  }

  await Authenticator.create({
    userId,
    credentialID,
    credentialPublicKey,
    counter,
    credentialDeviceType: info.credentialDeviceType ?? null,
    credentialBackedUp: info.credentialBackedUp ?? null,
  });

  challengeStore.delete(userId);
  return { verified: true };
}

export async function generateAuthenticationOptions({ email }) {
  const user = await User.findOne({ where: { email } });
  if (!user) throw Object.assign(new Error('Usuario no encontrado'), { status: 404 });

  const authenticators = await Authenticator.findAll({ where: { userId: user.id } });

  const options = await genAuthOpts({
    rpID,
    userVerification: 'required',
    allowCredentials: authenticators.map((a) => ({
      id: toNodeBuffer(a.credentialID),
      type: 'public-key',
    })),
  });

  challengeStore.set(user.id, options.challenge);
  return { options, userId: user.id };
}

export async function verifyAuthenticationResponse({ userId, assertionResponse }) {
  const expectedChallenge = challengeStore.get(userId);
  if (!expectedChallenge) throw new Error('Challenge no encontrado');

  const authenticators = await Authenticator.findAll({ where: { userId } });

  const getAuthr = (idBuf) =>
    authenticators.find((a) => Buffer.compare(toNodeBuffer(a.credentialID), idBuf) === 0);

  const verification = await verifyAuthResp({
    response: assertionResponse,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    authenticator: (() => {
      const idBuf = toNodeBuffer(assertionResponse.rawId, 'base64url');
      const a = getAuthr(idBuf);
      if (!a) throw Object.assign(new Error('Authenticator no encontrado'), { status: 400 });
      return {
        credentialID: toNodeBuffer(a.credentialID),
        credentialPublicKey: toNodeBuffer(a.credentialPublicKey),
        counter: a.counter,
        transports: a.transports || [],
      };
    })(),
  });

  console.log('[webauthn] auth verification.verified =>', verification.verified);

  if (verification.verified) {
    const idBuf = toNodeBuffer(assertionResponse.rawId, 'base64url');
    const a = authenticators.find(
      (x) => Buffer.compare(toNodeBuffer(x.credentialID), idBuf) === 0
    );
    if (a) await a.update({ counter: verification.authenticationInfo.newCounter });

    challengeStore.delete(userId);
    return { verified: true };
  }
  throw Object.assign(new Error('Autenticación WebAuthn inválida'), { status: 401 });
}               