const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    slotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Slot",
      required: true,
    },
    patientName: {
      type: String,
      required: true,
    },

    phone: {
      type: String,
    },

    age: {
      type: Number,
    },

    visitType: {
      type: String,
    },

    note: {
      type: String,
      default: "",
    },

    date: {
      type: Date,
      required: true,
    },

    from: {
      type: String,
    },

    to: {
      type: String,
    },

    document: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["Pending", "Accepted", "Completed", "Cancelled"],
      default: "Pending",
    },

    cancelledBy: {
      type: String,
      enum: ["User", "Doctor"],
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

appointmentSchema.index(
  { slotId: 1 },
  {
    name: "active_slot_unique",
    unique: true,

    partialFilterExpression: {
      status: {
        $in: ["Pending", "Accepted"],
      },
    },
  },
);

module.exports = mongoose.model("Appointment", appointmentSchema);
 