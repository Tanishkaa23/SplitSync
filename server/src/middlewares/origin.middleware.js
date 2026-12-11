export const verifyOrigin = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("Origin");
  if (
    (origin &&
      origin !== (process.env.CLIENT_ORIGIN || "http://localhost:5173")) ||
    req.get("Sec-Fetch-Site") === "cross-site"
  )
    return res
      .status(403)
      .json({ success: false, message: "Origin not allowed" });
  next();
};
