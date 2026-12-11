import mongoose from "mongoose";

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success){
    return res.status(400).json({
    success: false,
    message: "Invalid request",
    errors: result.error.issues.map(({ path, message }) => ({
        path,
        message,
    })),
    })
}

  req.body = result.data;
  next();

};
export const validateIds = (req, res, next) => {
  if (Object.values(req.params).some((id) => !mongoose.isObjectIdOrHexString(id)))
    return res.status(400).json({ success: false, message: "Invalid ID" });

  next();
};
