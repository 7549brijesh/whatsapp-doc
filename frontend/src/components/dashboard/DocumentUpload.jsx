import React from "react";
import { Upload, Send, X } from "lucide-react";

const DocumentUpload = ({
  uploadedFiles,
  selectedGroupId,
  groups,
  users,
  onFileUpload,
  onRemoveFile,
  onSelectGroup,
  onSendDocuments,
  loading,
}) => {
  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">
        Upload Documents
      </h2>

      <div className="space-y-4">
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-indigo-500 transition">
          <input
            type="file"
            id="fileUpload"
            className="hidden"
            accept=".pdf,.doc,.docx"
            onChange={onFileUpload}
            disabled={loading}
            multiple
          />
          <label htmlFor="fileUpload" className="cursor-pointer">
            <Upload className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600 mb-2">
              Click to upload PDF or DOC files (Multiple)
            </p>
            {uploadedFiles.length > 0 && (
              <div className="mt-4 space-y-2">
                {uploadedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between bg-gray-50 px-4 py-2 rounded"
                  >
                    <span className="text-indigo-600 font-semibold text-sm">
                      {index + 1}. {file.name}
                    </span>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        onRemoveFile(index);
                      }}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </label>
        </div>

        <div className="bg-gray-50 p-4 rounded-lg">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Send to Group (Optional)
          </label>
          <select
            value={selectedGroupId || ""}
            onChange={(e) =>
              onSelectGroup(e.target.value ? parseInt(e.target.value) : null)
            }
            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none"
            disabled={loading}
          >
            <option value="">
              Select a group or choose individual users below
            </option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name} ({group.member_count} members)
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={onSendDocuments}
          disabled={
            loading ||
            uploadedFiles.length === 0 ||
            (users.filter((u) => u.selected).length === 0 && !selectedGroupId)
          }
          className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send size={20} className="mr-2" />
          {loading ? "Sending..." : `Send ${uploadedFiles.length} Document(s)`}
        </button>
      </div>
    </div>
  );
};

export default DocumentUpload;
