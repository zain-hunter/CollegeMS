import mongoose from 'mongoose';

export const DOCUMENT_CATEGORIES = Object.freeze([
  'academic',
  'admission',
  'certificate',
  'employment',
  'finance',
  'identity',
  'other',
]);

export const DOCUMENT_MIME_TYPES = Object.freeze([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const documentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true, maxlength: 255 },
    mimeType: { type: String, enum: DOCUMENT_MIME_TYPES, required: true },
    size: { type: Number, required: true, min: 1, max: 10 * 1024 * 1024 },
    storageKey: { type: String, required: true, unique: true, select: false },
    category: { type: String, enum: DOCUMENT_CATEGORIES, required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true,
    },
  },
  { timestamps: true },
);

documentSchema.index({ department: 1, category: 1, createdAt: -1 });
documentSchema.index({ owner: 1, createdAt: -1 });
documentSchema.set('toJSON', {
  transform(_document, result) {
    delete result.storageKey;
    delete result.__v;
    return result;
  },
});

export const DocumentRecord =
  mongoose.models.DocumentRecord || mongoose.model('DocumentRecord', documentSchema);
