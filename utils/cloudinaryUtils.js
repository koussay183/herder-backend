const cloudinary = require('cloudinary').v2;

// Upload single image
const uploadImage = async (filePath, folder = 'yasmine-working-abroad') => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: folder,
      resource_type: 'auto'
    });
    return result;
  } catch (error) {
    throw new Error(`Cloudinary upload failed: ${error.message}`);
  }
};

// Upload multiple images
const uploadMultipleImages = async (filePaths, folder = 'yasmine-working-abroad') => {
  try {
    const uploadPromises = filePaths.map(filePath => 
      cloudinary.uploader.upload(filePath, {
        folder: folder,
        resource_type: 'auto'
      })
    );
    
    const results = await Promise.all(uploadPromises);
    return results;
  } catch (error) {
    throw new Error(`Multiple upload failed: ${error.message}`);
  }
};

// Delete image from Cloudinary
const deleteImage = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    throw new Error(`Image deletion failed: ${error.message}`);
  }
};

// Get image URL with transformations
const getTransformedImageUrl = (publicId, transformations = {}) => {
  try {
    return cloudinary.url(publicId, {
      ...transformations,
      secure: true
    });
  } catch (error) {
    throw new Error(`URL generation failed: ${error.message}`);
  }
};

module.exports = {
  uploadImage,
  uploadMultipleImages,
  deleteImage,
  getTransformedImageUrl
};
