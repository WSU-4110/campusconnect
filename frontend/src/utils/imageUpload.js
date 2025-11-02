import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '../firebase';
import { sanitizeFileName } from './listingHelpers';
import { MAX_IMAGES_PER_LISTING, MAX_IMAGE_SIZE_MB } from './constants';

export async function uploadListingImages(userId, files, onProgress) {
  console.log('uploadListingImages called with:', { userId, filesCount: files?.length, files });
  
  if (!files || files.length === 0) {
    console.log('No files provided to uploadListingImages');
    return [];
  }

  const uploadedUrls = [];
  const ownerFolder = userId || 'anonymous';

  try {
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      console.log(`Uploading file ${index + 1}/${files.length}:`, { name: file.name, size: file.size, type: file.type });
      
      if (!file || !(file instanceof File || file instanceof Blob)) {
        console.error(`Invalid file at index ${index}:`, file);
        continue;
      }

      const safeName = sanitizeFileName(file.name || `image-${index}`);
      const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const storagePath = `listings/${ownerFolder}/${uniqueSuffix}-${safeName}`;
      
      console.log('Storage path:', storagePath);

      const storageRef = ref(storage, storagePath);
      const snapshot = await uploadBytes(storageRef, file);
      console.log('Upload successful, getting download URL...');
      const url = await getDownloadURL(snapshot.ref);
      console.log('Download URL obtained:', url);
      uploadedUrls.push(url);

      if (typeof onProgress === 'function') {
        onProgress((index + 1) / files.length);
      }
    }
  } catch (error) {
    console.error('Error uploading images:', error);
    error.uploadedUrls = uploadedUrls;
    throw error;
  }

  console.log('Upload complete, total URLs:', uploadedUrls.length);
  return uploadedUrls;
}

export async function deleteListingImages(urls) {
  if (!urls || urls.length === 0) {
    return;
  }

  await Promise.all(
    urls.map(async (imageUrl) => {
      try {
        const fileRef = ref(storage, imageUrl);
        await deleteObject(fileRef);
      } catch (err) {
        // Swallow deletion errors but log for debugging.
        console.warn('Failed to delete image from storage', imageUrl, err);
      }
    })
  );
}




