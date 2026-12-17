"use client";

import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { createContext, useContext } from "react";
import { cn } from "@/lib/utils";

// Define CardContext
interface CardContextType {
  variant: "default" | "accent";
}

const CardContext = createContext<CardContextType>({
  variant: "default", // Default value
});

// Hook to use CardContext
const useCardContext = () => {
  const context = useContext(CardContext);
  if (!context) {
    throw new Error("useCardContext must be used within a Card component");
  }
  return context;
};

// Variants
const cardVariants = cva("text-card-foreground flex flex-col items-stretch rounded-xl", {
  variants: {
    variant: {
      default: "black/5 border-border bg-card border shadow-xs",
      accent: "bg-muted p-1 shadow-xs",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

const cardHeaderVariants = cva("flex min-h-14 flex-wrap items-center justify-between gap-2.5 px-5", {
  variants: {
    variant: {
      default: "border-border border-b",
      accent: "",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

const cardContentVariants = cva("grow p-5", {
  variants: {
    variant: {
      default: "",
      accent: "bg-card rounded-t-xl [&:last-child]:rounded-b-xl",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

const cardTableVariants = cva("grid grow", {
  variants: {
    variant: {
      default: "",
      accent: "bg-card rounded-xl",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

const cardFooterVariants = cva("flex min-h-14 items-center px-5", {
  variants: {
    variant: {
      default: "border-border border-t",
      accent: "bg-card mt-[2px] rounded-b-xl",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

// Card Component
function Card({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLDivElement> & VariantProps<typeof cardVariants>) {
  return (
    <CardContext.Provider value={{ variant: variant || "default" }}>
      <div className={cn(cardVariants({ variant }), className)} data-slot="card" {...props} />
    </CardContext.Provider>
  );
}

// CardHeader Component
function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { variant } = useCardContext();
  return <div className={cn(cardHeaderVariants({ variant }), className)} data-slot="card-header" {...props} />;
}

// CardContent Component
function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { variant } = useCardContext();
  return <div className={cn(cardContentVariants({ variant }), className)} data-slot="card-content" {...props} />;
}

// CardTable Component
function CardTable({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { variant } = useCardContext();
  return <div className={cn(cardTableVariants({ variant }), className)} data-slot="card-table" {...props} />;
}

// CardFooter Component
function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { variant } = useCardContext();
  return <div className={cn(cardFooterVariants({ variant }), className)} data-slot="card-footer" {...props} />;
}

// Other Components
function CardHeading({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("space-y-1", className)} data-slot="card-heading" {...props} />;
}

function CardToolbar({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center gap-2.5", className)} data-slot="card-toolbar" {...props} />;
}

function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("text-base leading-none font-semibold tracking-tight", className)}
      data-slot="card-title"
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("text-muted-foreground text-sm", className)} data-slot="card-description" {...props} />;
}

// Exports
export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardHeading, CardTable, CardTitle, CardToolbar };
