"use client"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cn } from "cn"

const Tabs = TabsPrimitive.Root

/** `count` and `active` place the underline without measuring, so it is right on the first paint. */
function TabsList({ className, children, count, active, ...props }: TabsPrimitive.List.Props & { count: number; active: number }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn("relative grid auto-cols-fr grid-flow-col border-b border-line", className)}
      {...props}
    >
      {children}
      <span
        aria-hidden
        className="absolute -bottom-0.5 left-0 h-[3px] rounded-[2px] bg-brand transition-transform duration-300 ease-soft"
        style={{ width: `${100 / count}%`, transform: `translateX(${active * 100}%)` }}
      />
    </TabsPrimitive.List>
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "min-h-[2.9rem] cursor-pointer rounded-t-lg p-1.5 text-center text-base leading-tight font-semibold text-muted-foreground transition-colors hover:bg-card/55 focus-visible:-outline-offset-3 data-active:font-bold data-active:text-brand",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return <TabsPrimitive.Panel data-slot="tabs-content" className={cn("focus-visible:outline-offset-4", className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
