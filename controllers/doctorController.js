const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Slot = require("../models/Slots");
const sendEmail = require("../services/emailService");
const Appointment = require("../models/Appointment");

const {
  doctorProfileValidation,
  updateProfileValidation,
} = require("./validation/doctorValidation");
const { slotsValidation } = require("./validation/slotsValidation");
// ================= GET DOCTORS =================
const getAllDoctors = async (req, res) => {
  try {
    const doctors = await User.find({ role: "doctor" });
    if (!doctors || doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No doctors found",
      });
    }
    res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors,
    });
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};
// ================= APPROVE DOCTOR =================
const ApproveDoctor = async (req, res) => {
  try {
    const doctor = await User.findById(req.params.id);

    if (!doctor || doctor.role !== "doctor") {
      return res.status(404).json({ message: "Doctor not found" });
    }

    doctor.doctorInfo.status = "approved";
    await doctor.save();

    await sendEmail(
      doctor.email,
      "Account Approved",
      "Your doctor account has been approved. You can now login.",
    );

    res.status(200).json({
      message: "Doctor approved successfully",
      data: doctor,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// ================= REVOKE (REJECT) DOCTOR =================
const revokeDoctor = async (req, res) => {
  try {
    const doctor = await User.findById(req.params.id);

    if (!doctor || doctor.role !== "doctor") {
      return res.status(404).json({ message: "Doctor not found" });
    }

    doctor.doctorInfo.status = "rejected";
    await doctor.save();

    await sendEmail(
      doctor.email,
      "Account Rejected",
      "Your doctor account has been rejected. Please contact support.",
    );

    res.status(200).json({
      message: "Doctor rejected successfully",
      data: doctor,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// ================= Doctor Profile =================
const addDoctorProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const { error, value } = doctorProfileValidation.validate(req.body);

    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const user = await User.findById(userId);
    if (!user || user.role !== "doctor") {
      return res.status(403).json({ message: "Only doctors allowed" });
    }

    const existing = await Doctor.findOne({ userId });

    if (existing) {
      return res.status(400).json({ message: "Profile already exists" });
    }

    const doctor = await Doctor.create({
      userId,
      ...value,
    });

    res.status(201).json({
      message: "Doctor profile created successfully",
      doctorInfo: doctor,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// ================= UPDATE Doctor Profile =================
const updateDoctorProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { error, value } = updateProfileValidation.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      return res.status(400).json({
        message: error.details[0].message,
      });
    }
    const user = await User.findById(userId);
    if (!user || user.role !== "doctor") {
      return res.status(403).json({ message: "Only doctors allowed" });
    }
    const doctor = await Doctor.findOne({ userId });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Only doctors can update profile",
      });
    }

    Object.keys(value).forEach((key) => {
      doctor[key] = value[key];
    });

    await doctor.save();

    return res.status(200).json({
      success: true,
      message: "Doctor profile updated successfully",
      data: doctor,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// ================= GET Doctor Profile =================
const getDoctorProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const doctor = await Doctor.findById(id).populate(
      "userId",
      "name email phone profileImage location",
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor Profile not found",
      });
    }

    const slots = await Slot.find({
      doctorId: doctor._id,
      isBooked: false,
    });

    res.status(200).json({
      success: true,
      data: {
        ...doctor.toObject(),
        slots,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// ================= GET MY Doctor Profile (logged-in doctor, no id needed) =================
const getMyDoctorProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const doctor = await Doctor.findOne({ userId }).populate(
      "userId",
      "name email phone profileImage location",
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor Profile not found",
      });
    }

    const slots = await Slot.find({
      doctorId: doctor.id,
      isBooked: false,
    });

    res.status(200).json({
      success: true,
      data: {
        ...doctor.toObject(),
        slots,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// ================= get All Doctor Profile =================

const getAllDoctorProfile = async (req, res) => {
  try {
    const { city, specialty, name } = req.query;

    const doctorFilter = {};
    if (specialty) {
      doctorFilter.specialty = { $regex: specialty, $options: "i" };
    }

    let doctors = await Doctor.find(doctorFilter).populate(
      "userId",
      "name email phone profileImage location",
    );

    // Filter by city and name (on the populated userId fields)
    if (city) {
      const cityRegex = new RegExp(city, "i");
      doctors = doctors.filter(
        (doc) => doc.userId && cityRegex.test(doc.userId.location || ""),
      );
    }

    if (name) {
      const nameRegex = new RegExp(name, "i");
      doctors = doctors.filter(
        (doc) => doc.userId && nameRegex.test(doc.userId.name || ""),
      );
    }

    if (!doctors.length) {
      return res.status(404).json({
        success: false,
        message: "No doctors found",
      });
    }

    // Attach available slots to each doctor
    const doctorsWithSlots = await Promise.all(
      doctors.map(async (doctor) => {
        const slots = await Slot.find({
          doctorId: doctor._id,
          isBooked: false,
        });
        return { ...doctor.toObject(), slots };
      }),
    );

    res.status(200).json({
      success: true,
      count: doctorsWithSlots.length,
      data: doctorsWithSlots,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// ================= ADD Doctor SLOTS =================
const toMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

const toTime = (mins) => {
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
};
const createSlots = async (req, res) => {
  try {
    const { date, from, to } = req.body;

    // Logged-in user's ID
    const userId = req.user.id;

    if (!date || !from || !to) {
      return res.status(400).json({
        success: false,
        message: "Date, from and to are required",
      });
    }

    // Find the Doctor profile
    const doctor = await Doctor.findOne({
      userId,
    });

    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    // IMPORTANT:
    // Use Doctor._id, NOT User._id
    const doctorId = doctor._id;

    const slots = [];

    const [fromHour, fromMinute] = from.split(":").map(Number);
    const [toHour, toMinute] = to.split(":").map(Number);

    let currentMinutes = fromHour * 60 + fromMinute;
    const endMinutes = toHour * 60 + toMinute;

    if (currentMinutes >= endMinutes) {
      return res.status(400).json({
        success: false,
        message: "Invalid time range",
      });
    }

    while (currentMinutes < endMinutes) {
      const nextMinutes = currentMinutes + 30;

      if (nextMinutes > endMinutes) {
        break;
      }

      const currentHour = Math.floor(currentMinutes / 60);
      const currentMinute = currentMinutes % 60;

      const nextHour = Math.floor(nextMinutes / 60);
      const nextMinute = nextMinutes % 60;

      const slotFrom = `${String(currentHour).padStart(2, "0")}:${String(
        currentMinute,
      ).padStart(2, "0")}`;

      const slotTo = `${String(nextHour).padStart(2, "0")}:${String(
        nextMinute,
      ).padStart(2, "0")}`;

      const slot = await Slot.create({
        doctorId: doctorId,
        date,
        from: slotFrom,
        to: slotTo,

        // New slot is available
        isBooked: false,
        bookedBy: null,
      });

      slots.push(slot);

      currentMinutes = nextMinutes;
    }

    return res.status(201).json({
      success: true,
      message: "Slots created successfully",
      doctorId: doctor._id,
      slots,
    });
  } catch (error) {
    console.error("Create slots error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "One or more slots already exist",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create slots",
      error: error.message,
    });
  }
};

const getAvailableSlots = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Date is required",
      });
    }

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const slots = await Slot.find({
      doctorId,
      date: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
      isBooked: false,
    }).sort({
      from: 1,
    });

    return res.status(200).json({
      success: true,
      slots,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to get available slots",
      error: error.message,
    });
  }
};

module.exports = {
  ApproveDoctor,
  revokeDoctor,
  getAllDoctors,
  addDoctorProfile,
  updateDoctorProfile,
  getDoctorProfile,
  getMyDoctorProfile,
  createSlots,
  getAllDoctorProfile,
  getAvailableSlots 
};
