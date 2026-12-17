"use client";

import type { ItemInstance } from "@headless-tree/core";
import { ChevronDownIcon, SquareMinus, SquarePlus } from "lucide-react";
import { Slot as SlotPrimitive } from "radix-ui";
import type { CSSProperties, HTMLAttributes } from "react";
import { createContext, useContext } from "react";
import { cn } from "@/lib/utils";

type ToggleIconType = "chevron" | "plus-minus";

interface TreeInstance {
  getContainerProps?: () => HTMLAttributes<HTMLDivElement>;
  getDragLineStyle?: () => CSSProperties;
}

interface TreeContextValue<T = unknown> {
  currentItem?: ItemInstance<T>;
  indent: number;
  toggleIconType?: ToggleIconType;
  tree?: TreeInstance;
}

const TreeContext = createContext<TreeContextValue>({
  indent: 20,
  currentItem: undefined,
  tree: undefined,
  toggleIconType: "plus-minus",
});

function useTreeContext<T = unknown>() {
  return useContext(TreeContext) as TreeContextValue<T>;
}

interface TreeProps extends HTMLAttributes<HTMLDivElement> {
  indent?: number;
  toggleIconType?: ToggleIconType;
  tree?: TreeInstance;
}

function Tree({ indent = 20, tree, className, toggleIconType = "chevron", ...props }: TreeProps) {
  const containerProps = tree?.getContainerProps?.() ?? {};
  const mergedProps = { ...props, ...containerProps };

  // Extract style from mergedProps to merge with our custom styles
  const { style: propStyle, ...otherProps } = mergedProps;

  // Merge styles
  const mergedStyle = {
    ...propStyle,
    "--tree-indent": `${indent}px`,
  } as CSSProperties;

  return (
    <TreeContext.Provider value={{ indent, tree, toggleIconType }}>
      <div className={cn("flex flex-col", className)} data-slot="tree" style={mergedStyle} {...otherProps} />
    </TreeContext.Provider>
  );
}

interface TreeItemProps<T = unknown> extends HTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  indent?: number;
  item: ItemInstance<T>;
}

function TreeItem<T = unknown>({ item, className, asChild, children, ...props }: Omit<TreeItemProps<T>, "indent">) {
  const parentContext = useTreeContext<T>();
  const { indent } = parentContext;

  const itemProps = typeof item.getProps === "function" ? item.getProps() : {};
  const mergedProps = { ...props, ...itemProps };

  // Extract style from mergedProps to merge with our custom styles
  const { style: propStyle, ...otherProps } = mergedProps;

  // Merge styles
  const mergedStyle = {
    ...propStyle,
    "--tree-padding": `${item.getItemMeta().level * indent}px`,
  } as CSSProperties;

  const Comp = asChild ? SlotPrimitive.Slot : "button";

  return (
    <TreeContext.Provider value={{ ...parentContext, currentItem: item as ItemInstance<unknown> }}>
      <Comp
        aria-expanded={item.isExpanded()}
        className={cn(
          "z-10 ps-(--tree-padding) outline-hidden select-none not-last:pb-0.5 focus:z-20 data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
          className,
        )}
        data-drag-target={typeof item.isDragTarget === "function" ? item.isDragTarget() : undefined}
        data-focus={typeof item.isFocused === "function" ? item.isFocused() : undefined}
        data-folder={typeof item.isFolder === "function" ? item.isFolder() : undefined}
        data-search-match={typeof item.isMatchingSearch === "function" ? item.isMatchingSearch() : undefined}
        data-selected={typeof item.isSelected === "function" ? item.isSelected() : undefined}
        data-slot="tree-item"
        style={mergedStyle}
        {...otherProps}
      >
        {children}
      </Comp>
    </TreeContext.Provider>
  );
}

interface TreeItemLabelProps<T = unknown> extends HTMLAttributes<HTMLSpanElement> {
  item?: ItemInstance<T>;
}

function TreeItemLabel<T = unknown>({ item: propItem, children, className, ...props }: TreeItemLabelProps<T>) {
  const { currentItem, toggleIconType } = useTreeContext<T>();
  const item = propItem || currentItem;

  if (!item) {
    console.warn("TreeItemLabel: No item provided via props or context");
    return null;
  }

  return (
    <span
      className={cn(
        "bg-background in-data-[drag-target=true]:bg-accent in-data-[selected=true]:bg-accent in-data-[selected=true]:text-accent-foreground in-focus-visible:ring-ring/50 hover:bg-accent flex items-center gap-1 rounded-sm px-2 py-1.5 text-sm transition-colors not-in-data-[folder=true]:ps-7 in-focus-visible:ring-[3px] in-data-[search-match=true]:bg-blue-50! [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className,
      )}
      data-slot="tree-item-label"
      {...props}
    >
      {item.isFolder() &&
        (() => {
          if (toggleIconType === "plus-minus") {
            return item.isExpanded() ? (
              <SquareMinus className="text-muted-foreground size-3.5" stroke="currentColor" strokeWidth="1" />
            ) : (
              <SquarePlus className="text-muted-foreground size-3.5" stroke="currentColor" strokeWidth="1" />
            );
          }
          return <ChevronDownIcon className="text-muted-foreground size-4 in-aria-[expanded=false]:-rotate-90" />;
        })()}
      {children || (typeof item.getItemName === "function" ? item.getItemName() : null)}
    </span>
  );
}

function TreeDragLine({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { tree } = useTreeContext();

  if (!tree?.getDragLineStyle) {
    console.warn("TreeDragLine: No tree provided via context or tree does not have getDragLineStyle method");
    return null;
  }

  const dragLine = tree.getDragLineStyle();
  return (
    <div
      className={cn(
        "bg-primary before:border-primary before:bg-background absolute z-30 -mt-px h-0.5 w-[unset] before:absolute before:-top-[3px] before:left-0 before:size-2 before:rounded-full before:border-2",
        className,
      )}
      style={dragLine}
      {...props}
    />
  );
}

export { Tree, TreeDragLine, TreeItem, TreeItemLabel };
