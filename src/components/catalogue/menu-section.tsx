"use client";

import { useMemo } from "react";
import { Utensils } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import type { MenuItem } from "@/lib/catalogue";
import { PackagePhoto } from "./package-card";

// Keep the server's ordering and group rows only by their declared food category.
function groupMenu(menu: MenuItem[]) {
  const groups = new Map<string, MenuItem[]>();
  for (const item of menu) {
    const category = item.foodCategory.trim() || "Menu";
    const rows = groups.get(category);
    if (rows) rows.push(item);
    else groups.set(category, [item]);
  }
  return [...groups.entries()];
}

export function MenuSection({ menu }: { menu: MenuItem[] }) {
  const groups = useMemo(() => groupMenu(menu), [menu]);

  return (
    <section aria-labelledby="menu-heading">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b pb-4">
        <div>
          <p className="eyebrow text-gold">What’s on the table</p>
          <h2 id="menu-heading" className="mt-2 editorial text-3xl sm:text-4xl">
            The full menu
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          {menu.length} {menu.length === 1 ? "item" : "items"}
        </p>
      </div>

      <div className="grid gap-9">
        {groups.map(([category, items]) => (
          <div key={category}>
            <h3 className="mb-4 flex flex-wrap items-center gap-2 font-heading text-lg font-semibold text-forest">
              <Utensils className="size-4 text-gold" aria-hidden="true" />
              {category}
              <span className="text-sm font-normal text-muted-foreground">({items.length})</span>
            </h3>
            <Stagger interval={0.06} className="grid gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <StaggerItem key={item.id} className="min-w-0">
                  <Card className="h-full overflow-hidden">
                    <div className="flex min-w-0 gap-4 p-4">
                      {item.image && (
                        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-secondary">
                          <PackagePhoto src={item.image} name={item.name} sizes="80px" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="eyebrow text-[10px] text-gold">{category}</p>
                        <h4 className="mt-1 font-semibold wrap-anywhere text-forest">
                          {item.name}
                        </h4>
                        <p className="mt-1 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </Card>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        ))}
      </div>
    </section>
  );
}
