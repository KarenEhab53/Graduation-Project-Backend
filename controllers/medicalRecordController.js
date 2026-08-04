const MedicalRecord = require("../models/MedicalRecord");
const MedicalFolder = require("../models/MedicalFolder");

const {
  createMedicalRecordValidation,
  updateMedicalRecordValidation,
} = require("./validation/medicalRecordValidation");

const createMedicalRecord = async (req, res) => {
  try {
    const { error } = createMedicalRecordValidation.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { folderId } = req.params;

    const userId = req.user.id;

    const medicalFolder = await MedicalFolder.findOne({
      _id: folderId,
      userId: userId,
    });

    if (!medicalFolder) {
      return res.status(404).json({
        success: false,
        message: "Medical folder not found",
      });
    }

    const { title, description, doctorName, recordDate } = req.body;

    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const documents = req.files?.documents
      ? req.files.documents.map((file) => `${baseUrl}/uploads/${file.filename}`)
      : [];

    const medicalRecord = await MedicalRecord.create({
      folderId: medicalFolder._id,
      title,
      description,
      doctorName,
      recordDate,
      documents,
    });

    return res.status(201).json({
      success: true,
      message: "Medical record created successfully.",
      record: medicalRecord,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getMedicalRecordsByFolder = async (req, res) => {
  try {
    const { folderId } = req.params;
    const userId = req.user.id;

    const medicalFolder = await MedicalFolder.findOne({
      _id: folderId,
      userId: userId,
    });

    if (!medicalFolder) {
      return res.status(404).json({
        success: false,
        message: "Medical folder not found",
      });
    }

    const records = await MedicalRecord.find({
      folderId: folderId,
    }).sort({
      recordDate: -1,
    });

    return res.status(200).json({
      success: true,
      folder: medicalFolder.disease,
      count: records.length,
      records,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateMedicalRecord = async (req, res) => {
  try {
    const { recordId } = req.params;

    const userId = req.user.id;

    const { error } = updateMedicalRecordValidation.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const medicalRecord = await MedicalRecord.findById(recordId);

    if (!medicalRecord) {
      return res.status(404).json({
        success: false,
        message: "Medical record not found",
      });
    }

    const medicalFolder = await MedicalFolder.findOne({
      _id: medicalRecord.folderId,
      userId: userId,
    });

    if (!medicalFolder) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update this record",
      });
    }

    if (req.body.title) {
      medicalRecord.title = req.body.title;
    }

    if (req.body.description) {
      medicalRecord.description = req.body.description;
    }

    if (req.body.doctorName) {
      medicalRecord.doctorName = req.body.doctorName;
    }

    if (req.body.recordDate) {
      medicalRecord.recordDate = req.body.recordDate;
    }

    // Remove requested documents first. removeDocuments can arrive as a
    // single string or an array, depending on how many were sent.
    if (req.body.removeDocuments) {
      const toRemove = Array.isArray(req.body.removeDocuments)
        ? req.body.removeDocuments
        : [req.body.removeDocuments];

      medicalRecord.documents = medicalRecord.documents.filter(
        (doc) => !toRemove.includes(doc),
      );
    }

    // Then add any newly uploaded documents.
    if (req.files && req.files.documents && req.files.documents.length > 0) {
      const baseUrl = `${req.protocol}://${req.get("host")}`;

      const newDocuments = req.files.documents.map(
        (file) => `${baseUrl}/uploads/${file.filename}`,
      );

      medicalRecord.documents.push(...newDocuments);
    }

    await medicalRecord.save();

    return res.status(200).json({
      success: true,
      message: "Medical record updated successfully",
      record: medicalRecord,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const deleteMedicalRecord = async (req, res) => {
  try {
    const { recordId } = req.params;

    const userId = req.user.id;

    const medicalRecord = await MedicalRecord.findById(recordId);

    if (!medicalRecord) {
      return res.status(404).json({
        success: false,
        message: "Medical record not found",
      });
    }

    const medicalFolder = await MedicalFolder.findOne({
      _id: medicalRecord.folderId,
      userId: userId,
    });

    if (!medicalFolder) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to delete this record",
      });
    }

    await MedicalRecord.findByIdAndDelete(recordId);

    return res.status(200).json({
      success: true,
      message: "Medical record deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createMedicalRecord,
  getMedicalRecordsByFolder,
  updateMedicalRecord,
  deleteMedicalRecord,
};
