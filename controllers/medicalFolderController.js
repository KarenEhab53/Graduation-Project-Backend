const MedicalFolder = require("../models/MedicalFolder");
const {
  createFolderValidation,
  updateFolderValidation,
} = require("./validation/medicalFolderValidation");
const crypto = require("crypto");

const createFolder = async (req, res) => {
  try {
    const { error } = createFolderValidation.validate(req.body);

    if (error) {
      return res.status(400).json({
        message: error.details[0].message,
      });
    }

    const { disease } = req.body;

    const folderExists = await MedicalFolder.findOne({
      userId: req.user.id,
      disease,
    });

    if (folderExists) {
      return res.status(400).json({
        message: "You already have this disease folder",
      });
    }

    const folder = await MedicalFolder.create({
      userId: req.user.id,
      disease,
      qrToken: crypto.randomUUID(),
      qrExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    res.status(201).json({
      success: true,
      folder,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
const updateFolder = async (req, res) => {
  try {
    const { error } = updateFolderValidation.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const folder = await MedicalFolder.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found.",
      });
    }

    if (req.body.disease) {
      const exists = await MedicalFolder.findOne({
        userId: req.user.id,
        disease: req.body.disease,
        _id: { $ne: folder._id },
      });

      if (exists) {
        return res.status(400).json({
          success: false,
          message: "You already have this disease folder.",
        });
      }

      folder.disease = req.body.disease;
    }

    await folder.save();

    res.status(200).json({
      success: true,
      message: "Folder updated successfully.",
      folder,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
const getAllFolders = async (req, res) => {
  try {
    const folder = await MedicalFolder.find({
      userId: req.user.id,
    });

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found.",
      });
    }

    res.status(200).json({
      success: true,
      folder,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
const deleteFolder = async (req, res) => {
  try {
    const folder = await MedicalFolder.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found.",
      });
    }

    await folder.deleteOne();

    res.status(200).json({
      success: true,
      message: "Folder deleted successfully.",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
module.exports = {
  createFolder,updateFolder,getAllFolders,deleteFolder
};