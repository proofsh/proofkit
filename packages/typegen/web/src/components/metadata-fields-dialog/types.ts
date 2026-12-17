/**
 * Type for field configuration within a table
 */
export interface FieldConfig {
  exclude?: boolean;
  fieldName: string;
  typeOverride?: "text" | "number" | "boolean" | "date" | "timestamp" | "container" | "list";
}

/**
 * Type for table configuration
 */
export interface TableConfig {
  alwaysOverrideFieldNames?: boolean;
  fields?: FieldConfig[];
  includeAllFieldsByDefault?: boolean;
  reduceMetadata?: boolean;
  tableName: string;
  variableName?: string;
}

/**
 * Row data structure for the fields table
 */
export interface FieldRow {
  fieldName: string;
  fieldType: string;
  global: boolean | undefined;
  isExcluded: boolean;
  nullable: boolean | undefined;
  primaryKey: boolean;
  readOnly: boolean;
  typeOverride?: string;
}

/**
 * Props for the MetadataFieldsDialog component
 */
export interface MetadataFieldsDialogProps {
  configIndex: number;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  tableName: string | null;
}

/**
 * Type override options available for field types
 */
export type TypeOverrideValue = "text" | "number" | "boolean" | "date" | "timestamp" | "container" | "list";

/**
 * Stable empty array to prevent infinite re-renders
 */
export const EMPTY_FIELDS_CONFIG: FieldConfig[] = [];
