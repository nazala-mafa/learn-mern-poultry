import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type ColumnOrderState,
  type Row,
  type RowData,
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
import { PAGE_SIZES, type TableQuery } from "@/lib/table-query";
import { t } from "@/lib/i18n";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Column name in the filter and column menus. Defaults to the column id. */
    label?: string;
    /** Adds a dropdown filter, sent to the server as `<column id>=<value>` or `filterKey=<value>`. */
    filterOptions?: { value: string; label: string }[];
    filterKey?: string;
  }
}

const NUMBER_ID = "_number";
const ACTIONS_ID = "_actions";
const NUMBER_WIDTH = 56;
// Radix Select items cannot have an empty value, so "no filter" needs a stand-in.
const ALL = "__all__";

type DataTableProps<TData> = {
  /** Sortable columns need `accessorKey`/`accessorFn`; their id is sent as `sort`. */
  columns: ColumnDef<TData>[];
  /** The rows of the current page. Searching, filtering, sorting and paging happen on the server. */
  data: TData[];
  /** Number of matching items across all pages. */
  total: number;
  query: TableQuery;
  onQueryChange: (patch: Partial<TableQuery>, options?: { replace?: boolean }) => void;
  /** Icon buttons for one row, shown in the pinned action column. */
  actions?: (row: TData) => ReactNode;
  /** Column ids that stay on the left (after the number) while scrolling horizontally. */
  frozenColumns?: string[];
  isLoading?: boolean;
  emptyMessage?: string;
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

/** How many fields a card shows before "show all". */
const CARD_FIELDS = 6;

/** One row as a card, for screens too narrow for the table. */
function RowCard<TData>({ row, titleIds }: { row: Row<TData>; titleIds: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const cells = row.getVisibleCells();
  const render = (cell: (typeof cells)[number]) => flexRender(cell.column.columnDef.cell, cell.getContext());
  const number = cells.find((c) => c.column.id === NUMBER_ID);
  const actions = cells.find((c) => c.column.id === ACTIONS_ID);
  const data = cells.filter((c) => c !== number && c !== actions);
  // Frozen columns identify the row; without any, the first column does.
  const frozen = data.filter((c) => titleIds.includes(c.column.id));
  const title = frozen.length ? frozen : data.slice(0, 1);
  const fields = data.filter((c) => !title.includes(c));

  return (
    <li className="grid min-w-0 gap-3 rounded-2xl border p-3 text-sm">
      <div className="flex min-w-0 items-start gap-2">
        {number && <span className="text-muted-foreground tabular-nums">{render(number)}.</span>}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 font-medium break-words">
          {title.map((cell, i) => (
            <div key={cell.id} className="flex min-w-0 items-center gap-2">
              {i > 0 && <span className="text-muted-foreground">·</span>}
              {render(cell)}
            </div>
          ))}
        </div>
      </div>
      {fields.length > 0 && (
        <dl className="grid gap-2">
          {(expanded ? fields : fields.slice(0, CARD_FIELDS)).map((cell) => (
            <div key={cell.id} className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground shrink-0">{columnLabel(cell.column)}</dt>
              <dd className="flex min-w-0 flex-col items-end text-right break-words">{render(cell)}</dd>
            </div>
          ))}
        </dl>
      )}
      {fields.length > CARD_FIELDS && (
        <Button variant="ghost" size="sm" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? t.table.showLess : t.table.showMore(fields.length - CARD_FIELDS)}
        </Button>
      )}
      {actions && <div className="border-t pt-2 [&_[data-slot=button]]:size-10">{render(actions)}</div>}
    </li>
  );
}

export function DataTable<TData>({
  columns,
  data,
  total,
  query,
  onQueryChange,
  actions,
  frozenColumns = [],
  isLoading,
  emptyMessage = t.common.noData,
}: DataTableProps<TData>) {
  // Text still being typed; it reaches the URL (and the server) after a short pause.
  const [draft, setDraft] = useState<string | null>(null);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [columnOrder, setColumnOrder] = useState<ColumnOrderState>([]);

  useEffect(() => {
    if (draft === null) return;
    const timer = setTimeout(() => {
      onQueryChange({ search: draft }, { replace: true });
      setDraft(null);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only typing restarts the timer
  }, [draft]);

  const allColumns: ColumnDef<TData>[] = [
    {
      id: NUMBER_ID,
      header: "No.",
      size: NUMBER_WIDTH,
      enableHiding: false,
      // Continues across pages.
      cell: ({ row }) => (query.page - 1) * query.perPage + row.index + 1,
    },
    ...columns,
    ...(actions
      ? [
          {
            id: ACTIONS_ID,
            header: t.common.actions,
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
      sorting: query.sort ? [{ id: query.sort, desc: query.order === "desc" }] : [],
      columnVisibility,
      columnOrder,
      columnPinning: { left: [NUMBER_ID, ...frozenColumns], right: [ACTIONS_ID] },
    },
    manualSorting: true,
    // Toggle ascending -> descending -> default order, the same for every column type.
    sortDescFirst: false,
    onSortingChange: (updater) => {
      const current = query.sort ? [{ id: query.sort, desc: query.order === "desc" }] : [];
      const [next] = typeof updater === "function" ? updater(current) : updater;
      onQueryChange({ sort: next?.id, order: next?.desc ? "desc" : "asc" });
    },
    onColumnVisibilityChange: setColumnVisibility,
    onColumnOrderChange: setColumnOrder,
    getCoreRowModel: getCoreRowModel(),
  });

  const pageCount = Math.max(Math.ceil(total / query.perPage), 1);

  const setFilter = (key: string, value: string) => {
    const filters = { ...query.filters };
    if (value === ALL) delete filters[key];
    else filters[key] = value;
    onQueryChange({ filters });
  };

  // Columns the user may hide and reorder (everything except number and actions).
  const movable = table.getAllLeafColumns().filter((c) => c.id !== NUMBER_ID && c.id !== ACTIONS_ID);

  const moveColumn = (index: number, step: -1 | 1) => {
    const ids = movable.map((c) => c.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    setColumnOrder([NUMBER_ID, ...ids, ACTIONS_ID]);
  };

  const rows = table.getRowModel().rows;

  const emptyContent = isLoading ? (
    t.common.loading
  ) : (
    // Sticky keeps the picture in view when the table scrolls sideways.
    <div className="sticky left-0 mx-auto grid w-[min(100%,18rem)] justify-items-center gap-2 py-4 md:mx-0">
      <img
        src={`/brand/${emptyMessage === t.common.loadFailed ? "error" : "empty"}-state.webp`}
        alt=""
        className="size-32"
      />
      {emptyMessage}
    </div>
  );

  // The cards have no clickable headers, so sorting gets its own control there.
  const sortable = movable.filter((c) => c.getCanSort());

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label={t.table.search}
          placeholder={t.table.searchPlaceholder}
          className="w-full sm:w-64"
          maxLength={100}
          value={draft ?? query.search}
          onChange={(e) => setDraft(e.target.value)}
        />
        {movable
          .filter((c) => c.columnDef.meta?.filterOptions)
          .map((column) => (
            <Select
              key={column.id}
              value={query.filters[column.columnDef.meta!.filterKey ?? column.id] ?? ALL}
              onValueChange={(value) => setFilter(column.columnDef.meta!.filterKey ?? column.id, value)}
            >
              <SelectTrigger aria-label={t.table.filterBy(columnLabel(column))} className="min-w-40 flex-1 sm:flex-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectGroup>
                  <SelectItem value={ALL}>{t.table.all(columnLabel(column))}</SelectItem>
                  {column.columnDef.meta!.filterOptions!.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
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
              {t.table.columns}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>{t.table.columnsHint}</DropdownMenuLabel>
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
                    aria-label={(step < 0 ? t.table.moveEarlier : t.table.moveLater)(columnLabel(column))}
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

      {sortable.length > 0 && (
        <div className="flex gap-2 md:hidden">
          <Select
            value={query.sort || ALL}
            onValueChange={(value) => onQueryChange({ sort: value === ALL ? undefined : value, order: query.order })}
          >
            <SelectTrigger aria-label={t.table.sortBy} className="min-w-0 flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectGroup>
                <SelectItem value={ALL}>{t.table.defaultOrder}</SelectItem>
                {sortable.map((column) => (
                  <SelectItem key={column.id} value={column.id}>
                    {columnLabel(column)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Button
            size="icon"
            variant="outline"
            aria-label={query.order === "desc" ? t.table.descending : t.table.ascending}
            disabled={!query.sort}
            onClick={() => onQueryChange({ order: query.order === "desc" ? "asc" : "desc" })}
          >
            <HugeiconsIcon icon={query.order === "desc" ? ArrowDown01Icon : ArrowUp01Icon} strokeWidth={2} />
          </Button>
        </div>
      )}

      {rows.length ? (
        <ul className="grid min-w-0 gap-3 md:hidden">
          {rows.map((row) => (
            <RowCard key={row.id} row={row} titleIds={frozenColumns} />
          ))}
        </ul>
      ) : (
        <div className="text-muted-foreground rounded-2xl border p-3 text-center text-sm md:hidden">{emptyContent}</div>
      )}

      <div className="hidden overflow-hidden rounded-2xl border md:block">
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
                  {emptyContent}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{t.table.items(total)}</span>
        <div className="flex items-center gap-2">
          <Select
            value={String(query.perPage)}
            onValueChange={(value) => onQueryChange({ perPage: Number(value) })}
          >
            <SelectTrigger size="sm" aria-label={t.table.rowsPerPage}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectGroup>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {t.table.perPage(size)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <span>
            {t.table.pageOf(query.page, pageCount)}
          </span>
          <Button
            size="icon-sm"
            variant="outline"
            aria-label={t.table.previous}
            disabled={query.page <= 1}
            onClick={() => onQueryChange({ page: query.page - 1 })}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            aria-label={t.table.next}
            disabled={query.page >= pageCount}
            onClick={() => onQueryChange({ page: query.page + 1 })}
          >
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
          </Button>
        </div>
      </div>
    </div>
  );
}
