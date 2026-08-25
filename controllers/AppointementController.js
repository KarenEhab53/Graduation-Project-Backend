const Slot = require("../models/Slots");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");

const { bookAppointmentSchema } = require("./validation/appointmentValidation");

// ================= BOOK APPOINTMENT =================

const bookAppointment = async (req, res) => {
  try {
    const { error, value } = bookAppointmentSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: error.details.map((item) => item.message),
      });
    }

    const { slotId, patientName, phone, age, visitType, note } = value;

    const patientId = req.user.id;

    // Reserve slot
    const slot = await Slot.findOneAndUpdate(
      {
        _id: slotId,
        isBooked: false,
      },
      {
        $set: {
          isBooked: true,
          bookedBy: patientId,
        },
      },
      {
        new: true,
      },
    );

    if (!slot) {
      return res.status(409).json({
        success: false,
        message: "This slot is already booked or unavailable",
      });
    }

    let documentUrl = null;

    if (req.file) {
      documentUrl = `/uploads/${req.file.filename}`;
    }

    try {
      const appointment = await Appointment.create({
        patientId,
        doctorId: slot.doctorId,
        slotId: slot._id,

        patientName,
        phone,
        age,
        visitType,
        note: note || "",

        date: slot.date,
        from: slot.from,
        to: slot.to,

        document: documentUrl,

        status: "Pending",
      });

      return res.status(201).json({
        success: true,
        message: "Appointment booked successfully",
        appointment,
      });
    } catch (appointmentError) {
      // Release slot if appointment creation fails
      await Slot.findByIdAndUpdate(slot._id, {
        $set: {
          isBooked: false,
          bookedBy: null,
        },
      });

      throw appointmentError;
    }
  } catch (error) {
    console.error("Book appointment error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This slot already has an active appointment",
        keyPattern: error.keyPattern,
        keyValue: error.keyValue,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to book appointment",
      error: error.message,
    });
  }
};

// ================= GET PATIENT APPOINTMENTS =================
// Patient sees only Pending and Accepted appointments

const getMyAppointment = async (req, res) => {
  try {
    const patientId = req.user.id;

    const appointments = await Appointment.find({
      patientId,
      status: {
        $in: ["Pending", "Accepted"],
      },
    })
      .populate({
        path: "doctorId",
        populate: {
          path: "userId",
          select: "name email phone profileImage",
        },
      })
      .populate("slotId")
      .sort({
        date: 1,
        from: 1,
      });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    console.error("Get my appointments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get appointments",
      error: error.message,
    });
  }
};

// ================= GET DOCTOR APPOINTMENTS =================

const getDoctorAppointments = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find doctor profile from logged-in user
    const doctor = await Doctor.findOne({ userId });

    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: "Only doctors can view doctor appointments",
      });
    }

    const { status } = req.query;

    const filter = {
      doctorId: doctor._id,
    };

    // Optional filtering
    if (status) {
      filter.status = status;
    }

    const appointments = await Appointment.find(filter)
      .populate("patientId", "name email phone profileImage location")
      .populate("slotId")
      .sort({
        date: 1,
        from: 1,
      });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    console.error("Get doctor appointments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get doctor appointments",
      error: error.message,
    });
  }
};

// ================= ACCEPT APPOINTMENT =================

const acceptAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const userId = req.user.id;

    // Get logged-in doctor's profile
    const doctor = await Doctor.findOne({ userId });

    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: "Only doctors can accept appointments",
      });
    }

    // Doctor can only accept HIS appointment
    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: appointmentId,
        doctorId: doctor._id,
        status: "Pending",
      },
      {
        $set: {
          status: "Accepted",
        },
      },
      {
        new: true,
      },
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message:
          "Appointment not found, already processed, or does not belong to you",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Appointment accepted successfully",
      appointment,
    });
  } catch (error) {
    console.error("Accept appointment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to accept appointment",
      error: error.message,
    });
  }
};

// ================= REJECT / CANCEL BY DOCTOR =================

const rejectAppointmentByDoctor = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const userId = req.user.id;

    // Find logged-in doctor
    const doctor = await Doctor.findOne({ userId });

    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: "Only doctors can reject appointments",
      });
    }

    // Doctor can only reject HIS pending appointment
    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: appointmentId,
        doctorId: doctor._id,
        status: "Pending",
      },
      {
        $set: {
          status: "Cancelled",
          cancelledBy: "Doctor",
        },
      },
      {
        new: true,
      },
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message:
          "Appointment not found, already processed, or does not belong to you",
      });
    }

    // Release slot so another patient can book
    await Slot.findByIdAndUpdate(appointment.slotId, {
      $set: {
        isBooked: false,
        bookedBy: null,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Appointment rejected successfully",
      appointment,
    });
  } catch (error) {
    console.error("Reject appointment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to reject appointment",
      error: error.message,
    });
  }
};

// ================= COMPLETE APPOINTMENT =================

const completeAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const userId = req.user.id;

    const doctor = await Doctor.findOne({ userId });

    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: "Only doctors can complete appointments",
      });
    }

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: appointmentId,
        doctorId: doctor._id,
        status: "Accepted",
      },
      {
        $set: {
          status: "Completed",
        },
      },
      {
        new: true,
      },
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message:
          "Appointment not found, not accepted, or does not belong to you",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Appointment completed successfully",
      appointment,
    });
  } catch (error) {
    console.error("Complete appointment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to complete appointment",
      error: error.message,
    });
  }
};

// ================= CANCEL BY USER =================

const cancelAppointmentByUser = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const patientId = req.user.id;

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: appointmentId,
        patientId,
        status: "Pending",
      },
      {
        $set: {
          status: "Cancelled",
          cancelledBy: "User",
        },
      },
      {
        new: true,
      },
    );

    if (!appointment) {
      return res.status(403).json({
        success: false,
        message: "You can only cancel your own pending appointments",
      });
    }

    // Release the slot
    await Slot.findByIdAndUpdate(appointment.slotId, {
      $set: {
        isBooked: false,
        bookedBy: null,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully",
      appointment,
    });
  } catch (error) {
    console.error("Cancel appointment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel appointment",
      error: error.message,
    });
  }
};

module.exports = {
  bookAppointment,
  getMyAppointment,
  getDoctorAppointments,
  acceptAppointment,
  rejectAppointmentByDoctor,
  completeAppointment,
  cancelAppointmentByUser,
};
