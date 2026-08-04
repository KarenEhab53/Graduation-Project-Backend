const Joi = require("joi");

const createMedicalRecordValidation = Joi.object({
  title: Joi.string().trim().min(3).max(100).required(),

  description: Joi.string().trim().min(3).max(200).required(),

  doctorName: Joi.string().trim().min(3).max(100).required(),

  recordDate: Joi.date().required(),
});

// removeDocuments carries the URLs of existing documents to drop from the
// array. It can arrive as a single string (one doc removed) or an array
// (multiple), depending on how many were appended to the FormData — both
// need to be explicitly allowed here or Joi will reject the shape.
const updateMedicalRecordValidation = Joi.object({
  title: Joi.string().trim().min(3).max(100),

  description: Joi.string().trim().min(3).max(200),

  doctorName: Joi.string().trim().min(3).max(100),

  recordDate: Joi.date(),

  removeDocuments: Joi.alternatives().try(
    Joi.array().items(Joi.string()),
    Joi.string(),
  ),
}).min(1);

module.exports = {
  createMedicalRecordValidation,
  updateMedicalRecordValidation,
};
