export const notFound = (req, res) => res.status(404).json({ 
    success: false, message: "Route not found" 
});

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.code === 11000 ? 409 : ["ValidationError", "CastError"].includes(err.name) ? 400 : err.status || 500;

  if (status >= 500) console.error(err);
  
  res.status(status).json({
    success: false,
    message: status >= 500 ? "Internal server error" : err.code === 11000 ? "Record already exists" : err.message,
});
};
