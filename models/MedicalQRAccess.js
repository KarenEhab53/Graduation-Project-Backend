const mongoose = require("mongoose");

const medicalQRAccessSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    folderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicalFolder",
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    permissions: {
      read: {
        type: Boolean,
        default: true,
      },

      create: {
        type: Boolean,
        default: true,
      },

      update: {
        type: Boolean,
        default: true,
      },

      delete: {
        type: Boolean,
        default: true,
      },
    },

    isRevoked: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

// MongoDB automatically deletes expired QR access
medicalQRAccessSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("MedicalQRAccess", medicalQRAccessSchema);
