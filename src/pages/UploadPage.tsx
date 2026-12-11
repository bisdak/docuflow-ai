import { useState } from 'react';
import { documentApi } from '../api';
import { UploadForm } from '../components/UploadForm';

export function UploadPage() {
  const [uploadMessage, setUploadMessage] = useState('');

  return (
    <>
      <section className="page-heading">
        <div>
          <p className="eyebrow">YOUR WORKSPACE</p>
          <h1>Upload documents</h1>
          <p className="page-description">
            Add supported files to this browser session using the mock API.
          </p>
        </div>
      </section>
      <section className="content-card upload-card" aria-labelledby="upload-heading">
        <div className="card-heading">
          <div>
            <h2 id="upload-heading">Select files</h2>
            <p>Supported formats: PDF, JPEG, and PNG.</p>
          </div>
        </div>
        <UploadForm
          onFilesSelected={async (files) => {
            setUploadMessage('');
            try {
              const uploadedFiles = await documentApi.uploadDocuments(files);
              const count = uploadedFiles.length;
              setUploadMessage(
                `Added ${count} file${count === 1 ? '' : 's'} to the mock session. Sample extraction results are ready for review.`,
              );
            } catch (error) {
              setUploadMessage('Could not add the selected files. Please try again.');
              throw error;
            }
          }}
        />
        {uploadMessage && (
          <p className="upload-feedback" role="status">
            {uploadMessage}
          </p>
        )}
      </section>
    </>
  );
}
