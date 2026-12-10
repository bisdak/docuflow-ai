import { useState, type FormEvent, type ChangeEvent } from 'react';

interface UploadFormProps {
  onFilesSelected: (files: File[]) => void;
}

const acceptedMimeTypes = new Set(['application/pdf', 'image/jpeg', 'image/png']);

export function UploadForm({ onFilesSelected }: UploadFormProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    setError('');

    if (selectedFiles.some((file) => !acceptedMimeTypes.has(file.type))) {
      setFiles([]);
      setError('Choose a PDF, JPEG, or PNG file.');
      return;
    }

    setFiles(selectedFiles);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (files.length === 0) {
      setError('Choose at least one file to continue.');
      return;
    }

    onFilesSelected(files);
    setFiles([]);
    event.currentTarget.reset();
  }

  return (
    <form className="upload-form" onSubmit={handleSubmit}>
      <label className="file-picker" htmlFor="document-files">
        <span className="upload-icon" aria-hidden="true">
          ↑
        </span>
        <span className="file-picker-copy">
          <strong>Choose documents</strong>
          <small>PDF, JPEG, or PNG · select multiple files</small>
        </span>
        <input
          accept="application/pdf,image/jpeg,image/png"
          id="document-files"
          multiple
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
        <p className="selected-files" aria-live="polite">
          {files.length === 1 ? files[0].name : `${files.length} files selected`}
        </p>
      )}
      <button className="primary-button" disabled={files.length === 0} type="submit">
        Add selected files
      </button>
    </form>
  );
}
