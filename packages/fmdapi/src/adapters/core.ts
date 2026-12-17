import type {
  CreateParams,
  CreateResponse,
  DeleteParams,
  DeleteResponse,
  FieldData,
  GetParams,
  GetResponse,
  LayoutMetadataResponse,
  ListParamsRaw,
  Query,
  ScriptResponse,
  UpdateParams,
  UpdateResponse,
} from "../client-types.js";

export interface BaseRequest {
  batch?: boolean;
  fetch?: RequestInit;
  layout: string;
  timeout?: number;
}

export type ListOptions = BaseRequest & { data: ListParamsRaw };
export type GetOptions = BaseRequest & {
  data: GetParams & { recordId: number };
};
export type FindOptions = BaseRequest & {
  data: ListParamsRaw & { query: Query[] };
};
export type CreateOptions = BaseRequest & {
  data: CreateParams & { fieldData: Partial<FieldData> };
};
export type UpdateOptions = BaseRequest & {
  data: UpdateParams & { recordId: number; fieldData: Partial<FieldData> };
};
export type DeleteOptions = BaseRequest & {
  data: DeleteParams & { recordId: number };
};
export type ContainerUploadOptions = BaseRequest & {
  data: {
    containerFieldName: string;
    repetition?: string | number;
    file: Blob;
    recordId: string | number;
    modId?: number;
  };
};
export type ExecuteScriptOptions = BaseRequest & {
  script: string;
  scriptParam?: string;
};
export type LayoutMetadataOptions = BaseRequest;

export interface Adapter {
  containerUpload: (opts: ContainerUploadOptions) => Promise<void>;
  create: (opts: CreateOptions) => Promise<CreateResponse>;
  delete: (opts: DeleteOptions) => Promise<DeleteResponse>;

  executeScript: (opts: ExecuteScriptOptions) => Promise<ScriptResponse>;
  find: (opts: FindOptions) => Promise<GetResponse>;
  findAll?: (opts: FindOptions) => Promise<GetResponse>;
  get: (opts: GetOptions) => Promise<GetResponse>;

  layoutMetadata: (opts: LayoutMetadataOptions) => Promise<LayoutMetadataResponse>;
  list: (opts: ListOptions) => Promise<GetResponse>;
  listAll?: (opts: ListOptions) => Promise<GetResponse>;
  update: (opts: UpdateOptions) => Promise<UpdateResponse>;
}
