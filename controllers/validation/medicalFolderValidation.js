const Joi = require("joi");

const diseases = [
  "Diabetes",
  "Hypertension",
  "Heart Disease",
  "Asthma",
  "Cancer",
  "Kidney Disease",
  "Liver Disease",
  "Arthritis",
  "Migraine",
  "Epilepsy",
  "Thyroid Disorder",
  "Anemia",
  "Depression",
  "Anxiety",
  "COVID-19",
  "Other",
];

const createFolderValidation = Joi.object({
  disease: Joi.string()
    .valid(...diseases)
    .required(),
});

const updateFolderValidation = Joi.object({
  disease: Joi.string().valid(...diseases),
}).min(1);

module.exports = {
  createFolderValidation,
  updateFolderValidation,
};
