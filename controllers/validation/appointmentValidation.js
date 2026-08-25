const Joi = require("joi");

const bookAppointmentSchema = Joi.object({
  slotId: Joi.string().hex().length(24).required().messages({
    "any.required": "Slot ID is required",
    "string.empty": "Slot ID is required",
    "string.hex": "Invalid Slot ID",
    "string.length": "Invalid Slot ID",
  }),

  patientName: Joi.string().trim().min(3).max(100).required().messages({
    "any.required": "Patient name is required",
    "string.empty": "Patient name is required",
    "string.min": "Patient name must be at least 3 characters",
    "string.max": "Patient name must not exceed 100 characters",
  }),

  phone: Joi.string()
    .trim()
    .pattern(/^[0-9+\-\s()]{7,20}$/)
    .required()
    .messages({
      "any.required": "Phone number is required",
      "string.empty": "Phone number is required",
      "string.pattern.base": "Invalid phone number",
    }),

  age: Joi.number().integer().min(1).max(150).required().messages({
    "any.required": "Age is required",
    "number.base": "Age must be a number",
    "number.integer": "Age must be an integer",
    "number.min": "Age must be greater than 0",
    "number.max": "Invalid age",
  }),

  visitType: Joi.string().valid("Home", "Clinic").required().messages({
    "any.required": "Visit type is required",
    "any.only": "Visit type must be either Home or Clinic",
  }),

  note: Joi.string().trim().max(1000).allow("").optional(),
});

module.exports = {
  bookAppointmentSchema,
};
