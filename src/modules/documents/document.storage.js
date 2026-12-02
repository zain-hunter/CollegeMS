import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import yauzl from 'yauzl';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';

export const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;

const allowedTypes = Object.freeze({
  '.pdf': { mimeType: 'application/pdf' },
  '.jpg': { mimeType: 'image/jpeg' },
  '.jpeg': { mimeType: 'image/jpeg' },
  '.png': { mimeType: 'image/png' },
  '.docx': {
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
});

const configuredDirectory = env.UPLOAD_DIR || (
  env.isTest
    ? path.join(os.tmpdir(), `collegems-uploads-${process.pid}`)
    : path.join(process.cwd(), '..', 'collegems-private-uploads')
);

export const privateUploadDirectory = path.resolve(configuredDirectory);
const applicationDirectory = path.resolve(process.cwd());

function isInsideApplicationDirectory(directory) {
  const relativePath = path.relative(applicationDirectory, directory);
  return relativePath === '' ||
    (!relativePath.startsWith(`..${path.sep}`) &&
      relativePath !== '..' &&
      !path.isAbsolute(relativePath));
}

if (isInsideApplicationDirectory(privateUploadDirectory)) {
  throw new Error('UPLOAD_DIR must resolve outside the application directory');
}

function getAllowedType(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedType = allowedTypes[extension];
  if (!allowedType || allowedType.mimeType !== file.mimetype) {
    throw new AppError('Only PDF, JPEG, PNG, and DOCX files are accepted', 422);
  }
  return allowedType;
}

function validateDocxArchive(filePath) {
  return new Promise((resolve, reject) => {
    yauzl.open(
      filePath,
      { lazyEntries: true, autoClose: true, validateEntrySizes: true },
      (openError, zipFile) => {
        if (openError) {
          reject(new AppError('Uploaded DOCX file is invalid', 422));
          return;
        }

        let settled = false;
        let entryCount = 0;
        let totalUncompressedSize = 0;
        let hasDocumentXml = false;
        let validContentTypes = false;
        let contentTypesEntries = 0;

        const rejectInvalidArchive = () => {
          if (settled) return;
          settled = true;
          zipFile.close();
          reject(new AppError('Uploaded DOCX file is invalid', 422));
        };

        zipFile.on('error', rejectInvalidArchive);
        zipFile.on('entry', (entry) => {
          entryCount += 1;
          totalUncompressedSize += entry.uncompressedSize;

          if (
            entryCount > 2000 ||
            totalUncompressedSize > 50 * 1024 * 1024 ||
            entry.uncompressedSize > 20 * 1024 * 1024 ||
            entry.fileName.startsWith('/') ||
            entry.fileName.includes('\\') ||
            entry.fileName.split('/').includes('..') ||
            entry.fileName.toLowerCase() === 'word/vbaproject.bin' ||
            entry.fileName.toLowerCase().startsWith('word/embeddings/')
          ) {
            rejectInvalidArchive();
            return;
          }

          if (entry.fileName === 'word/document.xml' && entry.uncompressedSize > 0) {
            hasDocumentXml = true;
          }

          if (entry.fileName !== '[Content_Types].xml') {
            zipFile.readEntry();
            return;
          }

          contentTypesEntries += 1;
          if (contentTypesEntries > 1) {
            rejectInvalidArchive();
            return;
          }

          if (entry.uncompressedSize > 128 * 1024) {
            rejectInvalidArchive();
            return;
          }

          zipFile.openReadStream(entry, (streamError, stream) => {
            if (streamError) {
              rejectInvalidArchive();
              return;
            }

            const chunks = [];
            let contentSize = 0;
            stream.on('data', (chunk) => {
              contentSize += chunk.length;
              if (contentSize > 128 * 1024) {
                stream.destroy();
                rejectInvalidArchive();
                return;
              }
              chunks.push(chunk);
            });
            stream.on('error', rejectInvalidArchive);
            stream.on('end', () => {
              if (settled) return;
              const contentTypes = Buffer.concat(chunks).toString('utf8');
              validContentTypes =
                contentTypes.includes(
                  'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml',
                ) && !contentTypes.includes('macroEnabled');
              zipFile.readEntry();
            });
          });
        });
        zipFile.on('end', () => {
          if (settled) return;
          settled = true;
          if (hasDocumentXml && validContentTypes && contentTypesEntries === 1) {
            resolve();
          } else {
            reject(new AppError('Uploaded DOCX file is invalid', 422));
          }
        });
        zipFile.readEntry();
      },
    );
  });
}

const storage = multer.diskStorage({
  destination(_request, _file, callback) {
    fs.mkdir(privateUploadDirectory, { recursive: true, mode: 0o700 })
      .then(async () => {
        const realDirectory = await fs.realpath(privateUploadDirectory);
        if (isInsideApplicationDirectory(realDirectory)) {
          throw new Error('UPLOAD_DIR must resolve outside the application directory');
        }
        if (process.platform !== 'win32') {
          await fs.chmod(realDirectory, 0o700);
        }
        callback(null, realDirectory);
      }, callback)
      .catch(callback);
  },
  filename(_request, _file, callback) {
    callback(null, randomUUID().replaceAll('-', ''));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_DOCUMENT_SIZE,
    files: 1,
    fields: 2,
    fieldNameSize: 64,
    fieldSize: 256,
    headerPairs: 100,
    parts: 3,
  },
  fileFilter(_request, file, callback) {
    try {
      getAllowedType(file);
      callback(null, true);
    } catch (error) {
      callback(error);
    }
  },
}).single('file');

export function receiveDocumentUpload(request, response, next) {
  upload(request, response, (error) => {
    if (!error) {
      next();
      return;
    }
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      next(new AppError(
        tooLarge ? 'File must not exceed 10 MB' : 'Invalid multipart upload',
        tooLarge ? 413 : 422,
      ));
      return;
    }
    next(error);
  });
}

export async function verifyDocumentUpload(file) {
  const allowedType = getAllowedType(file);
  const handle = await fs.open(file.path, 'r');
  const signature = Buffer.alloc(8);
  let bytesRead;
  try {
    ({ bytesRead } = await handle.read(signature, 0, signature.length, 0));
  } finally {
    await handle.close();
  }

  const validSignature =
    (allowedType.mimeType === 'application/pdf' &&
      signature.subarray(0, 5).toString('ascii') === '%PDF-') ||
    (allowedType.mimeType === 'image/jpeg' &&
      signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff) ||
    (allowedType.mimeType === 'image/png' &&
      signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (allowedType.mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' &&
      bytesRead >= 4 &&
      signature.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])));

  if (!validSignature) {
    throw new AppError('Uploaded file content does not match its allowed file type', 422);
  }

  if (
    allowedType.mimeType ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    await validateDocxArchive(file.path);
  }

  return allowedType;
}

export async function removeUploadedFile(filePath) {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
