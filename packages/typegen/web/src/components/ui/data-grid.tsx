"use client";

import type {
  CellData,
  ColumnFiltersState,
  ReactTable,
  RowData,
  SortingState,
  TableFeatures,
} from "@tanstack/react-table";
import type { ReactNode } from "react";
import { createContext, useContext } from "react";
import type { DataGridFeatures } from "@/lib/data-grid-features";
import { cn } from "@/lib/utils";

type Table<TData extends RowData> = ReactTable<DataGridFeatures, TData>;

declare module "@tanstack/react-table" {
  interface ColumnMeta<TFeatures extends TableFeatures, TData extends RowData, TValue extends CellData = CellData> {
    cellClassName?: string;
    expandedContent?: (row: TData) => ReactNode;
    headerClassName?: string;
    headerTitle?: string;
    skeleton?: ReactNode;
  }
}

export interface DataGridApiFetchParams {
  filters?: ColumnFiltersState;
  pageIndex: number;
  pageSize: number;
  searchQuery?: string;
  sorting?: SortingState;
}

export interface DataGridApiResponse<T> {
  data: T[];
  empty: boolean;
  pagination: {
    total: number;
    page: number;
  };
}

export interface DataGridContextProps<TData extends RowData> {
  isLoading: boolean;
  props: DataGridProps<TData>;
  recordCount: number;
  table: Table<TData>;
}

export interface DataGridRequestParams {
  columnFilters?: ColumnFiltersState;
  pageIndex: number;
  pageSize: number;
  sorting?: SortingState;
}

export interface DataGridProps<TData extends RowData> {
  children?: ReactNode;
  className?: string;
  emptyMessage?: ReactNode | string;
  isLoading?: boolean;
  loadingMessage?: ReactNode | string;
  loadingMode?: "skeleton" | "spinner";
  onRowClick?: (row: TData) => void;
  recordCount: number;
  table?: Table<TData>;
  tableClassNames?: {
    base?: string;
    header?: string;
    headerRow?: string;
    headerSticky?: string;
    body?: string;
    bodyRow?: string;
    footer?: string;
    edgeCell?: string;
  };
  tableLayout?: {
    dense?: boolean;
    cellBorder?: boolean;
    rowBorder?: boolean;
    rowRounded?: boolean;
    stripped?: boolean;
    headerBackground?: boolean;
    headerBorder?: boolean;
    headerSticky?: boolean;
    width?: "auto" | "fixed";
    columnsVisibility?: boolean;
    columnsResizable?: boolean;
    columnsPinnable?: boolean;
    columnsMovable?: boolean;
    columnsDraggable?: boolean;
    rowsDraggable?: boolean;
  };
}

// biome-ignore lint/suspicious/noExplicitAny: Context needs to accept any object type due to generic variance
const DataGridContext = createContext<DataGridContextProps<any> | undefined>(undefined);

function useDataGrid() {
  const context = useContext(DataGridContext);
  if (!context) {
    throw new Error("useDataGrid must be used within a DataGridProvider");
  }
  return context;
}

function DataGridProvider<TData extends RowData>({
  children,
  table,
  ...props
}: DataGridProps<TData> & { table: Table<TData> }) {
  const value: DataGridContextProps<TData> = {
    props,
    table,
    recordCount: props.recordCount,
    isLoading: props.isLoading ?? false,
  };
  return (
    // v9 table types are invariant in TData; the context erases it like before
    // biome-ignore lint/suspicious/noExplicitAny: matches the untyped context above
    <DataGridContext.Provider value={value as unknown as DataGridContextProps<any>}>
      {children}
    </DataGridContext.Provider>
  );
}

function DataGrid<TData extends RowData>({ children, table, ...props }: DataGridProps<TData>) {
  const defaultProps: Partial<DataGridProps<TData>> = {
    loadingMode: "skeleton",
    tableLayout: {
      dense: false,
      cellBorder: false,
      rowBorder: true,
      rowRounded: false,
      stripped: false,
      headerSticky: false,
      headerBackground: true,
      headerBorder: true,
      width: "fixed",
      columnsVisibility: false,
      columnsResizable: false,
      columnsPinnable: false,
      columnsMovable: false,
      columnsDraggable: false,
      rowsDraggable: false,
    },
    tableClassNames: {
      base: "",
      header: "",
      headerRow: "",
      headerSticky: "sticky top-0 z-10 bg-background/90 backdrop-blur-xs",
      body: "",
      bodyRow: "",
      footer: "",
      edgeCell: "",
    },
  };

  const mergedProps: DataGridProps<TData> = {
    ...defaultProps,
    ...props,
    tableLayout: {
      ...defaultProps.tableLayout,
      ...(props.tableLayout || {}),
    },
    tableClassNames: {
      ...defaultProps.tableClassNames,
      ...(props.tableClassNames || {}),
    },
  };

  // Ensure table is provided
  if (!table) {
    throw new Error('DataGrid requires a "table" prop');
  }

  return (
    <DataGridProvider table={table} {...mergedProps}>
      {children}
    </DataGridProvider>
  );
}

function DataGridContainer({
  children,
  className,
  border = true,
}: {
  children: ReactNode;
  className?: string;
  border?: boolean;
}) {
  return (
    <div className={cn("grid w-full", border && "border-border rounded-lg border", className)} data-slot="data-grid">
      {children}
    </div>
  );
}

export { DataGrid, DataGridContainer, DataGridProvider, useDataGrid };
