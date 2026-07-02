const doctorModel = require("../models/doctorModel");
const fs = require('fs');
const path = require('path');

const getDoctors = async (req, res) => {
  try {
    const doctors = await doctorModel.getAllDoctors();
    res.status(200).json(doctors);
  } catch (error) {
    console.error("Error fetching doctors:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const getDoctorById = async (req, res) => {
  try {
    const { id } = req.params;
    const doctor = await doctorModel.getDoctorById(id);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }
    res.status(200).json(doctor);
  } catch (error) {
    console.error("Error fetching doctor:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const createDoctor = async (req, res) => {
  try {
    const { name, specialty } = req.body;
    if (name && specialty) {
      const existing = await doctorModel.findDoctorByNameAndSpecialty(name, specialty);
      if (existing) {
        return res.status(409).json({ message: "A doctor with this name and specialty already exists." });
      }
    }
    const newDoc = await doctorModel.createDoctor(req.body);
    res.status(201).json(newDoc);
  } catch (error) {
    console.error("Error creating doctor:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const updateDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedDoc = await doctorModel.updateDoctor(id, req.body);
    if (!updatedDoc) {
      return res.status(404).json({ message: "Doctor not found" });
    }
    res.status(200).json(updatedDoc);
  } catch (error) {
    console.error("Error updating doctor:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const deleteDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedDoc = await doctorModel.deleteDoctor(id);
    if (!deletedDoc) {
      return res.status(404).json({ message: "Doctor not found" });
    }
    res.status(200).json({ message: "Doctor deleted successfully", doctor: deletedDoc });
  } catch (error) {
    console.error("Error deleting doctor:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const uploadDoctorProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { id } = req.params;
    const imagePath = `/uploads/doctors/${req.file.filename}`;

    // Delete old profile picture if exists
    const doctor = await doctorModel.getDoctorById(id);
    if (doctor && doctor.profile_image) {
      const oldPath = path.join(__dirname, '../../../medlab-ui', doctor.profile_image);
      if (fs.existsSync(oldPath)) {
        try {
          fs.unlinkSync(oldPath);
        } catch (deleteError) {
          console.warn('Failed to delete old doctor profile picture:', deleteError.message);
        }
      }
    }

    // Update database with new image path
    await doctorModel.updateDoctorProfileImage(id, imagePath);

    res.status(200).json({
      message: 'Doctor profile picture uploaded successfully',
      profileImage: imagePath
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Upload failed', error: error.message });
  }
};

const uploadDoctorProfilePictureBase64 = async (req, res) => {
  try {
    const { image } = req.body;
    
    if (!image) {
      return res.status(400).json({ message: 'Image data is required' });
    }

    // Validate base64 data
    if (typeof image !== 'string' || image.length === 0) {
      return res.status(400).json({ message: 'Invalid image data' });
    }

    // Check file size (base64 is ~33% larger than original)
    const maxSize = 5 * 1024 * 1024; // 5MB
    const estimatedSize = (image.length * 0.75); // Approximate original size
    if (estimatedSize > maxSize) {
      return res.status(400).json({ message: 'File size exceeds 5MB limit' });
    }

    const { id } = req.params;
    
    // Remove data URL prefix if present
    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    
    // Validate file type from base64
    const buffer = Buffer.from(base64Data, 'base64');
    const fileSignature = buffer.toString('hex', 0, 4).toLowerCase();
    const validSignatures = {
      'ffd8ffe0': 'jpg',
      'ffd8ffe1': 'jpg',
      'ffd8ffe2': 'jpg',
      '89504e47': 'png',
      '52494646': 'webp'
    };
    
    if (!validSignatures[fileSignature]) {
      return res.status(400).json({ message: 'Invalid file type. Only JPEG, JPG, PNG, and WebP are allowed' });
    }
    
    // Store base64 string directly in database with data URI prefix
    const mimeType = validSignatures[fileSignature] === 'png' ? 'image/png' : 'image/jpeg';
    const dataUri = `data:${mimeType};base64,${base64Data}`;
    
    // Update database with base64 data
    await doctorModel.updateDoctorProfileImage(id, dataUri);

    res.status(200).json({
      message: 'Doctor profile picture uploaded successfully',
      profileImage: dataUri
    });
  } catch (error) {
    console.error('Base64 upload error:', error);
    res.status(500).json({ message: 'Upload failed', error: error.message });
  }
};

module.exports = {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  uploadDoctorProfilePicture,
  uploadDoctorProfilePictureBase64,
};
