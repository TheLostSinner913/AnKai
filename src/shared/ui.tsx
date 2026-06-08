import { useId } from "react";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import type { UploadedFile } from "./types";

// 通用基础组件库：业务无关，可被任意模块复用

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section className="page-header">
      <h1>{title}</h1>
      <p>
        <span />
        {subtitle}
      </p>
    </section>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {action && <button onClick={onAction}>{action}</button>}
    </div>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  required?: boolean;
}) {
  return (
    <label className="field">
      <span>
        {label}
        {required && <i className="required-star">*</i>}
      </span>
      {multiline ? (
        <textarea value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  required?: boolean;
}) {
  return (
    <label className="field">
      <span>
        {label}
        {required && <i className="required-star">*</i>}
      </span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button className="button button--primary" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

export function SecondaryButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="button button--secondary" onClick={onClick}>
      {children}
    </button>
  );
}

export function UploadBox({
  label,
  files,
  onFilesSelected,
  onFileRemove,
  accept = ".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png",
  multiple = true,
  required = false,
}: {
  label: string;
  files: UploadedFile[];
  onFilesSelected: (files: File[]) => void;
  onFileRemove: (fileId: string) => void;
  accept?: string;
  multiple?: boolean;
  required?: boolean;
}) {
  const inputId = useId();
  const hasFiles = files.length > 0;

  return (
    <div className="upload">
      <span>
        {label}
        {required && <i className="required-star">*</i>}
      </span>
      <input
        id={inputId}
        className="upload__input"
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(event) => {
          const selectedFiles = Array.from(event.currentTarget.files ?? []);
          if (selectedFiles.length > 0) {
            onFilesSelected(selectedFiles);
          }
          event.currentTarget.value = "";
        }}
      />
      <label className={`upload__box ${hasFiles ? "is-ready" : ""}`} htmlFor={inputId}>
        <Icon name={hasFiles ? "description" : "cloud_upload"} size={34} />
        <strong>{hasFiles ? `已选择 ${files.length} 个文件` : "点击选择文件"}</strong>
        <small>{hasFiles ? "可继续点击追加上传，也可删除单个文件" : "支持 PDF、Word、Excel、图片，可多选"}</small>
      </label>
      {hasFiles && (
        <div className="upload__files" aria-label={`${label}已选择文件`}>
          {files.map((file) => (
            <div className="upload-file" key={file.id}>
              <span className="upload-file__icon">
                <Icon name="attach_file" size={18} />
              </span>
              <span className="upload-file__meta">
                <strong>{file.name}</strong>
                <small>{formatFileSize(file.size)}</small>
              </span>
              <button type="button" className="upload-file__remove" onClick={() => onFileRemove(file.id)} aria-label={`删除${file.name}`}>
                <Icon name="close" size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

export function InfoHint({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="info-hint">
      <span>
        <Icon name={icon} filled size={20} />
      </span>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
    </div>
  );
}
