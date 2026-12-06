export type ScopeAttachment = {
  id: string;
  name: string;
  content_type: string;
  size_bytes: number;
  uploaded_at: string | null;
  uploaded_by: { id: string | null; name: string };
};

export type AttachmentLimits = {
  max_bytes: number;
  max_batch: number;
  max_files: number;
  extensions: string[];
};

export type ScopeAttachmentList = {
  items: ScopeAttachment[];
  enabled: boolean;
  can_manage: boolean;
  limits: AttachmentLimits;
};

export type AttachmentUpload = {
  id: string;
  name: string;
  upload: { url: string; fields: Record<string, string> };
};
