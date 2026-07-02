const hospitalPolicyModel = require("../models/hospitalPolicyModel");
const fs = require('fs');
const path = require('path');

const getCurrentPolicy = async (req, res) => {
  try {
    const policy = await hospitalPolicyModel.getCurrentPolicyMetadata();
    if (!policy) {
      return res.status(404).json({ message: "No hospital policy found" });
    }
    res.status(200).json(policy);
  } catch (error) {
    console.error("Error fetching hospital policy:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const getPolicyFile = async (req, res) => {
  try {
    const policy = await hospitalPolicyModel.getCurrentPolicyFile();
    if (!policy || !policy.file_path) {
      return res.status(404).json({ message: "No hospital policy file found" });
    }
    res.status(200).json({ base64Data: policy.file_path });
  } catch (error) {
    console.error("Error fetching policy file:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const uploadPolicy = async (req, res) => {
  try {
    const { file, filename, title, description } = req.body;
    
    if (!file || !filename) {
      return res.status(400).json({ message: 'File data and filename are required' });
    }

    // Validate file size accurately
    const maxSize = 20 * 1024 * 1024; // 20MB
    // Convert base64 string to buffer to get actual byte size
    const fileBuffer = Buffer.from(file, 'base64');
    if (fileBuffer.length > maxSize) {
      return res.status(400).json({ message: 'File size exceeds 20MB limit' });
    }

    const base64Data = file.replace(/^data:application\/pdf;base64,/, '');
    const dataUri = `data:application/pdf;base64,${base64Data}`;

    // Check if policy already exists
    const existingPolicy = await hospitalPolicyModel.getCurrentPolicy();

    let policy;
    if (existingPolicy) {
      // Replace with new policy
      policy = await hospitalPolicyModel.replacePolicy({
        title: title || 'Hospital Policies',
        description: description || 'Hospital rules and guidelines',
        file_path: dataUri
      });
    } else {
      // Create new policy
      policy = await hospitalPolicyModel.createPolicy({
        title: title || 'Hospital Policies',
        description: description || 'Hospital rules and guidelines',
        file_path: dataUri
      });
    }

    res.status(200).json({
      message: 'Hospital policy uploaded successfully',
      policy
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Upload failed', error: error.message });
  }
};

const uploadPolicyMultipart = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const title = req.body.title || 'Hospital Policies';
    const description = req.body.description || 'Hospital rules and guidelines';

    // Read file and convert to base64
    const buffer = req.file.buffer;
    const base64Data = buffer.toString('base64');
    const dataUri = `data:application/pdf;base64,${base64Data}`;

    // Check if policy already exists
    const existingPolicy = await hospitalPolicyModel.getCurrentPolicy();

    let policy;
    if (existingPolicy) {
      // Replace with new policy
      policy = await hospitalPolicyModel.replacePolicy({
        title,
        description,
        file_path: dataUri
      });
    } else {
      // Create new policy
      policy = await hospitalPolicyModel.createPolicy({
        title,
        description,
        file_path: dataUri
      });
    }

    res.status(200).json({
      message: 'Hospital policy uploaded successfully',
      policy
    });
  } catch (error) {
    console.error('Multipart upload error:', error);
    res.status(500).json({ message: 'Upload failed', error: error.message });
  }
};

const updatePolicy = async (req, res) => {
  try {
    const { title, description } = req.body;

    const existingPolicy = await hospitalPolicyModel.getCurrentPolicy();
    if (!existingPolicy) {
      return res.status(404).json({ message: "No hospital policy found" });
    }

    const updatedPolicy = await hospitalPolicyModel.updatePolicy(existingPolicy.id, {
      title: title || existingPolicy.title,
      description: description || existingPolicy.description,
      file_path: existingPolicy.file_path,
    });

    res.status(200).json({
      message: 'Hospital policy updated successfully',
      policy: updatedPolicy
    });
  } catch (error) {
    console.error("Error updating hospital policy:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const deletePolicy = async (req, res) => {
  try {
    const existingPolicy = await hospitalPolicyModel.getCurrentPolicy();
    if (!existingPolicy) {
      return res.status(404).json({ message: "No hospital policy found" });
    }

    const deletedPolicy = await hospitalPolicyModel.deletePolicy(existingPolicy.id);
    res.status(200).json({ message: "Hospital policy deleted successfully", policy: deletedPolicy });
  } catch (error) {
    console.error("Error deleting hospital policy:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};


module.exports = {
  getCurrentPolicy,
  getPolicyFile,
  uploadPolicy,
  uploadPolicyMultipart,
  updatePolicy,
  deletePolicy,
};
