const mongoose = require("mongoose");

const medicalFolderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    disease: {
      type: String,
      required: true,
      enum: [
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
      ],
    },

    qrToken: {
      type: String,
      default: null,
    },

    qrExpiresAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

medicalFolderSchema.index({ userId: 1, disease: 1 }, { unique: true });

module.exports = mongoose.model("MedicalFolder", medicalFolderSchema);
