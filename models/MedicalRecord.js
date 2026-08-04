const mongoose = require("mongoose");

const medicalRecordSchema = new mongoose.Schema(
  {
    folderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicalFolder",
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    doctorName: {
      type: String,
      required: true,
      trim: true,
    },

    recordDate: {
      type: Date,
      required: true,
    },

    documents: [
      {
        type: String,
      },
    ],
  },

  {
    timestamps: true,
  },
);

module.exports = mongoose.model("MedicalRecord", medicalRecordSchema);
