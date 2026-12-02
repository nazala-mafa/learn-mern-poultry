import { useState, type CSSProperties, type ReactNode } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnOrderState,
  type RowData,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  ArrowUpDownIcon,
  LayoutThreeColumnIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Column name in the filter and column menus. Defaults to the column id. */
    label?: string;
    /** Adds a dropdown filter. The column's value (or one of its array items) must equal the choice. */
    filterOptions?: string[];
  }
}

const NUMBER_ID = "_number";
const ACTIONS_ID = "_actions";
const NUMBER_WIDTH = 56;
// Radix Select items cannot have an empty value, so "no filter" needs a stand-in.
const ALL = "__all__";

type DataTableProps<TData> = {
  /** Use `accessorKey`/`accessorFn` for anything that should be searchable or sortable. */
  columns: ColumnDef<TData>[];
  data: TData[];
  /** Icon buttons for one row, shown in the pinned action column. */
  actions?: (row: TData) => ReactNode;
  /** Column ids that stay on the left (after the number) while scrolling horizontally. */
  frozenColumns?: string[];
  isLoading?: boolean;
  emptyMessage?: string;
  pageSize?: number;
};

const columnLabel = <TData,>(column: Column<TData>) => column.columnDef.meta?.label ?? column.id;

/** Sticky positioning for pinned columns; they need an opaque background to cover scrolled cells. */
function pinProps<TData>(column: Column<TData>): { className: string; style: CSSProperties } {
  const side = column.getIsPinned();
  const width = column.id === NUMBER_ID ? NUMBER_WIDTH : undefined;
  if (!side) return { className: "", style: { width } };
  return {
    className: `bg-card sticky z-10 ${side === "left" ? "border-r" : "border-l"}`,
    style: {
      width,
      minWidth: column.id === ACTIONS_ID ? undefined : column.getSize(),
      maxWidth: column.id === ACTIONS_ID ? undefined : column.getSize(),
      ...(side === "left" ? { left: column.getStart("left") } : { right: 0 }),
    },
  };
}

