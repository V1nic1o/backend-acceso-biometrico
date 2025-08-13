import * as service from '../services/auth.service.js';

export async function registerPasswordUser(req, res, next) {
  try {
    const data = await service.registerPasswordUser(req.body);
    res.status(201).json(data);
  } catch (e) {
    next(e);
  }
}

export async function loginWithPassword(req, res, next) {
  try {
    const data = await service.loginWithPassword(req.body);
    res.json(data);
  } catch (e) {
    next(e);
  }
}

// WebAuthn
export async function generateRegistrationOptions(req, res, next) {
  try {
    const data = await service.generateRegistrationOptions(req.body);
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function verifyRegistrationResponse(req, res, next) {
  try {
    const { userId, attestationResponse } = req.body;
    const data = await service.verifyRegistrationResponse({ userId, attestationResponse });
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function generateAuthenticationOptions(req, res, next) {
  try {
    const data = await service.generateAuthenticationOptions(req.body);
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function verifyAuthenticationResponse(req, res, next) {
  try {
    const data = await service.verifyAuthenticationResponse(req.body);
    res.json(data);
  } catch (e) {
    next(e);
  }
}