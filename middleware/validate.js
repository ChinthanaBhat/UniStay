// Wraps a Joi schema into Express middleware. Never trust req.body directly.
function validate(schema, property = "body") {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      res.status(400);
      return next(new Error(error.details.map((d) => d.message).join("; ")));
    }

    req[property] = value;
    next();
  };
}

module.exports = validate;
