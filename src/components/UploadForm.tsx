import { useState, type ChangeEvent, type FormEvent } from 'react';

interface UploadFormProps {
  onFilesSelected: (files: File[]) => void | Promise<void>;
}

const maxFileSizeBytes = 10 * 1024 * 1024;
const acceptedMimeTypes = new Map([
  ['application/pdf', 'PDF'],
  ['image/jpeg', 'JPEG'],
  ['image/png', 'PNG'],
]);

function formatFileSize(sizeBytes: number): string {
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${(sizeBytes / 1024).toFixed(1)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadForm({ onFilesSelected }: UploadFormProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    setError('');

    const unsupportedFile = selectedFiles.find((file) => !acceptedMimeTypes.has(file.type));
    if (unsupportedFile) {
      setFiles([]);
      setError(
        `${unsupportedFile.name} has an unsupported file type. Choose a PDF, JPEG, or PNG file.`,
      );
      return;
    }

    const oversizedFile = selectedFiles.find((file) => file.size > maxFileSizeBytes);
    if (oversizedFile) {
      setFiles([]);
      setError(`${oversizedFile.name} exceeds the 10 MiB per-file limit.`);
      return;
    }

    setFiles(selectedFiles);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (files.length === 0) {
      setError('Choose at least one file to continue.');
      return;
    }

    const form = event.currentTarget;
    setError('');
    setIsSubmitting(true);
    try {
      await onFilesSelected(files);
      setFiles([]);
      form.reset();
    } catch {
      setError('Could not add the selected files. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form aria-busy={isSubmitting} className="upload-form" onSubmit={handleSubmit}>
      <label className="file-picker" htmlFor="document-files">
        <span className="upload-icon" aria-hidden="true">
          ↑
        </span>
        <span className="file-picker-copy">
          <strong>Choose documents</strong>
          <small>PDF, JPEG, or PNG · up to 10 MiB per file</small>
        </span>
        <input
          accept="application/pdf,image/jpeg,image/png"
          id="document-files"
          multiple
          disabled={isSubmitting}
          onChange={handleFileChange}
          type="file"
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <ul
          className="selected-files-preview"
          aria-label="Selected files preview"
          aria-live="polite"
        >
          {files.map((file, index) => (
            <li key={`${file.name}-${file.lastModified}-${index}`}>
              <span className="preview-filename">{file.name}</span>
              <span className="preview-metadata">
                {acceptedMimeTypes.get(file.type)} · {formatFileSize(file.size)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {isSubmitting && (
        <p className="upload-progress" role="status">
          Adding files and preparing mock results…
        </p>
      )}
      <button
        className="primary-button"
        disabled={files.length === 0 || isSubmitting}
        type="submit"
      >
        {isSubmitting ? 'Adding files…' : 'Add selected files'}
      </button>
    </form>
  );
}
