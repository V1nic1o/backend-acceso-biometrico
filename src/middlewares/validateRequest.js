export const validateRequest = (schema) => (req, res, next) => {
  const parse = schema.safeParse({ body: req.body, params: req.params, query: req.query });
  if (!parse.success) {
    return res.status(400).json({ error: 'Validation error', details: parse.error.flatten() });
  }
  next();
};