export function DataTable<TData>({
  columns,
  data,
  actions,
  frozenColumns = [],
  isLoading,
  emptyMessage = "No data.",
  pageSize = 10,
}: DataTableProps<TData>) {
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [columnOrder, setColumnOrder] = useState<ColumnOrderState>([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });

  const allColumns: ColumnDef<TData>[] = [
    {
      id: NUMBER_ID,
      header: "No.",
      size: NUMBER_WIDTH,
      enableHiding: false,
      // Position within the filtered and sorted result, continuing across pages.
      cell: ({ row, table }) => table.getPrePaginationRowModel().rows.findIndex((r) => r.id === row.id) + 1,
    },
    ...columns.map(
      (column) =>
        ({
          filterFn: (row, id, value) => {
            const cell = row.getValue(id);
            return Array.isArray(cell) ? cell.includes(value) : cell === value;
          },
          ...column,
        }) as ColumnDef<TData>,
    ),
    ...(actions
      ? [
          {
            id: ACTIONS_ID,
            header: "Actions",
            enableHiding: false,
            cell: ({ row }) => <div className="flex justify-end gap-1">{actions(row.original)}</div>,
          } satisfies ColumnDef<TData>,
        ]
      : []),
  ];

  const table = useReactTable({
    data,
    columns: allColumns,
    state: {
      globalFilter: search,
      sorting,
      columnFilters,
      columnVisibility,
      columnOrder,
      pagination,
      columnPinning: { left: [NUMBER_ID, ...frozenColumns], right: [ACTIONS_ID] },
    },
    onGlobalFilterChange: setSearch,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    globalFilterFn: "includesString",
    // The default only searches columns whose first value is a string, which skips nullable ones.
    getColumnCanGlobalFilter: () => true,
    // Keep the current page when data is refetched; it is clamped below.
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const resetPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }));

  const pageCount = Math.max(table.getPageCount(), 1);
  if (pagination.pageIndex >= pageCount) setPagination((p) => ({ ...p, pageIndex: pageCount - 1 }));

  // Columns the user may hide and reorder (everything except number and actions).
  const movable = table.getAllLeafColumns().filter((c) => c.id !== NUMBER_ID && c.id !== ACTIONS_ID);

  const moveColumn = (index: number, step: -1 | 1) => {
    const ids = movable.map((c) => c.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    setColumnOrder([NUMBER_ID, ...ids, ACTIONS_ID]);
  };

  const rows = table.getRowModel().rows;

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label="Search"
          placeholder="Search…"
          className="w-full sm:w-64"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            resetPage();
          }}
        />
        {movable
          .filter((c) => c.columnDef.meta?.filterOptions)
          .map((column) => (
            <Select
              key={column.id}
              value={(column.getFilterValue() as string | undefined) ?? ALL}
              onValueChange={(value) => {
                column.setFilterValue(value === ALL ? undefined : value);
                resetPage();
              }}
            >
              <SelectTrigger aria-label={`Filter by ${columnLabel(column)}`} className="min-w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectGroup>
                  <SelectItem value={ALL}>{columnLabel(column)}: all</SelectItem>
                  {column.columnDef.meta!.filterOptions!.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          ))}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="ml-auto">
              <HugeiconsIcon icon={LayoutThreeColumnIcon} strokeWidth={2} />
              Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>Show and order columns</DropdownMenuLabel>
            {movable.map((column, index) => (
              <div key={column.id} className="flex items-center gap-1">
                <DropdownMenuCheckboxItem
                  className="flex-1"
                  checked={column.getIsVisible()}
                  disabled={!column.getCanHide()}
                  onCheckedChange={(checked) => column.toggleVisibility(checked)}
                  onSelect={(e) => e.preventDefault()}
                >
                  {columnLabel(column)}
                </DropdownMenuCheckboxItem>
                {([-1, 1] as const).map((step) => (
                  <Button
                    key={step}
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Move ${columnLabel(column)} ${step < 0 ? "earlier" : "later"}`}
                    // Frozen columns stay in the order given by `frozenColumns`.
                    disabled={
                      !!column.getIsPinned() || !movable[index + step] || !!movable[index + step].getIsPinned()
                    }
                    onClick={() => moveColumn(index, step)}
                  >
                    <HugeiconsIcon icon={step < 0 ? ArrowUp01Icon : ArrowDown01Icon} strokeWidth={2} />
                  </Button>
                ))}
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="overflow-hidden rounded-2xl border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const { column } = header;
                  const sorted = column.getIsSorted();
                  const content = flexRender(column.columnDef.header, header.getContext());
                  return (
                    <TableHead
                      key={header.id}
                      {...pinProps(column)}
                      aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
                    >
                      {column.getCanSort() ? (
                        <button
                          type="button"
                          className="flex items-center gap-1"
                          onClick={column.getToggleSortingHandler()}
                        >
                          {content}
                          <HugeiconsIcon
                            icon={sorted === "asc" ? ArrowUp01Icon : sorted ? ArrowDown01Icon : ArrowUpDownIcon}
                            className="size-3.5"
                            strokeWidth={2}
                          />
                        </button>
                      ) : (
                        content
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} {...pinProps(cell.column)}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={table.getVisibleLeafColumns().length} className="text-muted-foreground text-center">
                  {isLoading ? "Loading…" : emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{table.getFilteredRowModel().rows.length} items</span>
        <div className="flex items-center gap-2">
          <Select
            value={String(pagination.pageSize)}
            onValueChange={(value) => setPagination({ pageIndex: 0, pageSize: Number(value) })}
          >
            <SelectTrigger size="sm" aria-label="Rows per page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectGroup>
                {[...new Set([pageSize, 10, 25, 50])]
                  .sort((a, b) => a - b)
                  .map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size} / page
                    </SelectItem>
                  ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <span>
            Page {pagination.pageIndex + 1} of {pageCount}
          </span>
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Previous page"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Next page"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
          </Button>
        </div>
      </div>
    </div>
  );
}
